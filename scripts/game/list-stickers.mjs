/**
 * Add stickers to src/lib/game/stickers.json, the list of every character who
 * has one. Run it after cut-stickers.mjs, with the same portraits.
 *
 *   node scripts/game/list-stickers.mjs <stickers> <portraits>
 *
 * <stickers> holds `<heroId>.webp`, <portraits> the `<heroId>.jpg` each was cut
 * from. Every entry is [width over height, tint]: the tint is the painting's own
 * background, darkened to sit on ink, for the light behind them.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const LIST = new URL('../../src/lib/game/stickers.json', import.meta.url);
const [stickers, portraits] = process.argv.slice(2);
if (!stickers || !portraits) {
  console.error('Usage: node scripts/game/list-stickers.mjs <stickers> <portraits>');
  process.exit(1);
}

/** The middle colour of the painting's two upper corners. */
async function tintOf(file) {
  const [w, h] = [60, 80];
  const data = await sharp(file).removeAlpha().resize(w, h, { fit: 'fill' }).raw().toBuffer();
  const seen = [];
  for (let y = 8; y < 22; y++) {
    for (const x of [5, 6, 7, 8, 51, 52, 53, 54]) {
      const i = (y * w + x) * 3;
      seen.push([data[i], data[i + 1], data[i + 2]]);
    }
  }
  const mid = [0, 1, 2].map((c) => seen.map((p) => p[c]).sort((a, b) => a - b)[seen.length >> 1]);
  const light = (Math.max(...mid) + Math.min(...mid)) / 510;
  const k = Math.min(1, 0.62 / Math.max(light * 2, 0.5));
  return `#${mid
    .map((v) =>
      Math.round(v * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

const list = JSON.parse(await readFile(LIST, 'utf8').catch(() => '{}'));
const files = (await readdir(stickers)).filter((f) => f.endsWith('.webp'));
for (const file of files) {
  const id = file.slice(0, -5);
  const { width, height } = await sharp(join(stickers, file)).metadata();
  list[id] = [Number((width / height).toFixed(3)), await tintOf(join(portraits, `${id}.jpg`))];
}
const rows = Object.keys(list)
  .sort()
  .map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(list[id])}`);
await writeFile(LIST, `{\n${rows.join(',\n')}\n}\n`);
console.log(`${files.length} added or updated, ${rows.length} in all`);
