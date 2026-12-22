/**
 * @jest-environment node
 */
// vercel.json serves each route its own pre-rendered HTML (cleanUrls) and has
// no catch-all, so a URL that matches no file and no rewrite gets 404.html.
// A dynamic route therefore needs an explicit rewrite to its `[param].html`
// template. These tests derive the routes from app/ so a new dynamic screen
// cannot ship without one — it would 404 on a hard load.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

type Rewrite = { source: string; destination: string; has?: unknown[] };

const ROOT = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')) as {
  cleanUrls?: boolean;
  buildCommand: string;
  rewrites: Rewrite[];
};

/** Every route URL expo-router serves, as `/character/[id]`, from app/. */
function appRoutes(): string[] {
  const routes = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
        continue;
      }
      if (!/\.tsx?$/.test(entry.name)) continue;
      const base = entry.name.replace(/(\.(web|native|ios|android))?\.tsx?$/, '');
      if (base.startsWith('_') || base.startsWith('+')) continue; // layouts, +html, +not-found
      const rel = path.relative(path.join(ROOT, 'app'), path.join(dir, base)).split(path.sep);
      const segments = rel.filter((s) => !/^\(.*\)$/.test(s) && s !== 'index');
      routes.add('/' + segments.join('/'));
    }
  };
  walk(path.join(ROOT, 'app'));
  return [...routes];
}

const toSource = (route: string) => route.replace(/\[([^\]]+)\]/g, ':$1');
const pageRewrites = config.rewrites.filter((r) => !r.has && r.destination.includes('['));
const dynamicRoutes = appRoutes().filter((r) => r.includes('['));

describe('vercel.json routing', () => {
  it('serves files by clean URL and has no catch-all', () => {
    expect(config.cleanUrls).toBe(true);
    const catchAll = config.rewrites.filter((r) => /\(\.\*\)|:path\*/.test(r.source));
    expect(catchAll).toEqual([]);
  });

  it('finds the dynamic routes in app/', () => {
    // Guards the walker itself: if this drops to zero the next test passes vacuously.
    expect(dynamicRoutes).toEqual(
      expect.arrayContaining(['/character/[id]', '/compare/[hero]/[opponent]']),
    );
  });

  it.each(dynamicRoutes)('rewrites %s to its pre-rendered template', (route) => {
    expect(pageRewrites).toContainEqual({ source: toSource(route), destination: route });
  });

  it('has no rewrite to a route that no longer exists', () => {
    const known = new Set(dynamicRoutes);
    expect(pageRewrites.map((r) => r.destination).filter((d) => !known.has(d))).toEqual([]);
  });

  it('puts a fixed segment ahead of a parameter in the same place', () => {
    // `/compare/:hero/pick` must win over `/compare/:hero/:opponent`.
    const segs = (s: string) => s.split('/');
    pageRewrites.forEach((general, gi) => {
      pageRewrites.forEach((specific, si) => {
        const g = segs(general.source);
        const s = segs(specific.source);
        if (g.length !== s.length || general === specific) return;
        const shadows = g.every((seg, i) => seg === s[i] || seg.startsWith(':'));
        const differs = g.some((seg, i) => seg.startsWith(':') && !s[i].startsWith(':'));
        if (shadows && differs) expect(si).toBeLessThan(gi);
      });
    });
  });

  it('keeps every crawler rule ahead of the page rewrite for the same URL', () => {
    config.rewrites.forEach((rule, i) => {
      if (!rule.has) return;
      const page = config.rewrites.findIndex((r) => !r.has && r.source === rule.source);
      if (page >= 0) expect(i).toBeLessThan(page);
    });
  });

  it('runs the export finaliser in the build', () => {
    expect(config.buildCommand).toMatch(
      /expo export -p web[^&]*&& node scripts\/web\/finalize-export\.mjs/,
    );
  });
});

describe('scripts/web/finalize-export.mjs', () => {
  it('drops the empty head-manager title, preloads the other layouts and writes 404.html', () => {
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'finalize-'));
    const page = (title: string) =>
      `<html><head>${title}<title>Mythique — Every universe. Every icon.</title></head><body><script src="/_expo/static/js/web/_layout-aaa1.js" defer></script></body></html>`;
    fs.mkdirSync(path.join(dist, '_expo/static/js/web'), { recursive: true });
    for (const name of ['_layout-aaa1.js', '_layout-bbb2.js', 'entry-ccc3.js']) {
      fs.writeFileSync(path.join(dist, '_expo/static/js/web', name), '');
    }
    fs.writeFileSync(path.join(dist, 'index.html'), page('<title data-rh="true"></title>'));
    fs.mkdirSync(path.join(dist, 'character'));
    fs.writeFileSync(
      path.join(dist, 'character', '[id].html'),
      page('<title data-rh="true">Hulk</title>'),
    );
    fs.writeFileSync(path.join(dist, '+not-found.html'), page('<title data-rh="true"></title>'));

    execFileSync('node', [path.join(ROOT, 'scripts/web/finalize-export.mjs'), dist]);

    expect(fs.readFileSync(path.join(dist, 'index.html'), 'utf8')).not.toContain('data-rh');
    // Only the layout chunk the document does not already load.
    expect(
      fs.readFileSync(path.join(dist, 'index.html'), 'utf8').match(/<link rel="preload"[^>]*>/g),
    ).toEqual(['<link rel="preload" href="/_expo/static/js/web/_layout-bbb2.js" as="script">']);
    // A title a screen actually set is left alone.
    expect(fs.readFileSync(path.join(dist, 'character', '[id].html'), 'utf8')).toContain(
      '<title data-rh="true">Hulk</title>',
    );
    expect(fs.readFileSync(path.join(dist, '404.html'), 'utf8')).toBe(
      fs.readFileSync(path.join(dist, '+not-found.html'), 'utf8'),
    );
    fs.rmSync(dist, { recursive: true, force: true });
  });
});
