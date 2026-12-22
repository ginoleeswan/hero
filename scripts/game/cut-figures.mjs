/**
 * Turn characters cut out of their portraits into figures: no border, and the
 * bottom melting away, so a whole team can stand together on a dark page.
 *
 *   node scripts/game/cut-figures.mjs <cutouts> <out> [id ...]
 *
 * <cutouts> holds `<heroId>.png`: the portrait with its background removed (any
 * matting tool; ours used the macOS subject lift). <out> receives
 * `<heroId>.webp`. Put them in a folder called `figure` for upload-stickers.mjs,
 * then run list-figures.mjs. The bordered version is cut-stickers.mjs.
 *
 * With no border to hide it, the edge has to be right:
 *   1. The matte is pulled in a few pixels, losing the sliver of old background
 *      every matte keeps.
 *   2. What is left of the rim is darkened, so light from the old background
 *      reads as a painted edge and not as a halo.
 *   3. The last quarter fades out, because the portrait was cropped there. So
 *      does a shoulder that ran off the side, or it ends in a ruled line.
 *
 * Doing all of them also writes src/lib/debate/cutouts.json: where each figure was
 * in its painting, as [left, top, width, height] in thousandths, so that one can be
 * put back exactly on top of the other. Anybody whose crown the painting cropped is
 * left out, because all that is for is to let a head out over the top.
 */
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const MAX = 900;
/** How far the matte is pulled in, and how deep the rim is, as shares of the width. */
const SHAVE = 0.0034;
const RIM = 0.011;
/** Where the fade starts and ends, down the figure. */
const FADE = [0.76, 0.99];
/** How far in from the side a cropped shoulder fades, as a share of the width. */
const SIDE = 0.1;

const [from, to, ...only] = process.argv.slice(2);
if (!from || !to) {
  console.error('Usage: node scripts/game/cut-figures.mjs <cutouts> <out> [id ...]');
  process.exit(1);
}
sharp.concurrency(1);

const ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));

async function blurred(alpha, width, height, sigma) {
  const { data, info } = await sharp(alpha, { raw: { width, height, channels: 1 } })
    .blur(sigma)
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.channels === 1) return data;
  const one = Buffer.alloc(width * height);
  for (let i = 0; i < one.length; i++) one[i] = data[i * info.channels];
  return one;
}

/** Where each one was, by id. */
const boxes = {};

const eased = (k) => k * k * (3 - 2 * k);

/**
 * For each row, how much of the figure the picture cut through at this side. A
 * back only touches its own edge for a moment; a cropped one runs along it.
 */
function cropped(data, w, h, x) {
  const cut = new Float32Array(h);
  for (let y = 0, from = 0; y <= h; y++) {
    if (y < h && data[(y * w + x) * 4 + 3] > 110) continue;
    if (y - from > h * 0.045) cut.fill(1, from, y);
    from = y + 1;
  }
  const reach = Math.round(h * 0.04);
  return cut.map((_, y) => {
    let sum = 0;
    for (let k = -reach; k <= reach; k++) sum += cut[Math.min(h - 1, Math.max(0, y + k))];
    return sum / (reach * 2 + 1);
  });
}

async function cut(id) {
  const { data, info } = await sharp(join(from, `${id}.png`))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  // Edges repeated outwards, so a body cropped by the picture is not a rim.
  const pad = Math.ceil(w * 0.05);
  const [pw, ph] = [w + pad * 2, h + pad * 2];
  const wide = Buffer.alloc(pw * ph);
  for (let y = 0; y < ph; y++) {
    const sy = Math.min(h - 1, Math.max(0, y - pad));
    for (let x = 0; x < pw; x++) {
      const sx = Math.min(w - 1, Math.max(0, x - pad));
      wide[y * pw + x] = data[(sy * w + sx) * 4 + 3];
    }
  }
  const near = await blurred(wide, pw, ph, w * SHAVE);
  const far = await blurred(wide, pw, ph, w * RIM);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const j = (y + pad) * pw + x + pad;
      const kept = ramp(near[j] / 255, 0.72, 0.98);
      const light = 0.35 + 0.65 * ramp(far[j] / 255, 0.55, 0.99);
      for (let c = 0; c < 3; c++) data[i + c] *= light;
      data[i + 3] = Math.min(data[i + 3], kept * 255);
    }
  }
  const shown = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .trim({ threshold: 0 })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { trimOffsetLeft, trimOffsetTop } = shown.info;
  let crown = 0;
  for (let x = 0; x < w; x++) if (data[(2 * w + x) * 4 + 3] > 110) crown++;
  if (crown < w * 0.05) {
    boxes[id] = [
      -trimOffsetLeft / w,
      -trimOffsetTop / h,
      shown.info.width / w,
      shown.info.height / h,
    ].map((v) => Math.round(v * 1000));
  }
  const { data: out, info: size } = await sharp(shown.data, {
    raw: { width: shown.info.width, height: shown.info.height, channels: 4 },
  })
    .resize(MAX, MAX, { fit: 'inside' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let y = Math.floor(size.height * (FADE[0] - 0.02)); y < size.height; y++) {
    const soft = eased(1 - ramp(y / size.height, ...FADE));
    for (let x = 0; x < size.width; x++) out[(y * size.width + x) * 4 + 3] *= soft;
  }
  const { width: ow, height: oh } = size;
  const sides = [cropped(out, ow, oh, 3), cropped(out, ow, oh, ow - 4)];
  const deep = Math.round(ow * SIDE);
  for (let y = 0; y < oh; y++) {
    for (let k = 0; k < deep; k++) {
      const gone = 1 - eased(k / deep);
      out[(y * ow + k) * 4 + 3] *= 1 - sides[0][y] * gone;
      out[(y * ow + ow - 1 - k) * 4 + 3] *= 1 - sides[1][y] * gone;
    }
  }
  await sharp(out, { raw: { width: size.width, height: size.height, channels: 4 } })
    .webp({ quality: 86, alphaQuality: 92 })
    .toFile(join(to, `${id}.webp`));
}

await mkdir(to, { recursive: true });
const all = (await readdir(from)).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4));
const queue = only.length > 0 ? only : all;
const failed = [];
let done = 0;
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let id = queue.pop(); id; id = queue.pop()) {
      try {
        await cut(id);
        done++;
      } catch (err) {
        failed.push(`${id}: ${err.message}`);
      }
    }
  }),
);
console.log(`${done} cut`, failed);
if (only.length === 0) {
  const ids = Object.keys(boxes).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const rows = ids.map((id) => `  ${JSON.stringify(id)}: [${boxes[id].join(', ')}]`);
  const list = new URL('../../src/lib/debate/cutouts.json', import.meta.url);
  await writeFile(list, `{\n${rows.join(',\n')}\n}\n`);
  console.log(`${ids.length} can come out over the top`);
}
