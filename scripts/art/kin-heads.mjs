/**
 * The heads in a family tree, for whoever has been painted and has no drawn face.
 *
 *   swiftc -O scripts/game/find-faces.swift -o <bin>
 *   <bin> <cutouts> <portraits>/*.png > <faces.jsonl>
 *   node scripts/art/kin-heads.mjs <cutouts> <faces.jsonl> [id=chin[,left[,right]] ...]
 *
 * A drawn face is a head and nothing else, so these are too: cut out of the painting, and cut
 * again under the chin in a curve, the way a head on a coin ends. They are all made the same
 * height, which is what lets them hang in a row with the drawn ones.
 *
 * Everybody has to be looking right: turn a cut-out round first if they were painted looking left.
 *
 * No face is found on a mask, a beak or a beard, so for those the chin is given by hand: how far
 * down the painting it is, in hundredths. If something else is beside their head, so is where that
 * stops on the left, and where it starts on the right. It writes public/backup/kin/<id>.avif, and the list of
 * who has one to src/lib/family/heads.json.
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const SIZE = 320;
/** How much of that is the head and its neck, and how far down they start. */
const TALL = 0.93;
const TOP = 0.03;
/** How far under the chin the neck goes on, for how tall the head is. */
const NECK = 0.23;
/** How much of the edge goes, and how deep the old light on it is, as shares of the width. */
const SHAVE = 0.0045;
const RIM = 0.011;

const [cutouts, found, ...given] = process.argv.slice(2);
if (!cutouts || !found) {
  console.error(
    'Usage: node scripts/art/kin-heads.mjs <cutouts> <faces.jsonl> [id=chin[,left[,right]] ...]',
  );
  process.exit(1);
}
const OUT = 'public/backup/kin';
const ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));

const chins = Object.fromEntries(
  (await readFile(found, 'utf8'))
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
    .filter((f) => f.faces.length > 0)
    .map(({ id, faces: [[, y, , h]] }) => [id, y + h * 1.02]),
);
const beside = {};
for (const pair of given) {
  const [id, at] = pair.split('=');
  const [chin, left = 0, right = 100] = at.split(',').map((v) => Number(v) / 100 || undefined);
  if (chin) chins[id] = chin;
  beside[id] = [left, Math.min(1, right)];
}

async function soft(alpha, width, height, sigma) {
  const { data, info } = await sharp(alpha, { raw: { width, height, channels: 1 } })
    .blur(sigma)
    .raw()
    .toBuffer({ resolveWithObject: true });
  return info.channels === 1 ? data : data.filter((_, i) => i % info.channels === 0);
}

/** Only the one piece they are in: not a hand, nor whatever is in it. */
function alone(data, w, h) {
  const of = new Int32Array(w * h);
  let [best, most] = [0, 0];
  for (let start = 0, n = 0; start < of.length; start++) {
    if (of[start] || data[start * 4 + 3] < 60) continue;
    const todo = [start];
    of[start] = ++n;
    let size = 0;
    while (todo.length > 0) {
      const i = todo.pop();
      size++;
      const x = i % w;
      for (const j of [x > 0 && i - 1, x < w - 1 && i + 1, i - w, i + w]) {
        if (j === false || j < 0 || j >= of.length || of[j] || data[j * 4 + 3] < 60) continue;
        of[j] = n;
        todo.push(j);
      }
    }
    if (size > most) [best, most] = [n, size];
  }
  // Its own soft edge stays, and nobody else's.
  const beside = [0, -1, 1, -w, w, -2, 2, -2 * w, 2 * w];
  for (let i = 0; i < of.length; i++)
    if (!beside.some((by) => of[i + by] === best)) data[i * 4 + 3] = 0;
}

async function head(id) {
  const { data, info } = await sharp(join(cutouts, `${id}.png`))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const alpha = Buffer.alloc(w * h);
  const [from, to] = (beside[id] ?? [0, 1]).map((v) => v * w);
  for (let i = 0; i < alpha.length; i++)
    alpha[i] = i % w < from || i % w > to ? 0 : data[i * 4 + 3];
  const wide = (y) => {
    let from = w;
    let to = -1;
    for (let x = 0; x < w; x++) if (alpha[y * w + x] > 110) [from, to] = [Math.min(from, x), x];
    return to - from < w * 0.03 ? null : [from, to];
  };
  let crown = 0;
  while (crown < h && !wide(crown)) crown++;
  const chin = Math.round(chins[id] * h);
  const tall = chin - crown;
  const middle = crown + tall * 0.52;
  let [left, right] = [w, 0];
  for (let y = crown; y < middle; y++) {
    const at = wide(y);
    if (at) [left, right] = [Math.min(left, at[0]), Math.max(right, at[1])];
  }
  const [cx, rx, ry] = [(left + right) / 2, (right - left) / 2 + 3, chin + tall * NECK - middle];
  // Where the painting stopped before their head did, it is rounded off, or it ends in a ruled line.
  const along = (at) => {
    let n = 0;
    for (let y = crown; y < middle; y++) if (alpha[y * w + at] > 110) n++;
    return n > tall * 0.12;
  };
  const cropped = along(2);
  let flat = 0;
  for (let x = 0; x < w; x++) if (alpha[2 * w + x] > 110) flat++;

  const near = await soft(alpha, w, h, w * SHAVE);
  const far = await soft(alpha, w, h, w * RIM);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      // An edge of the painting is not an edge of theirs.
      const edge = x < 4 || x > w - 5 || y < 4;
      const kept = edge ? 1 : ramp(near[i] / 255, 0.66, 0.96);
      const light = edge ? 1 : 0.4 + 0.6 * ramp(far[i] / 255, 0.55, 0.98);
      for (let c = 0; c < 3; c++) data[i * 4 + c] *= light;
      let under = 1;
      const back = x < cx;
      if (y > middle || (cropped && back) || flat > w * 0.12) {
        // The face is in front, and none of it goes.
        const across = Math.abs((x - cx) / (back ? rx : rx * 1.5));
        const down = y > middle ? (y - middle) / ry : (middle - y) / (middle - crown + 3);
        const round = cropped && back ? 2.2 : 2.7;
        under = 1 - ramp(across ** round + down ** round, 0.985, 1.015);
      }
      data[i * 4 + 3] = Math.min(alpha[i], kept * 255) * under;
    }
  }
  alone(data, w, h);
  const { data: cut, info: at } = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .png()
    .toBuffer()
    .then((png) => sharp(png).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true }));
  const k = Math.min((SIZE * TALL) / at.height, (SIZE * 0.98) / at.width);
  const [ow, oh] = [Math.round(at.width * k), Math.round(at.height * k)];
  await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: '#0000' } })
    .composite([
      {
        input: await sharp(cut).resize(ow, oh).toBuffer(),
        left: Math.round((SIZE - ow) / 2),
        top: Math.round(Math.max(SIZE * TOP, SIZE * (TOP + TALL) - oh)),
      },
    ])
    .avif({ quality: 58, effort: 4 })
    .toFile(join(OUT, `${id}.avif`));
}

await mkdir(OUT, { recursive: true });
const ids = (await readdir(cutouts)).map((f) => f.replace(/\.png$/, '')).sort();
const missing = ids.filter((id) => !(chins[id] > 0));
if (missing.length > 0) console.warn('No chin for', missing.join(' '));
const made = ids.filter((id) => chins[id] > 0);
for (let i = 0; i < made.length; i += 6) await Promise.all(made.slice(i, i + 6).map(head));
await writeFile('src/lib/family/heads.json', `${JSON.stringify(made)}\n`);
console.log(`${made.length} heads`);
