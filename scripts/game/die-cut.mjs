/**
 * The white border every sticker has, grown from the shape of what is on it.
 * Shared by cut-stickers.mjs (characters) and cut-sheets.mjs (everything else),
 * so the two look as if they came off the same roll.
 */
import sharp from 'sharp';

export const ramp = (x, a, b) => Math.max(0, Math.min(1, (x - a) / (b - a)));

/** One channel, blurred, as fractions. Done here and not by sharp because sharp
 *  rounds to 256 levels: the edge of the border is cut from about two of them, and
 *  comes out as steps. */
export function spread(alpha, w, h, sigma) {
  const reach = Math.ceil(sigma * 3);
  const weight = Float32Array.from({ length: reach + 1 }, (_, i) =>
    Math.exp((-i * i) / (2 * sigma * sigma)),
  );
  const total = weight.reduce((sum, v, i) => sum + (i ? v * 2 : v), 0);
  const across = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const value = alpha[y * w + x];
      if (!value) continue;
      const [from, to] = [Math.max(0, x - reach), Math.min(w - 1, x + reach)];
      for (let t = from; t <= to; t++) across[y * w + t] += value * weight[Math.abs(t - x)];
    }
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let t = Math.max(0, y - reach); t <= Math.min(h - 1, y + reach); t++) {
      const k = weight[Math.abs(t - y)];
      for (let x = 0; x < w; x++) out[y * w + x] += across[t * w + x] * k;
    }
  }
  const scale = 1 / (total * total * 255);
  for (let i = 0; i < out.length; i++) out[i] *= scale;
  return out;
}

/**
 * `art` is RGBA and `shape` one channel: what the border goes round, which can be
 * more than what is painted. Both are w by h, with room for the border.
 */
export async function dieCut({ art, shape, w, h, border, edge = 0.031, file }) {
  const near = spread(shape, w, h, border);
  // The edge is a pixel and a half wide whatever the size of the sticker.
  const soft = 0.11 / border;
  const out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const a = art[i * 4 + 3] / 255;
    const face = ramp(near[i], edge * 1.25, edge * 2.7);
    const paper = [214 + 41 * face, 207 + 46 * face, 196 + 52 * face];
    for (let c = 0; c < 3; c++) out[i * 4 + c] = art[i * 4 + c] * a + paper[c] * (1 - a);
    out[i * 4 + 3] = 255 * Math.max(ramp(near[i], edge - soft / 2, edge + soft / 2), a);
  }
  return sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .trim({ threshold: 0 })
    .webp({ quality: 90, alphaQuality: 95 })
    .toFile(file);
}
