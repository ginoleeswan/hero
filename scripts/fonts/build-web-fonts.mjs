#!/usr/bin/env node
// Build the fonts the WEB bundle ships, into assets/fonts/web/ (committed).
// metro.config.js swaps them in for the originals on web only; native keeps the
// full TTFs, which cost nothing there because they are inside the binary.
//
//   yarn fonts:web          regenerate everything
//   yarn fonts:web --check  fail if source uses an icon the subset lacks (fast,
//                           run by __tests__/webFonts.test.ts)
//
// Icon fonts are SUBSET to the glyphs the source names. The full Ionicons and
// MaterialCommunityIcons are 1.7 MB (777 KB on the wire) to draw a few hundred
// icons. The name -> codepoint table is trimmed to match.
//
// Text fonts are only re-encoded, TTF -> WOFF2: lossless, every glyph kept, since
// character names come from data and can contain anything.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'assets/fonts/web');
const VENDOR = 'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons';
const require = createRequire(import.meta.url);

const ICON_FAMILIES = ['Ionicons', 'MaterialCommunityIcons'];
const TEXT_FONTS = [
  'assets/fonts/Flame-Regular.ttf',
  'assets/fonts/FlameSans-Regular.ttf',
  'node_modules/@expo-google-fonts/nunito/400Regular/Nunito_400Regular.ttf',
  'node_modules/@expo-google-fonts/nunito/700Bold/Nunito_700Bold.ttf',
  'node_modules/@expo-google-fonts/nunito/800ExtraBold/Nunito_800ExtraBold.ttf',
  'node_modules/@expo-google-fonts/nunito/900Black/Nunito_900Black.ttf',
  'node_modules/@expo-google-fonts/righteous/400Regular/Righteous_400Regular.ttf',
];

function* sourceFiles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* sourceFiles(full);
    else if (/\.tsx?$/.test(entry.name) && !entry.name.includes('.generated.')) yield full;
  }
}

/**
 * Every glyph of `family` that the source could name. Deliberately generous: any
 * string literal that happens to equal an icon name counts, because names travel
 * through constants and props (`icon: 'flash'`) far from the <Ionicons> that draws
 * them. A false match costs ~100 bytes; a miss is a blank icon.
 */
function usedGlyphs(literals, glyphMap) {
  const names = new Set();
  for (const name of literals) {
    if (name in glyphMap) names.add(name);
    // `${icon}-outline` is composed at runtime (SectionDotRail's inactive state).
    if (`${name}-outline` in glyphMap) names.add(`${name}-outline`);
  }
  return [...names].sort();
}

function readLiterals() {
  const literals = new Set();
  for (const dir of ['app', 'src']) {
    for (const file of sourceFiles(path.join(ROOT, dir))) {
      const text = fs.readFileSync(file, 'utf8');
      for (const m of text.matchAll(/(['"`])([a-z0-9][a-z0-9-]*)\1/g)) literals.add(m[2]);
    }
  }
  return literals;
}

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const kb = (n) => `${(n / 1024).toFixed(0)} KB`;

async function main() {
  const check = process.argv.includes('--check');
  const literals = readLiterals();
  let missingTotal = 0;
  if (!check) fs.mkdirSync(OUT, { recursive: true });

  for (const family of ICON_FAMILIES) {
    const glyphMap = readJson(path.join(ROOT, VENDOR, 'glyphmaps', `${family}.json`));
    const used = usedGlyphs(literals, glyphMap);

    if (check) {
      const shipped = readJson(path.join(OUT, `${family}.json`));
      const missing = used.filter((n) => shipped[n] !== glyphMap[n]);
      missingTotal += missing.length;
      if (missing.length) console.error(`${family}: missing ${missing.join(', ')}`);
      continue;
    }

    const subsetFont = require('subset-font');
    const source = fs.readFileSync(path.join(ROOT, VENDOR, 'Fonts', `${family}.ttf`));
    const text = used.map((n) => String.fromCodePoint(glyphMap[n])).join('');
    const out = await subsetFont(source, text, { targetFormat: 'woff2' });
    fs.writeFileSync(path.join(OUT, `${family}.woff2`), out);
    const map = Object.fromEntries(used.map((n) => [n, glyphMap[n]]));
    fs.writeFileSync(path.join(OUT, `${family}.json`), JSON.stringify(map, null, 2) + '\n');
    console.log(
      `${family}: ${used.length} of ${Object.keys(glyphMap).length} glyphs, ${kb(source.length)} -> ${kb(out.length)}`,
    );
  }

  if (check) {
    if (missingTotal) {
      console.error('The web icon fonts are out of date. Run: yarn fonts:web');
      process.exit(1);
    }
    console.log('Web icon fonts cover every icon named in source.');
    return;
  }

  const fontverter = require('fontverter');
  for (const file of TEXT_FONTS) {
    const source = fs.readFileSync(path.join(ROOT, file));
    const out = await fontverter.convert(source, 'woff2');
    const name = path.basename(file, '.ttf');
    fs.writeFileSync(path.join(OUT, `${name}.woff2`), out);
    console.log(`${name}: ${kb(source.length)} -> ${kb(out.length)}`);
  }
}

await main();
