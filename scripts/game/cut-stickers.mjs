/**
 * Turn characters cut out of their portraits into die-cut stickers.
 *
 *   node scripts/game/cut-stickers.mjs <cutouts> <out> [id ...]
 *
 * <cutouts> holds `<heroId>.png`: the portrait with its background removed (any
 * matting tool; ours used the macOS subject lift). <out> receives
 * `<heroId>.webp`, ready for upload-stickers.mjs.
 *
 * Three things make a cut-out look like a sticker rather than a bad crop:
 *   1. The matte is pulled in a few pixels. Every matte keeps a sliver of the
 *      old background, and on a white border that sliver is a coloured halo.
 *   2. The two bottom corners are rounded where the portrait was cropped, so
 *      the body ends like a die-cut shape and not like a photograph.
 *   3. The border is grown from the shape itself, with a slightly darker lip.
 */
import { mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const MAX = 900;
const BORDER = 15;
/** How far the matte is pulled in, as a share of the portrait's width. */
const SHAVE = 0.0034;

const [from, to, ...only] = process.argv.slice(2);
if (!from || !to) {
  console.error('Usage: node scripts/game/cut-stickers.mjs <cutouts> <out> [id ...]');
  process.exit(1);
}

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

function alphaOf(rgba, count) {
  const alpha = Buffer.alloc(count);
  for (let i = 0; i < count; i++) alpha[i] = rgba[i * 4 + 3];
  return alpha;
}

async function cut(file) {
  const { data, info } = await sharp(join(from, file))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;

  // 1. shave. The picture's own edges are not matte edges, so pad before blurring.
  const pad = Math.ceil(w * SHAVE * 6);
  const pw = w + pad * 2;
  const ph = h + pad * 2;
  const wide = Buffer.alloc(pw * ph);
  for (let y = 0; y < ph; y++) {
    const sy = Math.min(h - 1, Math.max(0, y - pad));
    for (let x = 0; x < pw; x++) {
      const sx = Math.min(w - 1, Math.max(0, x - pad));
      wide[y * pw + x] = data[(sy * w + sx) * 4 + 3];
    }
  }
  const soft = await blurred(wide, pw, ph, w * SHAVE);
  // 2. round the two bottom corners
  const r = w * 0.2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4 + 3;
      const kept = ramp(soft[(y + pad) * pw + x + pad] / 255, 0.8, 0.98);
      const dx = x < r ? r - x : x > w - r ? x - w + r : 0;
      const dy = y > h - r ? y - h + r : 0;
      const corner = dx && dy ? ramp(r - Math.hypot(dx, dy), -0.7, 0.7) : 1;
      data[i] = Math.round(Math.min(data[i], kept * 255) * corner);
    }
  }

  // 3. the border
  const margin = BORDER * 3;
  const art = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .trim({ threshold: 0 })
    .resize(MAX, MAX, { fit: 'inside' })
    .extend({ top: margin, bottom: margin, left: margin, right: margin, background: '#0000' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = art.info;
  const count = W * H;
  const spread = await blurred(alphaOf(art.data, count), W, H, BORDER);
  const out = Buffer.alloc(count * 4);
  for (let i = 0; i < count; i++) {
    const v = spread[i] / 255;
    const a = art.data[i * 4 + 3] / 255;
    const face = ramp(v, 0.05, 0.1);
    const paper = [214 + 41 * face, 207 + 46 * face, 196 + 52 * face];
    for (let c = 0; c < 3; c++) out[i * 4 + c] = art.data[i * 4 + c] * a + paper[c] * (1 - a);
    out[i * 4 + 3] = 255 * Math.max(ramp(v, 0.028, 0.046), a);
  }
  await sharp(out, { raw: { width: W, height: H, channels: 4 } })
    .trim({ threshold: 0 })
    .webp({ quality: 88, alphaQuality: 95 })
    .toFile(join(to, file.replace(/\.png$/, '.webp')));
}

await mkdir(to, { recursive: true });
const files = (await readdir(from)).filter(
  (f) => f.endsWith('.png') && (only.length === 0 || only.includes(f.slice(0, -4))),
);
const failed = [];
await Promise.all(
  Array.from({ length: 5 }, async () => {
    for (let file = files.pop(); file; file = files.pop()) {
      await cut(file).catch((err) => failed.push(`${file}: ${err.message}`));
    }
  }),
);
if (failed.length) {
  console.error(failed.join('\n'));
  process.exit(1);
}
