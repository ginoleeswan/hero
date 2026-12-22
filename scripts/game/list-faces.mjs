/**
 * Write down where the face is in every painting, so a fight can be framed round
 * two faces rather than round the middle of two canvases.
 *
 *   swiftc -O scripts/game/find-faces.swift -o <bin>      (macOS: it uses Vision)
 *   <bin> <cut-outs dir> <paintings>/*.jpg > faces.jsonl
 *   node scripts/game/list-faces.mjs faces.jsonl <cut-outs dir> <paintings dir>
 *
 * They all look to the right, so the nose is wherever the outline of the cut-out
 * goes furthest right between the brow and the mouth. Vision misses most masks
 * and helmets: for those the box is the one in packets.json, which was placed by
 * eye, and the size of the head is worked out from the outline.
 *
 * Written to src/lib/debate/faces.json as [nose, eyes, size, shape]: how far
 * across the nose is, how far down the eyes are, how tall the face is, and the
 * painting's width for its height, all in thousandths, and then the colour behind
 * them. A few were painted with a
 * white border: for those there are two more, how much to take off each side and
 * how much off the top and bottom.
 */
import { access, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const [found, cuts, paintings] = process.argv.slice(2);
if (!paintings) {
  console.error(
    'Usage: node scripts/game/list-faces.mjs <faces.jsonl> <cut-outs dir> <paintings dir>',
  );
  process.exit(1);
}
const read = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const { heroes } = await read('../../src/lib/game/packets.json');
const placed = Object.fromEntries(Object.values(heroes).map((h) => [h.id, h.face]));
const W = 350;

/**
 * [nose, eyes, size] read off the painting: where a fist, a shield or a beam of
 * light goes further than the nose, or they are too small in it to be found. A
 * nose less than nothing is that far from the other side: they face left.
 */
const BY_HAND = {
  196: [0.79, 0.41, 0.29],
  'cv-94118': [0.872, 0.303, 0.18],
  'cv-5441': [0.773, 0.326, 0.276],
  'cv-2856': [0.595, 0.12, 0.05],
  'cv-1451': [0.908, 0.412, 0.165],
  'cv-2170': [0.875, 0.412, 0.25],
  'cv-4750': [-0.06, 0.37, 0.3],
  'cv-4324': [0.67, 0.58, 0.15],
  'cv-3228': [0.84, 0.48, 0.28],
  'cv-2860': [0.836, 0.527, 0.21],
  h_80b90c26: [0.875, 0.425, 0.14],
  h_04eb57a6: [0.56, 0.08, 0.05],
  h_850dd0ee: [0.91, 0.44, 0.28],
  h_b915d391: [0.85, 0.49, 0.21],
  h_e3dbea9a: [0.89, 0.45, 0.225],
  h_f8f41dfd: [0.911, 0.35, 0.25],
  149: [0.8, 0.485, 0.29],
  344: [0.884, 0.34, 0.243],
  'cv-3400': [0.845, 0.58, 0.25],
  'cv-2743': [0.75, 0.515, 0.31],
  'cv-16164': [0.885, 0.34, 0.25],
  'cv-2936': [0.878, 0.45, 0.25],
  h_152a6ae4: [0.793, 0.54, 0.31],
  h_dcfc3772: [0.876, 0.44, 0.24],
  'cv-53244': [0.882, 0.425, 0.3],
  h_c569516e: [0.876, 0.38, 0.285],
  'cv-3211': [0.875, 0.43, 0.3],
};

/** What is cut off every painting anyway: TRIM in src/lib/debate/painting.ts. */
const TRIM = [0.03, 0.02];

/** How far in from the edges the white goes, across and down. */
async function border(id) {
  const { data, info } = await sharp(`${paintings}/${id}.jpg`)
    .resize(W)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  // A line of it is white if nearly all of it is.
  const white = (n, at) => {
    let count = 0;
    for (let i = 0; i < n; i++) if (data[at(i)] > 236) count++;
    return count > n * 0.8;
  };
  const deep = (most, line) => {
    let n = 0;
    for (let i = 0; i < most; i++) if (line(i)) n = i + 1;
    return n;
  };
  const row = (y) => white(w, (x) => y * w + x);
  const col = (x) => white(h, (y) => y * w + x);
  const across =
    Math.max(
      deep(w * 0.12, col),
      deep(w * 0.12, (i) => col(w - 1 - i)),
    ) / w;
  const down =
    Math.max(
      deep(h * 0.12, row),
      deep(h * 0.12, (i) => row(h - 1 - i)),
    ) / h;
  if (across <= TRIM[0] - 0.008 && down <= TRIM[1] - 0.008) return [];
  return [Math.max(TRIM[0], across + 0.012), Math.max(TRIM[1], down + 0.012)];
}

/** The colour behind them on the side their back is to, to carry on past the edge. */
async function ground(id, height, solid, leftward, inset) {
  const px = await sharp(`${paintings}/${id}.jpg`)
    .resize(W, height, { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer();
  const from = Math.round(W * (inset + 0.01));
  // The strip next to the edge, or further in if their hair is all along it.
  for (const wide of [0.05, 0.15, 0.4, 0.95]) {
    const found = [[], [], []];
    for (let y = Math.round(height * (wide > 0.5 ? 0.05 : 0.12)); y < height * 0.62; y += 2) {
      for (let x = from; x < Math.min(W, from + W * wide); x += 2) {
        const at = leftward ? W - 1 - x : x;
        if (solid(at, y) || solid(Math.min(W - 1, at + 5), y) || solid(Math.max(0, at - 5), y))
          continue;
        for (let c = 0; c < 3; c++) found[c].push(px[(y * W + at) * 3 + c]);
      }
    }
    if (found[0].length < 60) continue;
    const middle = found.map((v) => v.sort((a, b) => a - b)[v.length >> 1]);
    return `#${middle.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  }
  return '';
}

async function measure({ id, faces }) {
  const cut = `${cuts}/${id}.png`;
  if (
    !(await access(cut).then(
      () => true,
      () => false,
    ))
  )
    return null;
  // The biggest: the others are masks, badges and folds of cloth.
  const [best] = faces.sort((a, b) => b[3] - a[3]);
  const seen = best && best[3] > 0.15;
  const face = seen ? best : placed[id];
  if (!face) return null;
  const { width, height } = await sharp(cut).metadata();
  const H = Math.round((W * height) / width);
  const px = await sharp(cut).ensureAlpha().extractChannel(3).resize(W, H).raw().toBuffer();
  const solid = (x, y) => px[y * W + x] > 110;
  const right = (y) => {
    for (let x = W - 1; x >= 0; x--) if (solid(x, y)) return x;
    return -1;
  };
  const left = (y) => {
    for (let x = 0; x < W; x++) if (solid(x, y)) return x;
    return W;
  };
  const [, top, , tall] = face;
  let nose = Math.round((top + tall * 0.45) * H);
  for (let y = nose; y < (top + tall * 0.75) * H; y++) if (right(y) > right(nose)) nose = y;
  let crown = 0;
  while (crown < H - 1 && right(crown) < 0) crown++;
  // Fitted to the ones Vision did see: half of them come out within a tenth.
  const outline = 0.195 * ((nose - crown) / H) + 0.216 * ((right(nose) - left(nose)) / W) + 0.044;
  const size = seen ? tall : (Math.min(0.36, Math.max(0.2, outline)) + tall) / 2;
  const seenAs = BY_HAND[id.startsWith('h_') ? id.slice(0, 10) : id];
  const face4 = [...(seenAs ?? [right(nose) / W, top + tall * 0.28, size]), width / height];
  const edge = await border(id);
  // Somebody small in a wide border can have their head in it: never cut into that.
  if (edge[1]) edge[1] = Math.max(TRIM[1], Math.min(edge[1], crown / H - 0.005));
  const behind = await ground(id, H, solid, face4[0] < 0, edge[0] ?? TRIM[0]);
  const whole = (v) => Math.round(v * 1000);
  return [...face4.map(whole), JSON.stringify(behind), ...edge.map(whole)];
}

const lines = (await readFile(found, 'utf8'))
  .trim()
  .split('\n')
  .map((l) => JSON.parse(l));
const faces = {};
for (let i = 0; i < lines.length; i += 8) {
  const batch = lines.slice(i, i + 8);
  (await Promise.all(batch.map(measure))).forEach((f, j) => {
    if (f) faces[batch[j].id] = f;
  });
}
const ids = Object.keys(faces).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
const rows = ids.map((id) => `  ${JSON.stringify(id)}: [${faces[id].join(', ')}]`);
const out = new URL('../../src/lib/debate/faces.json', import.meta.url);
await writeFile(out, `{\n${rows.join(',\n')}\n}\n`);
console.log(`${ids.length} faces`);
