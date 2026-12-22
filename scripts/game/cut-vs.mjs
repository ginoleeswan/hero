/**
 * Cut the VS stickers out of their sheets and tear each one in two.
 *
 *   node scripts/game/cut-vs.mjs <in> <out>
 *
 * <in> holds `<kind>.png`: one VS, 1024 square, painted as a sticker on flat
 * #d9d9d9. Out come `<kind>-v`, `<kind>-s` and `<kind>-bolt`: the two halves and
 * whatever is tearing them apart. All of them are the same size, so laid on top
 * of each other they are the whole thing again. `src/components/vs/VsClash.tsx`
 * moves them; put them in a `vs/` folder and upload it with `upload-stickers.mjs`.
 *
 * The white border is drawn here rather than kept from the painting: one even
 * line round the letters and what splits them, and none round the shards, which
 * are flying off. A line round every little piece is a fussy shape, and it is the
 * shape that has to be read over somebody's costume.
 *
 * The five were painted from one another, so the tear is in the same place in
 * all of them. To add a sixth, paint it from `lava.png` and trace its tear here.
 */
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const [from, to] = process.argv.slice(2);
if (!from || !to) {
  console.error('Usage: node scripts/game/cut-vs.mjs <in> <out>');
  process.exit(1);
}

const LIGHTNING = [
  [385, 0], [362, 50], [260, 260], [215, 385], [200, 465], [200, 545], [147, 645], [68, 800], [50, 860],
]; // prettier-ignore
/** Where it tears, and the outline of what tears it. Measured from (300, 80). */
const TEAR = {
  lava: {
    tear: LIGHTNING,
    bolt: [[362, 50], [324, 165], [300, 220], [243, 347], [309, 320], [216, 472], [282, 452], [210, 582], [130, 710], [67, 800], [107, 692], [135, 625], [182, 525], [135, 542], [201, 407], [131, 431], [200, 320], [255, 235], [290, 180], [330, 107]],
    soft: 0.8,
  },
  stone: {
    tear: LIGHTNING,
    bolt: [[365, 50], [330, 150], [285, 265], [250, 350], [307, 318], [232, 455], [285, 455], [215, 590], [150, 710], [72, 800], [105, 700], [145, 600], [180, 520], [135, 535], [195, 405], [130, 432], [195, 300], [250, 210], [310, 120]],
    soft: 0.8,
  },
  cosmic: {
    tear: LIGHTNING,
    bolt: [[360, 55], [325, 165], [265, 290], [240, 350], [300, 315], [232, 455], [278, 455], [205, 590], [140, 710], [68, 800], [110, 680], [150, 590], [180, 520], [132, 545], [195, 405], [128, 432], [205, 300], [250, 230], [310, 140]],
    soft: 0.8,
  },
  steel: {
    tear: [[395, 0], [352, 60], [262, 280], [215, 440], [170, 570], [75, 785], [40, 860]],
    bolt: [[355, 55], [292, 250], [266, 350], [268, 440], [248, 500], [205, 585], [140, 695], [72, 785], [118, 650], [156, 550], [170, 495], [160, 440], [186, 385], [232, 270], [290, 160]],
    soft: 5,
    /** The middle of the burst, and how far it reaches. */
    hot: [215, 440, 34],
  },
  blade: {
    tear: [[385, 0], [360, 52], [325, 165], [240, 375], [150, 600], [100, 720], [46, 812], [30, 860]],
    bolt: [[361, 50], [338, 90], [306, 165], [243, 300], [178, 440], [113, 580], [74, 690], [44, 814], [62, 802], [137, 735], [168, 660], [207, 560], [272, 410], [322, 280], [357, 160], [363, 95]],
    soft: 0.8,
  },
}; // prettier-ignore
const LONG_SIDE = 720;
/** How thick the border is, how tight a corner it goes into, and the smallest
 *  gap it leaves open: all at the size they were painted. */
const [BORDER, NOOK, PINHOLE] = [19, 9, 1400];
const WHITE = [251, 248, 239];
/** Anything smaller than this is a shard, and not part of the letters. */
const SHARD = 7000;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const d = (points) => `M${points.map(([x, y]) => `${x + 300} ${y + 80}`).join('L')}`;

async function mask(w, h, path, blur) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path d="${path}Z" fill="#fff"/></svg>`;
  let shape = sharp(Buffer.from(svg)).ensureAlpha().extractChannel('alpha');
  if (blur) shape = shape.blur(blur);
  const { data, info } = await shape.raw().toBuffer({ resolveWithObject: true });
  return (p) => data[p * info.channels] / 255;
}

/** Every patch of touching pixels that pass `test`, as a list of lists. */
function patches(w, h, test) {
  const seen = new Uint8Array(w * h);
  const found = [];
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || !test(start)) continue;
    const patch = [];
    const queue = [start];
    seen[start] = 1;
    while (queue.length) {
      const p = queue.pop();
      patch.push(p);
      const x = p % w;
      for (const next of [x && p - 1, x < w - 1 && p + 1, p >= w && p - w, p + w]) {
        if (next === false || next >= w * h || seen[next] || !test(next)) continue;
        seen[next] = 1;
        queue.push(next);
      }
    }
    found.push(patch);
  }
  return found;
}

/** The painting on its own: no sheet, no border, and nothing left in the gaps. */
async function lift(file, { bolt, soft, hot }) {
  const { data, info } = await sharp(file)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const n = w * h;
  const at = (p) => [data[p * 3], data[p * 3 + 1], data[p * 3 + 2]];
  // What is white-hot is as pale as the paper, so it is kept by where it is.
  const inBolt = await mask(w, h, d(bolt), soft / 2);
  const glow = (p) => {
    if (!hot) return 0;
    const [x, y, r] = hot;
    const near = 1.6 - Math.hypot((p % w) - x - 300, Math.floor(p / w) - y - 80) / r;
    return Math.max(inBolt(p), clamp01(near));
  };
  const paper = (p) => {
    if (glow(p) > 0.5) return false;
    const [r, g, b] = at(p);
    const [low, high] = [Math.min(r, g, b), Math.max(r, g, b)];
    return low > 186 && high - low < 44 && r >= b - 2 && r - g < 18;
  };
  const gone = new Uint8Array(n);
  for (const patch of patches(w, h, paper)) {
    // The sheet, and the holes in the letters. Anything smaller is a highlight.
    const bolted = patch.filter((p) => inBolt(p) > 0.5).length / patch.length;
    if (patch.length > 1500 && bolted < 0.5) for (const p of patch) gone[p] = 1;
  }
  // Flecks of paper that were not quite the colour of the rest of it.
  for (const patch of patches(w, h, (p) => !gone[p])) {
    const pale = patch.reduce((sum, p) => sum + Math.min(...at(p)), 0) / patch.length;
    if (patch.length < 40 || pale > 165) for (const p of patch) gone[p] = 1;
  }
  const hard = Buffer.from(gone.map((v) => (v ? 0 : 255)));
  const edge = await sharp(hard, { raw: { width: w, height: h, channels: 1 } })
    .blur(1.1)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const rgba = Buffer.alloc(n * 4);
  let box = [w, h, 0, 0];
  /** The outline just inside an edge, which has paper mixed into it. */
  const outline = (p) => {
    let best = at(p);
    for (let y = -2; y <= 2; y++) {
      for (let x = -2; x <= 2; x++) {
        const q = p + y * w + x;
        if (q < 0 || q >= n || gone[q]) continue;
        const c = at(q);
        if (c[0] + c[1] + c[2] < best[0] + best[1] + best[2]) best = c;
      }
    }
    return best;
  };
  for (let p = 0; p < n; p++) {
    const cut = clamp01((edge.data[p * edge.info.channels] / 255 - 0.6) / 0.36);
    const a = Math.max(cut, glow(p));
    rgba.set(cut > 0 && cut < 1 && glow(p) < 0.1 ? outline(p) : at(p), p * 4);
    rgba[p * 4 + 3] = a * 255;
    if (a > 0.1) {
      const [x, y] = [p % w, Math.floor(p / w)];
      box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)];
    }
  }
  return { rgba, w, h, box };
}

/** How far every pixel is from the nearest one that is `on` (Felzenszwalb). */
function distances(on, w, h) {
  const FAR = 1e9;
  const f = Float64Array.from(on, (v) => (v ? 0 : FAR));
  const line = (n, index) => {
    const g = Float64Array.from({ length: n }, (_, i) => f[index(i)]);
    const v = new Int32Array(n);
    const z = new Float64Array(n + 1);
    [z[0], z[1]] = [-FAR, FAR];
    let k = 0;
    for (let q = 1; q < n; q++) {
      const meet = () => (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * (q - v[k]));
      let at = meet();
      while (at <= z[k]) {
        k--;
        at = meet();
      }
      k++;
      v[k] = q;
      [z[k], z[k + 1]] = [at, FAR];
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      f[index(q)] = (q - v[k]) ** 2 + g[v[k]];
    }
  };
  for (let x = 0; x < w; x++) line(h, (i) => i * w + x);
  for (let y = 0; y < h; y++) line(w, (i) => y * w + i);
  return f.map(Math.sqrt);
}

/** The border, as how much of it there is at each pixel. */
function borderOf(solid, w, h) {
  // Out too far and back again, which rounds off every nook on the way.
  const near = distances(solid, w, h);
  const back = distances(
    near.map((far) => (far > BORDER + NOOK ? 1 : 0)),
    w,
    h,
  );
  const line = back.map((far) => clamp01(far - NOOK + 0.5));
  // A pinhole through it is only a speck of somebody's costume.
  for (const hole of patches(w, h, (p) => line[p] < 0.5)) {
    if (hole.length < PINHOLE) for (const p of hole) line[p] = 1;
  }
  return line;
}

const kinds = Object.keys(TEAR);
const lifted = await Promise.all(kinds.map((kind) => lift(join(from, `${kind}.png`), TEAR[kind])));
// One frame for all of them, so every VS is the same size on the page.
const edge = (i, pick) => pick(...lifted.map((l) => l.box[i]));
const room = BORDER + 3;
const [left, top] = [edge(0, Math.min) - room, edge(1, Math.min) - room];
const frame = {
  left,
  top,
  width: edge(2, Math.max) - left + 1 + room,
  height: edge(3, Math.max) - top + 1 + room,
};
await mkdir(to, { recursive: true });
let made;
for (const [i, kind] of kinds.entries()) {
  const { rgba, w, h } = lifted[i];
  const { tear, bolt, soft } = TEAR[kind];
  const inV = await mask(w, h, `${d(tear)}L0 ${h}L0 0`);
  const inBolt = await mask(w, h, d(bolt), soft);
  const parts = { v: inV, s: (p) => 1 - inV(p), bolt: inBolt };
  const shown = (p) => rgba[p * 4 + 3] > 127;
  const solid = new Uint8Array(w * h);
  for (const patch of patches(w, h, shown)) {
    if (patch.length > SHARD) for (const p of patch) solid[p] = 1;
  }
  const border = borderOf(solid, w, h);
  // Something small with the border all round it is a speck, not a shard.
  for (const patch of patches(w, h, (p) => shown(p) && !solid[p])) {
    const inside = patch.filter((p) => border[p] > 0.9).length;
    if (inside > patch.length * 0.9) for (const p of patch) rgba[p * 4 + 3] = 0;
  }
  // Every bit of the border goes with the piece it is nearest to.
  const names = Object.keys(parts);
  const reach = names.map((name) =>
    distances(
      solid.map((on, p) => (on && parts[name](p) > 0.5 ? 1 : 0)),
      w,
      h,
    ),
  );
  const ownerOf = (p) => {
    // Under a shard it goes with the shard, or it would be drawn over it.
    if (!solid[p] && shown(p)) return inV(p) > 0.5 ? 'v' : 's';
    const far = reach.map((r) => r[p]);
    return names[far.indexOf(Math.min(...far))];
  };
  for (const [part, share] of Object.entries(parts)) {
    const layer = Buffer.from(rgba);
    for (let p = 0; p < w * h; p++) {
      const art = (rgba[p * 4 + 3] / 255) * share(p);
      const under = border[p] && ownerOf(p) === part ? border[p] * (1 - rgba[p * 4 + 3] / 255) : 0;
      const a = art + under;
      if (under) {
        for (let c = 0; c < 3; c++) {
          layer[p * 4 + c] = (rgba[p * 4 + c] * art + WHITE[c] * under) / a;
        }
      }
      layer[p * 4 + 3] = a * 255;
    }
    made = await sharp(layer, { raw: { width: w, height: h, channels: 4 } })
      .extract(frame)
      .resize(LONG_SIDE, LONG_SIDE, { fit: 'inside' })
      .webp({ quality: 88, alphaQuality: 95 })
      .toFile(join(to, `${kind}-${part}.webp`));
  }
}
console.log(`${kinds.length} torn, ${made.width}x${made.height}`, frame);
