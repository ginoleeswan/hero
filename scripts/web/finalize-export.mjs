#!/usr/bin/env node
// Post-process the static web export (`expo export -p web` → dist/) before
// Vercel serves it. Run by vercel.json's buildCommand right after the export.
//
// 1. 404.html — Vercel serves `404.html` from the output root, with a real 404
//    status, for any URL that matches no file and no rewrite. The export names
//    that page `+not-found.html`, so copy it. Without this an unknown URL would
//    get Vercel's own error page instead of the app's.
//
// 2. The empty <title>. expo-router's static renderer always serialises the
//    head manager's title as `<title data-rh="true"></title>`, even when no
//    screen set one, and it lands BEFORE the default title in app/+html.tsx.
//    A document's title is its first <title>, so every page shipped with an
//    empty one until JavaScript ran. Drop it when it is empty; on the client
//    the head manager sets `document.title`, which updates whichever <title>
//    comes first.
//
// 3. Layout preloads. Each `_layout` file is its own chunk, and the router
//    loads every one of them before it will show ANY route — but the document
//    names only the layouts on its own path. The rest (under 1 KB each) were
//    therefore discovered only after the main bundle had run: one more round
//    trip, with nothing on screen, on every cold visit. Name them up front so
//    they arrive alongside the bundle.
//
// Usage: node scripts/web/finalize-export.mjs [distDir]   (default: dist)

import fs from 'node:fs';
import path from 'node:path';

const EMPTY_HELMET_TITLE = /<title data-rh="true">\s*<\/title>/g;

function htmlFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Hashed JS/CSS and copied assets — no HTML in here.
      if (full.endsWith(path.join('_expo', 'static')) || entry.name === 'assets') continue;
      out.push(...htmlFiles(full));
    } else if (entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

/** Preload tags for the layout chunks this document does not already load. */
function layoutPreloads(html, layoutFiles) {
  return layoutFiles
    .filter((file) => !html.includes(file))
    .map((file) => `<link rel="preload" href="${file}" as="script">`)
    .join('');
}

function main() {
  const dist = path.resolve(process.argv[2] ?? 'dist');
  if (!fs.existsSync(path.join(dist, 'index.html'))) {
    console.error(`finalize-export: no index.html in ${dist} — run the web export first`);
    process.exit(1);
  }

  const chunkDir = '/_expo/static/js/web';
  const layoutFiles = fs
    .readdirSync(path.join(dist, chunkDir))
    .filter((name) => /^_layout-[0-9a-f]+\.js$/.test(name))
    .sort()
    .map((name) => `${chunkDir}/${name}`);
  if (layoutFiles.length === 0) {
    console.error('finalize-export: no _layout chunks found — has their naming changed?');
    process.exit(1);
  }

  let stripped = 0;
  const files = htmlFiles(dist);
  for (const file of files) {
    const html = fs.readFileSync(file, 'utf8');
    const titled = html.replace(EMPTY_HELMET_TITLE, '');
    if (titled !== html) stripped += 1;
    const next = titled.replace('</head>', `${layoutPreloads(titled, layoutFiles)}</head>`);
    if (next !== html) fs.writeFileSync(file, next);
  }

  const notFound = path.join(dist, '+not-found.html');
  if (!fs.existsSync(notFound)) {
    console.error(
      'finalize-export: +not-found.html is missing — unknown URLs would get no app page',
    );
    process.exit(1);
  }
  fs.copyFileSync(notFound, path.join(dist, '404.html'));

  console.log(
    `finalize-export: ${files.length} HTML files, empty <title> removed from ${stripped}, ` +
      `${layoutFiles.length} layout chunks preloaded, 404.html written`,
  );
}

main();
