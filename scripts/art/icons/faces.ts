// The head to draw somebody from. In order: a picture put there by hand, their head as it is
// already cut out of their painting, the face in that painting, and the one in their ordinary
// picture.
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import type { Person } from './who.ts';

const run = promisify(execFile);

export type Head = { file: string } | { why: string };

/** A face narrower than this has nothing in it to go by. */
const SMALLEST = 34;
const BIGGEST = 20_000_000;

/** Apple's own face finder. It is built once, the first time. */
async function finder(work: string): Promise<string> {
  const bin = join(work, 'find-faces');
  if (!existsSync(bin)) await run('swiftc', ['-O', 'scripts/game/find-faces.swift', '-o', bin]);
  return bin;
}

type Face = [x: number, y: number, w: number, h: number];

/** The biggest face in each picture, or null. */
async function find(work: string, files: string[]): Promise<Map<string, Face | null>> {
  const spare = join(work, 'cutouts');
  await mkdir(spare, { recursive: true });
  const { stdout } = await run(await finder(work), [spare, ...files], { maxBuffer: 1 << 26 });
  await rm(spare, { recursive: true, force: true });
  return new Map(
    stdout
      .trim()
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line) as { id: string; faces: Face[] })
      .map(({ id, faces }) => [id, faces.sort((a, b) => b[2] * b[3] - a[2] * a[3])[0] ?? null]),
  );
}

async function fetched(url: string): Promise<Buffer> {
  const res = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0', accept: 'image/avif,image/webp,*/*' },
    signal: AbortSignal.timeout(20_000),
  });
  // What it says it is does not matter: ComicVine calls some of its pictures plain bytes.
  if (!res.ok) throw new Error(`${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > BIGGEST) throw new Error('too big');
  return bytes;
}

/** Their whole head, for where their face is: more above it than below, for the hair. */
async function crop(from: string, face: Face, to: string): Promise<Head> {
  const image = sharp(await readFile(from));
  const { width: W = 0, height: H = 0 } = await image.metadata();
  const [x, y, w, h] = [face[0] * W, face[1] * H, face[2] * W, face[3] * H];
  if (w < SMALLEST) return { why: 'their face is too small in their picture' };
  const side = Math.max(w * 2.3, h * 2.2);
  const left = Math.max(0, Math.round(x + w / 2 - side / 2));
  const top = Math.max(0, Math.round(y - h * 0.8));
  const width = Math.min(W - left, Math.round(side));
  const height = Math.min(H - top, Math.round(side));
  await image.extract({ left, top, width, height }).png().toFile(to);
  return { file: to };
}

/** Whether there is anything to draw them from, with or without fetching any paintings. */
export const canBe = (p: Person, paintings: boolean): boolean =>
  !!p.picture ||
  (paintings && !!p.painting) ||
  (p.painted && ['kin', 'painting'].some((d) => existsSync(`public/backup/${d}/${p.id}.avif`)));

/** The size the site shows it at on a card, so that there is most likely one of that already. */
const onCard = (url: string) => url.replace('/image/upload/', '/image/upload/f_auto,q_auto,w_600/');

/** A head for each of them, or why there is none. What was found before is not looked for again. */
export async function headsOf(
  work: string,
  people: readonly Person[],
  paintings = false,
): Promise<Map<string, Head>> {
  const [dir, pictures, given] = ['heads', 'pictures', 'given'].map((d) => join(work, d));
  await Promise.all([dir, pictures, given].map((d) => mkdir(d, { recursive: true })));
  const byHand = new Map(
    (await readdir(given)).map((f) => [f.replace(/\.[a-z]+$/i, ''), join(given, f)]),
  );
  const out = new Map<string, Head>();
  const look: { p: Person; file: string }[] = [];
  await Promise.all(
    people.map(async (p) => {
      const mine = byHand.get(p.id);
      if (mine) return void out.set(p.id, { file: mine });
      const cut = `public/backup/kin/${p.id}.avif`;
      if (p.painted && existsSync(cut)) return void out.set(p.id, { file: cut });
      const done = join(dir, `${p.id}.png`);
      if (existsSync(done)) return void out.set(p.id, { file: done });
      const painting = `public/backup/painting/${p.id}.avif`;
      const file = join(pictures, `${p.id}.png`);
      const from = paintings && p.painting ? onCard(p.painting) : p.picture;
      try {
        if (p.painted && existsSync(painting)) await sharp(painting).png().toFile(file);
        else if (!from) return void out.set(p.id, { why: 'they have no picture' });
        else
          await sharp(await fetched(from))
            .png()
            .toFile(file);
        look.push({ p, file });
      } catch (error) {
        const why = error instanceof Error ? error.message : String(error);
        out.set(p.id, { why: `their picture would not load (${why})` });
      }
    }),
  );
  if (look.length === 0) return out;
  const faces = await find(work, look.map((l) => l.file)); // prettier-ignore
  for (const { p, file } of look) {
    const face = faces.get(p.id);
    out.set(
      p.id,
      face
        ? await crop(file, face, join(dir, `${p.id}.png`))
        : { why: 'no face can be made out in their picture' },
    );
    await rm(file, { force: true });
  }
  return out;
}

/** Nobody is looked for twice, so what came of it is written down. */
export async function remember(file: string, value: unknown): Promise<void> {
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`);
}
