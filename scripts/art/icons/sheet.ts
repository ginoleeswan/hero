// What is sent for a sheet: the heads to draw, laid out three by three, and the words.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import type { Person } from './who.ts';

export const ACROSS = 3;
export const PLACES = ACROSS * ACROSS;
/** How big a place is on the sheet we send. */
const PLACE = 480;
const GAP = 24;

export type Rgb = readonly [number, number, number];
export interface Key {
  name: string;
  hex: string;
  rgb: Rgb;
}

/**
 * What the icons are drawn on, to be cut away afterwards. Never white: half of Westeros
 * has white hair. It is whichever of these is furthest from anything they are wearing.
 */
export const KEYS: readonly Key[] = [
  { name: 'magenta', hex: '#FF00FF', rgb: [255, 0, 255] },
  { name: 'green', hex: '#00FF00', rgb: [0, 255, 0] },
  { name: 'blue', hex: '#0000FF', rgb: [0, 0, 255] },
];

export const apart = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The key with the fewest pixels anywhere near it. */
export function keyFor(pixels: readonly Rgb[]): Key {
  const near = (key: Key) => pixels.filter((p) => apart(p, key.rgb) < 190).length;
  return KEYS.map((key) => ({ key, n: near(key) })).sort((a, b) => a.n - b.n)[0].key;
}

/** Where a place is on the sheet we send. */
export const spot = (at: number) => ({
  left: GAP + (at % ACROSS) * (PLACE + GAP),
  top: GAP + Math.floor(at / ACROSS) * (PLACE + GAP),
  width: PLACE,
  height: PLACE,
});

/** The heads on one picture. A head that has been cut out goes on grey, dark hair and light. */
export async function heads(files: readonly string[]): Promise<{ image: Buffer; key: Key }> {
  const all = await Promise.all(
    files.map(async (file) =>
      sharp(await readFile(file))
        .resize(PLACE, PLACE, { fit: 'contain', background: '#0000' })
        .flatten({ background: '#8b9094' })
        .png()
        .toBuffer(),
    ),
  );
  const pixels: Rgb[] = [];
  for (const one of all) {
    const small = await sharp(one).resize(48, 48).removeAlpha().raw().toBuffer();
    for (let i = 0; i < small.length; i += 3) pixels.push([small[i], small[i + 1], small[i + 2]]);
  }
  const side = ACROSS * PLACE + (ACROSS + 1) * GAP;
  const image = await sharp({
    create: { width: side, height: side, channels: 3, background: '#2a2f33' },
  })
    .composite(all.map((input, i) => ({ input, left: spot(i).left, top: spot(i).top })))
    .jpeg({ quality: 92 })
    .toBuffer();
  return { image, key: keyFor(pixels) };
}

const ROWS = ['Top', 'Middle', 'Bottom'];
const SIDES = ['left', 'middle', 'right'];

/** What the database knows, for whoever is hard to make out. Never their name: it gets drawn. */
function note(p: Person): string {
  const words = [
    p.gender?.toLowerCase() === 'female' ? 'a woman' : null,
    p.gender?.toLowerCase() === 'male' ? 'a man' : null,
    p.hair && `${p.hair.toLowerCase()} hair`,
    p.eyes && `${p.eyes.toLowerCase()} eyes`,
  ].filter(Boolean);
  return words.join(', ') || 'as shown';
}

export function words(style: string, people: readonly Person[], key: Key): string {
  const places = people.map(
    (p, i) => `- ${ROWS[Math.floor(i / ACROSS)]} row, ${SIDES[i % ACROSS]}: ${note(p)}`,
  );
  const left = PLACES - people.length;
  return [
    style.trim(),
    `Who is where, in both pictures:\n\n${places.join('\n')}${
      left > 0
        ? `\n- The last ${left === 1 ? 'place is' : `${left} places are`} empty: leave it so.`
        : ''
    }`,
    `The picture to make: square, ${people.length} icons in the same places as in Image 1, all the same height, each in the middle of its place with a wide clear gap round it, and nothing touching anything else or the edge. Everything behind them is one flat ${key.name}, exactly ${key.hex}, with no shading, no shadows, no lines and no boxes, and there is no ${key.name} in the icons themselves. No writing anywhere.`,
  ].join('\n\n');
}

const SAMPLES = ['man', 'woman', 'white-hair', 'mask'];

/** Four of our own icons, on the colour the new ones are to be on. */
export async function samples(key: Key): Promise<Buffer> {
  const size = 512;
  return sharp({ create: { width: size * 2, height: size * 2, channels: 3, background: key.hex } })
    .composite(
      await Promise.all(
        SAMPLES.map(async (name, i) => ({
          input: await sharp(join(import.meta.dirname, 'samples', `${name}.webp`))
            .resize(size, size)
            .toBuffer(),
          left: (i % 2) * size,
          top: Math.floor(i / 2) * size,
        })),
      ),
    )
    .png()
    .toBuffer();
}

const safe = (text: string) =>
  text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] as string);

/** The same heads with a number and a name on each, to look over before paying for them. */
export async function proof(sheet: Buffer, people: readonly Person[], first: number) {
  const { width: side = 0 } = await sharp(sheet).metadata();
  const label = (p: Person, i: number) => {
    const { left: x, top } = spot(i);
    const y = top + PLACE - 56;
    return `<rect x="${x}" y="${y}" width="${PLACE}" height="56" fill="#0b1820" fill-opacity="0.82"/>
<text x="${x + 18}" y="${y + 38}" font-family="Helvetica" font-size="30" fill="#f5ebdc">${first + i}  ${safe(p.name)}</text>`;
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}">${people.map(label).join('')}</svg>`;
  return sharp(sheet)
    .composite([{ input: Buffer.from(svg) }])
    .jpeg({ quality: 88 })
    .toBuffer();
}
