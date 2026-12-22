// The crowd at the end of the landing page's story: 72 faces on one sheet, a dozen from each of
// six universes, so that filling the screen with people is one download and not seventy-two.
// Cut from our own copies of the paintings, never from Cloudinary.
//
//   node scripts/landing/build-everyone.mjs
//
// Writes public/landing/everyone.avif and src/lib/landing/everyone.json, in the order they
// stand in: the first is in the middle, and each universe is spread through all of it.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const EACH = 12;
const [ACROSS, TILE] = [12, { w: 240, h: 320 }];
/** One of each in turn, so that no two neighbours are from the same place. */
const ORDER = ['Star Wars', 'Marvel', 'Anime', 'DC', 'Games', 'Cartoons'];
/** Whoever the story was about. */
const MIDDLE = '208';

const read = (path) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url)));
/** Who may stand in it, by universe. The first twelve of each with a painting to cut are used. */
const wall = read('scripts/landing/who.json');
const held = read('src/lib/landing/held.json');
const faces = read('src/lib/debate/faces.json');
const copy = (id) =>
  new URL(`../../public/backup/painting/${encodeURIComponent(id)}.avif`, import.meta.url).pathname;

const taken = new Set();
const groups = ORDER.map((group) => {
  const all = wall[group].filter(
    ([id]) => !held[id] && !taken.has(id) && faces[id] && existsSync(copy(id)),
  );
  const first = all.filter(([id]) => id === MIDDLE);
  const some = [...first, ...all.filter(([id]) => id !== MIDDLE)].slice(0, EACH);
  if (some.length < EACH) throw new Error(`${group} has only ${some.length}`);
  some.forEach(([id]) => taken.add(id));
  return some;
});
const everyone = Array.from({ length: EACH }, (_, i) =>
  // Turned a little further each time round, or every universe is a spoke of a wheel.
  ORDER.map((_, g) => (i === 0 ? g : (g + i * 2 + (i % 2)) % ORDER.length)).map((g) => [
    ...groups[g][i],
    g,
  ]),
).flat();

/** Mostly face, and the eyes all on one line. */
const [SIZE, EYES, MIDDLE_OF_HEAD, BACK] = [0.4, 0.44, 0.5, 0.7];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
async function tile(id) {
  const [nose, eyes, size, , , tx = 0, ty = 0] = faces[id];
  const { width, height } = await sharp(copy(id)).metadata();
  const [mx, my] = [((tx || 20) / 1000) * width, ((ty || 15) / 1000) * height];
  // In pixels of the painting: how much of it there is in the tile.
  const h = Math.min(((size / 1000) * height) / SIZE, height - my * 2, ((width - mx * 2) * TILE.h) / TILE.w); // prettier-ignore
  const w = (h * TILE.w) / TILE.h;
  const face = (size / 1000) * height;
  const at = nose < 0 ? width + (nose / 1000) * width + BACK * face : (nose / 1000) * width - BACK * face; // prettier-ignore
  return sharp(copy(id))
    .extract({
      left: Math.round(clamp(at - MIDDLE_OF_HEAD * w, mx, width - mx - w)),
      top: Math.round(clamp((eyes / 1000) * height - EYES * h, my, height - my - h)),
      width: Math.floor(w),
      height: Math.floor(h),
    })
    .resize(TILE.w, TILE.h, { fit: 'fill', kernel: 'lanczos3' })
    .toBuffer();
}

const sheet = await Promise.all(
  everyone.map(async ([id], i) => ({
    input: await tile(id),
    left: (i % ACROSS) * TILE.w,
    top: Math.floor(i / ACROSS) * TILE.h,
  })),
);
const out = new URL('../../public/landing/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const { size } = await sharp({
  create: {
    width: ACROSS * TILE.w,
    height: Math.ceil(everyone.length / ACROSS) * TILE.h,
    channels: 3,
    background: '#0b1820',
  },
})
  .composite(sheet)
  .avif({ quality: 46, effort: 7 })
  .toFile(`${out}everyone.avif`);
writeFileSync(
  new URL('../../src/lib/landing/everyone.json', import.meta.url),
  `${JSON.stringify({ across: ACROSS, groups: ORDER, who: everyone })}\n`,
);
console.log(`${everyone.length} people, ${Math.round(size / 1024)} KB`);
