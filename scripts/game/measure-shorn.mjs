// Whose hair, hood or cape runs into the edge of their painting level with their head, so that
// it ends in a straight line there. Written to src/lib/debate/shorn.json, and read by whoever
// stands somebody where all of the back of their head shows.
//
//   node scripts/game/measure-shorn.mjs           writes it
//   node scripts/game/measure-shorn.mjs --check   says whether it is up to date
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';

const read = (p) => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8'));
const OUT = new URL('../../src/lib/debate/shorn.json', import.meta.url);
const faces = read('src/lib/debate/faces.json');
const cutouts = read('src/lib/debate/cutouts.json');

/** From above their eyes to their jaw, in heads. Below that they run out anyway. */
const [UP, DOWN] = [1.1, 0.55];
/** This much of that has to be cut off for anybody to see it. */
const SEEN = 0.12;

async function shorn(id) {
  const file = new URL(`../../public/backup/figure/${id}.avif`, import.meta.url);
  const [face, cut] = [faces[id], cutouts[id]];
  if (!face || !cut || !existsSync(file)) return 0;
  const { data, info } = await sharp(readFileSync(file))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const [w, h] = [info.width, info.height];
  const size = (face[2] / cut[3]) * h;
  const eyes = ((face[1] - cut[1]) / cut[3]) * h;
  const from = Math.max(0, Math.round(eyes - UP * size));
  const to = Math.min(h - 1, Math.round(eyes + DOWN * size));
  const x = face[0] < 0 ? w - 3 : 2;
  let solid = 0;
  for (let y = from; y <= to; y++) if (data[(y * w + x) * 4 + 3] > 150) solid++;
  return solid / ((UP + DOWN) * size);
}

const found = {};
for (const id of Object.keys(cutouts)) {
  const much = await shorn(id);
  if (much >= SEEN) found[id] = Math.round(much * 100) / 100;
}
const text = `${JSON.stringify(found, null, 2)}\n`;
if (process.argv.includes('--check')) {
  if (readFileSync(OUT, 'utf8') !== text) {
    console.error('src/lib/debate/shorn.json is out of date: node scripts/game/measure-shorn.mjs');
    process.exit(1);
  }
} else writeFileSync(OUT, text);
console.log(`${Object.keys(found).length} of ${Object.keys(cutouts).length} are cut off`);
