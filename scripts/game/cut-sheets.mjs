/**
 * Cut the painted sheets into stickers: everything that is not a character.
 *
 *   node scripts/game/cut-sheets.mjs <sheets> <out> [sheet ...]
 *
 * <sheets> holds `<sheet>.png`: nine stickers, three by three, on flat pale grey.
 * <out> receives `clue/<name>.webp` for each, and `icon/<name>.webp` with no
 * border of ours for the few that are also used as labels. Upload both with
 * upload-stickers.mjs.
 *
 * A sticker is no sharper than its sheet. They were painted 1024 wide, which is
 * 380 to a sticker and not enough for a phone, so the sheets were enlarged four
 * times (Cloudinary's `e_upscale`, in five pieces, since it refuses anything over
 * 4.2 megapixels) and cut from that. The paintings are kept at `game-stickers/sheets`.
 * Do not enlarge there again: it costs a hundred conversions a piece, and those 21
 * sheets used most of a month's allowance. See docs/architecture/images.md.
 */
import { mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { dieCut, ramp, spread } from './die-cut.mjs';

/** What is on each sheet, left to right and top to bottom. A dash is not used. */
const SHEETS = {
  a: 'whip diamond bomb sword raygun lens bow grapple money',
  b: 'paw bolt fire brain skull wing arm ice potion',
  c: 'planet gotham castle wave flask temple mask crown comics',
  d: 'hammer katanas boomerang crossbow mace trident wand star-knife shield',
  e: 'heat-eye speed-boot tornado moon-smash psychic heal ghost shadow web',
  f: 'jungle peak volcano farm mansion reef pyramid future cave',
  g: 'wolf bat cobra spider tiger raven shark eagle dragon',
  h: 'gauntlet jetpack belt robot power-crystal computer serum button gear-heart',
  i: 'cape domino boots top-hat cloak specs knight gloves fedora',
  j: 'camera detective doctor judge astronaut treasure soldier engineer writer',
  k: 'pizza cookie carrot ramen - apple burger doughnut tankard',
  l: '- saucer rocket chopper pirate-ship submarine surfboard broom freighter',
  m: 'spellbook crystal-ball lamp medusa laurel halo hourglass pumpkin mirror',
  n: 'boom punch laugh heartbreak shock thumbs clap slime trophy',
  o: 'gold-mask bullseye phoenix key clover comet goblet moon firework',
  p: '1930s 1940s 1950s 1960s 1970s 1980s 1990s 2000s 2010s',
  q: '- 1920s 1800s hero villain both ancient loner team',
  s: 'from-comic from-film from-tv from-game - from-novel from-paper from-cartoon from-toy',
  t: 'alien tin-robot god mutant monster human undead vampire demon',
  u: 'radioactive trained born-with-it cursed rich orphan meteor vengeance royal',
  v: 'smash zoom outsmarted clang zap slice ko flawless upset',
};
/** How far from the colour of the sheet a glow is before none of the sheet is in it. */
const GLOW = 90;
const ICONS = ['arm', 'bolt', 'brain', 'shield', 'katanas', 'speed-boot'];

/** The painting's long side, and its border: the same share of it as a character's. */
const [ART, BORDER, ICON] = [720, 16, 480];

const [from, to, ...only] = process.argv.slice(2);
if (!from || !to) {
  console.error('Usage: node scripts/game/cut-sheets.mjs <sheets> <out> [sheet ...]');
  process.exit(1);
}
sharp.concurrency(1);

/** Every patch of touching pixels that pass `test`, one at a time. */
function* patches(w, h, test) {
  const seen = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || !test(start)) continue;
    let [head, tail] = [0, 1];
    queue[0] = start;
    seen[start] = 1;
    while (head < tail) {
      const p = queue[head++];
      const x = p % w;
      for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q < 0 || q >= w * h || seen[q] || !test(q)) continue;
        seen[q] = 1;
        queue[tail++] = q;
      }
    }
    yield queue.subarray(0, tail);
  }
}

/** Which pixels have one that passes `test` within `reach`, sideways and up or down. */
function near(w, h, reach, test) {
  const r = Math.round(reach);
  const pass = (from, side, step, lines, across) => {
    const out = new Uint8Array(from.length);
    for (let line = 0; line < lines; line++) {
      let count = 0;
      const at = (i) => line * across + i * step;
      for (let i = -r; i < side; i++) {
        if (i + r < side) count += from[at(i + r)];
        if (i - r - 1 >= 0) count -= from[at(i - r - 1)];
        if (i >= 0) out[at(i)] = count > 0 ? 1 : 0;
      }
    }
    return out;
  };
  const start = Uint8Array.from({ length: w * h }, (_, p) => (test(p) ? 1 : 0));
  return pass(pass(start, w, 1, h, w), h, w, w, 1);
}

async function cutSheet(sheet) {
  const { data, info } = await sharp(join(from, `${sheet}.png`))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const n = w * h;
  // Every length below was measured on a sheet 1024 wide.
  const k = w / 1024;
  const grey = [0, 1, 2].map((c) => {
    const top = Array.from({ length: w }, (_, x) => data[(w * 3 + x) * 3 + c]);
    return top.sort((a, b) => a - b)[w >> 1];
  });
  const off = (p) =>
    Math.max(
      Math.abs(data[p * 3] - grey[0]),
      Math.abs(data[p * 3 + 1] - grey[1]),
      Math.abs(data[p * 3 + 2] - grey[2]),
    );
  const low = (p) => Math.min(data[p * 3], data[p * 3 + 1], data[p * 3 + 2]);
  const high = (p) => Math.max(data[p * 3], data[p * 3 + 1], data[p * 3 + 2]);

  // 1. The sheet: what can be reached from outside, and what is trapped in a loop.
  // Trapped means ringed by the pure white the stickers were painted with, which
  // nothing in a painting is. The same grey with anything else round it is armour.
  const sheetAt = new Uint8Array(n);
  for (const patch of patches(w, h, (p) => off(p) <= 20)) {
    if (patch.length > n / 20) for (const p of patch) sheetAt[p] = 1;
  }
  const ring = Math.round(3 * k);
  const neutral = (p) => high(p) - low(p) <= 12;
  const greyish = (p) => !sheetAt[p] && neutral(p) && low(p) > grey[0] - 40 && high(p) < 244;
  const inside = new Int32Array(n);
  let count = 0;
  for (const patch of patches(w, h, greyish)) {
    if (patch.length < k * k) continue;
    count++;
    for (const p of patch) inside[p] = count;
    let [ringed, all] = [0, 0];
    for (const p of patch) {
      for (const step of [-1, 1, -w, w]) {
        if (inside[p + step] === count) continue;
        all++;
        const beyond = p + step * ring;
        if (beyond >= 0 && beyond < n && low(beyond) > 249) ringed++;
      }
    }
    if (ringed > all * 0.75) for (const p of patch) sheetAt[p] = 1;
  }

  // 2. The white they were painted with, and the seam where it meets the sheet. Ours
  // goes there instead: two whites, one inside the other, show as a line of flecks.
  // On some sheets the seam is a painted shadow, which is any grey with white close by.
  const white = near(w, h, 5 * k, (p) => low(p) > 249);
  const paper = new Uint8Array(n);
  let rim = [];
  for (let p = 0; p < n; p++) if (sheetAt[p]) rim.push(p);
  const [seam, shadow, deep] = [2.5 * k, 6 * k, 13 * k];
  for (let far = 1; far <= deep && rim.length; far++) {
    const next = [];
    for (const p of rim) {
      const x = p % w;
      for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q < 0 || q >= n || sheetAt[q] || paper[q]) continue;
        const least = far <= shadow && white[q] ? 80 : far <= seam ? 14 : 0;
        const pale = low(q) > (least ? Math.min(...grey) - least : 234);
        if (!pale || high(q) - low(q) > 14) continue;
        paper[q] = 1;
        next.push(q);
      }
    }
    rim = next;
  }

  // What is left of a shadow is a few pale specks with nothing round them.
  for (const patch of patches(w, h, (p) => !sheetAt[p] && !paper[p])) {
    if (patch.length > 40 * k * k) continue;
    let [tone, tint] = [0, 0];
    for (const p of patch) {
      tone += low(p);
      tint += high(p) - low(p);
    }
    if (tint > patch.length * 14 || tone < patch.length * 110) continue;
    for (const p of patch) paper[p] = 1;
  }

  // 3. A glow fades into the sheet, so the grey in it is taken out again and it fades
  // into the border. A glow has no edge: anything that starts suddenly is painted.
  const glow = new Uint8Array(n);
  rim = [];
  for (let p = 0; p < n; p++) if (sheetAt[p]) rim.push(p);
  for (let far = 1; far <= 30 * k && rim.length; far++) {
    const next = [];
    for (const p of rim) {
      const x = p % w;
      for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q < 0 || q >= n || sheetAt[q] || paper[q] || glow[q]) continue;
        if (off(q) > GLOW || Math.abs(off(q) - off(p)) > 10) continue;
        glow[q] = 1;
        next.push(q);
      }
    }
    rim = next;
  }

  // 4. Each piece belongs to the sticker whose square its middle is in.
  const owner = new Uint8Array(n).fill(9);
  const boxes = Array.from({ length: 9 }, () => [w, h, 0, 0]);
  for (const patch of patches(w, h, (p) => !sheetAt[p])) {
    if (patch.length < 14 * k * k) continue;
    let [sx, sy] = [0, 0];
    for (const p of patch) {
      sx += p % w;
      sy += Math.floor(p / w);
    }
    const third = (sum, side) => Math.min(2, Math.floor((sum / patch.length / side) * 3));
    const cell = third(sy, h) * 3 + third(sx, w);
    const box = boxes[cell];
    for (const p of patch) {
      owner[p] = cell;
      const [x, y] = [p % w, Math.floor(p / w)];
      if (x < box[0]) box[0] = x;
      if (y < box[1]) box[1] = y;
      if (x > box[2]) box[2] = x;
      if (y > box[3]) box[3] = y;
    }
  }

  for (const [cell, name] of SHEETS[sheet].split(' ').entries()) {
    if (name === '-') continue;
    const [left, top, right, bottom] = boxes[cell];
    const [bw, bh] = [right - left + 1, bottom - top + 1];
    const rgba = Buffer.alloc(bw * bh * 4);
    const shape = Buffer.alloc(bw * bh);
    for (let y = 0; y < bh; y++) {
      for (let x = 0; x < bw; x++) {
        const [i, p] = [y * bw + x, (y + top) * w + x + left];
        if (owner[p] !== cell) continue;
        shape[i] = 255;
        const a = paper[p] ? 0 : glow[p] ? Math.max(0.02, ramp(off(p), 14, GLOW)) : 1;
        for (let c = 0; c < 3; c++) {
          const own = a ? (data[p * 3 + c] - grey[c] * (1 - a)) / a : 0;
          rgba[i * 4 + c] = Math.max(0, Math.min(255, own));
        }
        rgba[i * 4 + 3] = a * 255;
      }
    }
    const margin = BORDER * 3;
    const room = { top: margin, bottom: margin, left: margin, right: margin };
    const fit = (image, side) => image.resize(side, side, { fit: 'inside' });
    const art = await fit(sharp(rgba, { raw: { width: bw, height: bh, channels: 4 } }), ART)
      .extend({ ...room, background: '#0000' })
      .raw()
      .toBuffer({ resolveWithObject: true });
    const solid = await fit(sharp(shape, { raw: { width: bw, height: bh, channels: 1 } }), ART)
      .extend({ ...room, background: '#000' })
      .extractChannel(0)
      .raw()
      .toBuffer();
    await dieCut({
      art: art.data,
      shape: solid,
      w: art.info.width,
      h: art.info.height,
      border: BORDER,
      file: join(to, 'clue', `${name}.webp`),
    });
    if (!ICONS.includes(name)) continue;
    // A label keeps the thin white line it was painted with, pulled in enough to
    // lose the sheet, and nothing round that.
    const within = spread(shape, bw, bh, 1.7 * k);
    for (let i = 0; i < bw * bh; i++) {
      const a = rgba[i * 4 + 3] / 255;
      for (let c = 0; c < 3; c++) rgba[i * 4 + c] = rgba[i * 4 + c] * a + 255 * (1 - a);
      rgba[i * 4 + 3] = ramp(within[i], 0.68, 0.98) * 255;
    }
    await sharp(rgba, { raw: { width: bw, height: bh, channels: 4 } })
      .trim({ threshold: 0 })
      .resize(ICON, ICON, { fit: 'inside' })
      .webp({ quality: 90, alphaQuality: 95 })
      .toFile(join(to, 'icon', `${name}.webp`));
  }
}

await mkdir(join(to, 'clue'), { recursive: true });
await mkdir(join(to, 'icon'), { recursive: true });
const sheets = (await readdir(from))
  .filter((f) => /^\w\.png$/.test(f))
  .map((f) => f[0])
  .filter((sheet) => SHEETS[sheet] && (only.length === 0 || only.includes(sheet)));
for (const sheet of sheets) {
  await cutSheet(sheet);
  console.log(sheet);
}
