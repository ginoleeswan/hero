// A finished sheet, cut into its icons: what is behind them taken away, each one put in
// its frame the way the others are, and anything wrong with it said out loud.
import sharp from 'sharp';
import { ACROSS, PLACES, apart, type Rgb } from './sheet.ts';

/** How the icons there are sit in their frame: measured on 45 of them. */
const FRAME = { size: 400, tall: 0.852, wide: 0.9, foot: 0.926 };

export interface Cut {
  /** Its place on the sheet, from the top left. */
  at: number;
  icon: Buffer | null;
  /** Why it should be looked at twice, if it should. */
  flaw: string | null;
}

export class BadSheet extends Error {}

const middle = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];

/** What the sheet was really painted on, which is never quite what was asked for. */
function ground(px: Buffer, w: number, h: number): Rgb {
  const edge: Rgb[] = [];
  const add = (x: number, y: number) => {
    const o = (y * w + x) * 4;
    edge.push([px[o], px[o + 1], px[o + 2]]);
  };
  for (let x = 0; x < w; x += 2) for (const y of [2, h - 3]) add(x, y);
  for (let y = 0; y < h; y += 2) for (const x of [2, w - 3]) add(x, y);
  const at: Rgb = [
    middle(edge.map((p) => p[0])),
    middle(edge.map((p) => p[1])),
    middle(edge.map((p) => p[2])),
  ];
  const odd = edge.filter((p) => apart(p, at) > 60).length / edge.length;
  if (odd > 0.25) throw new BadSheet('It is not on one flat colour, so nothing can be cut out.');
  return at;
}

const NEAR = 40;
const FAR = 130;

/**
 * Take the ground away. Inside an icon nothing changes. Along its edge a pixel is part
 * icon and part ground: it gets the colour of the icon beside it, and is as solid as it
 * is that colour. Left as it was, every head would have a bright line round it.
 */
function lift(px: Buffer, w: number, h: number, behind: Rgb): void {
  const from = Buffer.from(px);
  const off = new Float32Array(w * h);
  for (let i = 0; i < off.length; i++)
    off[i] = apart([from[i * 4], from[i * 4 + 1], from[i * 4 + 2]], behind);
  const R = 3;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (off[i] <= NEAR) {
        px[i * 4 + 3] = 0;
        continue;
      }
      // In a gap a pixel or two wide the ground never quite shows, only tints it.
      let edge = off[i] < FAR;
      let [r, g, b, n] = [0, 0, 0, 0];
      let best = i;
      for (let dy = -R; dy <= R; dy++) {
        for (let dx = -R; dx <= R; dx++) {
          const [u, v] = [x + dx, y + dy];
          if (u < 0 || v < 0 || u >= w || v >= h) continue;
          const j = v * w + u;
          if (off[j] < FAR && Math.abs(dx) < R && Math.abs(dy) < R) edge = true;
          if (off[j] > off[best]) best = j;
          // Only from well inside: the one next to it may be half ground as well.
          if (off[j] < FAR || !inside(off, w, h, u, v)) continue;
          const o = j * 4;
          [r, g, b, n] = [r + from[o], g + from[o + 1], b + from[o + 2], n + 1];
        }
      }
      if (!edge) continue;
      // A hair is nowhere two pixels wide, so for that it is whichever is least like the ground.
      const own: Rgb =
        n > 0 ? [r / n, g / n, b / n] : [from[best * 4], from[best * 4 + 1], from[best * 4 + 2]];
      let [dot, len] = [0, 0];
      for (let c = 0; c < 3; c++) {
        dot += (from[i * 4 + c] - behind[c]) * (own[c] - behind[c]);
        len += (own[c] - behind[c]) ** 2;
      }
      const solid = Math.max(0, Math.min(1, dot / len));
      for (let c = 0; c < 3; c++) px[i * 4 + c] = Math.round(own[c]);
      px[i * 4 + 3] = Math.round(255 * solid);
    }
  }
}

const inside = (off: Float32Array, w: number, h: number, x: number, y: number) =>
  x > 0 &&
  y > 0 &&
  x < w - 1 &&
  y < h - 1 &&
  off[y * w + x - 1] > FAR &&
  off[y * w + x + 1] > FAR &&
  off[(y - 1) * w + x] > FAR &&
  off[(y + 1) * w + x] > FAR;

interface Piece {
  n: number;
  size: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** Which place its middle is in. */
  place: number;
}

/** Everything on the sheet that hangs together. */
function pieces(px: Buffer, w: number, h: number): { of: Int32Array; all: Piece[] } {
  const of = new Int32Array(w * h);
  const all: Piece[] = [];
  const todo: number[] = [];
  for (let start = 0; start < of.length; start++) {
    if (of[start] || px[start * 4 + 3] < 128) continue;
    const n = all.length + 1;
    const p: Piece = { n, size: 0, left: w, right: 0, top: h, bottom: 0, place: 0 };
    let [sx, sy] = [0, 0];
    of[start] = n;
    todo.push(start);
    while (todo.length > 0) {
      const i = todo.pop() as number;
      const [x, y] = [i % w, Math.floor(i / w)];
      p.size++;
      [sx, sy] = [sx + x, sy + y];
      [p.left, p.right] = [Math.min(p.left, x), Math.max(p.right, x)];
      [p.top, p.bottom] = [Math.min(p.top, y), Math.max(p.bottom, y)];
      const by = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const j of by) {
        if (j < 0 || j >= of.length || of[j] || px[j * 4 + 3] < 128) continue;
        of[j] = n;
        todo.push(j);
      }
    }
    const [cx, cy] = [sx / p.size / w, sy / p.size / h];
    p.place = Math.floor(cy * ACROSS) * ACROSS + Math.floor(cx * ACROSS);
    all.push(p);
  }
  return { of, all };
}

/** Every icon on the sheet. `many` is how many heads were asked for. */
export async function cut(sheet: Buffer, many: number = PLACES): Promise<Cut[]> {
  const { data: px, info } = await sharp(sheet)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  lift(px, w, h, ground(px, w, h));
  const { of, all } = pieces(px, w, h);
  const place = (w * h) / PLACES;
  const icons: Cut[] = [];
  for (let at = 0; at < many; at++) {
    const mine = all.filter((p) => p.place === at && p.size > place * 0.0004);
    const size = mine.reduce((sum, p) => sum + p.size, 0);
    if (size < place * 0.06) {
      icons.push({ at, icon: null, flaw: 'Nothing was drawn here' });
      continue;
    }
    const left = Math.min(...mine.map((p) => p.left));
    const right = Math.max(...mine.map((p) => p.right)) + 1;
    const top = Math.min(...mine.map((p) => p.top));
    const bottom = Math.max(...mine.map((p) => p.bottom)) + 1;
    const flaw =
      right - left > (w / ACROSS) * 1.25 || bottom - top > (h / ACROSS) * 1.25
        ? 'Joined to the one beside it'
        : left < 3 || top < 3 || right > w - 3 || bottom > h - 3
          ? 'Runs off the edge'
          : null;
    icons.push({ at, icon: await framed(px, of, w, mine, { left, right, top, bottom }), flaw });
  }
  return icons;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** One icon by itself: as tall as the others, in the middle, with its chin on the same line. */
async function framed(px: Buffer, of: Int32Array, w: number, mine: Piece[], box: Box) {
  const [bw, bh] = [box.right - box.left, box.bottom - box.top];
  const own = new Set(mine.map((p) => p.n));
  const out = Buffer.alloc(bw * bh * 4);
  const rows = of.length / w;
  /** Its own, or the soft edge of its own. */
  const belongs = (x: number, y: number) => {
    if (own.has(of[y * w + x])) return true;
    if (of[y * w + x] !== 0) return false;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const [u, v] = [x + dx, y + dy];
        if (u >= 0 && v >= 0 && u < w && v < rows && own.has(of[v * w + u])) return true;
      }
    return false;
  };
  for (let y = 0; y < bh; y++)
    for (let x = 0; x < bw; x++) {
      const [u, v] = [x + box.left, y + box.top];
      if (belongs(u, v)) px.copy(out, (y * bw + x) * 4, (v * w + u) * 4, (v * w + u) * 4 + 4);
    }
  const { size, tall, wide, foot } = FRAME;
  const k = Math.min((size * tall) / bh, (size * wide) / bw);
  const [ow, oh] = [Math.round(bw * k), Math.round(bh * k)];
  const input = await sharp(out, { raw: { width: bw, height: bh, channels: 4 } })
    .resize(ow, oh, { kernel: 'lanczos3' })
    .png()
    .toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: '#0000' } })
    .composite([{ input, left: Math.round((size - ow) / 2), top: Math.round(size * foot) - oh }])
    .png()
    .toBuffer();
}
