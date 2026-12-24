/**
 * Where the face is on each of the heads that kin-heads.mjs cut out, for standing several of them
 * together: with their eyes level and their faces the same size, whatever is on top of them.
 *
 *   swiftc -O scripts/game/find-faces.swift -o <bin>
 *   node scripts/art/kin-faces.mjs <bin> [id=nose,eyes,size ...]
 *
 * It writes src/lib/family/headFaces.json: how far across the end of their nose is, how far down
 * their eyes are and how big their face is, in thousandths of the picture, the same three as in
 * src/lib/debate/faces.json. No face is found under a helmet, so those are given by hand.
 */
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const [bin, ...given] = process.argv.slice(2);
if (!bin) {
  console.error('Usage: node scripts/art/kin-faces.mjs <find-faces> [id=nose,eyes,size ...]');
  process.exit(1);
}
/** The picture, and the plain ground round it that a face is easier to find on. */
const [SIZE, ROUND] = [640, 80];
const ALL = SIZE + ROUND * 2;
/** Where the eyes are in what it says is a face, and how much of it is what we call one. */
const [EYES, FACE] = [0.28, 0.92];

const heads = JSON.parse(await readFile('src/lib/family/heads.json', 'utf8'));
const out = Object.fromEntries(
  given.map((g) => [g.split('=')[0], g.split('=')[1].split(',').map(Number)]),
);
const dir = await mkdtemp(join(tmpdir(), 'kin-'));
try {
  const plain = (id) => join(dir, `${id}.png`);
  for (let i = 0; i < heads.length; i += 12)
    await Promise.all(
      heads
        .slice(i, i + 12)
        .map((id) =>
          sharp(`public/backup/kin/${id}.avif`)
            .flatten({ background: '#8a8a8a' })
            .resize(SIZE)
            .extend({ top: ROUND, bottom: ROUND, left: ROUND, right: ROUND, background: '#8a8a8a' })
            .png()
            .toFile(plain(id)),
        ),
    );
  const cuts = await mkdtemp(join(dir, 'cuts-'));
  const found = execFileSync(bin, [cuts, ...heads.map(plain)], { maxBuffer: 1 << 26 })
    .toString()
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  for (const { id, faces } of found) {
    if (out[id] || faces.length === 0) continue;
    const [, y, , h] = faces[0].map((v) => (v * ALL) / SIZE);
    const top = y - ROUND / SIZE;
    const { data, info } = await sharp(`public/backup/kin/${id}.avif`)
      .ensureAlpha()
      .extractChannel(3)
      .raw()
      .toBuffer({ resolveWithObject: true });
    const { width: w, channels } = info;
    let nose = 0;
    for (let row = Math.round((top + h * 0.3) * w); row < (top + h * 0.66) * w; row++)
      for (let x = w - 1; x > nose; x--)
        if (data[(row * w + x) * channels] > 128) {
          nose = x;
          break;
        }
    out[id] = [nose / w, top + h * EYES, h * FACE].map((v) => Math.round(v * 1000));
  }
} finally {
  await rm(dir, { recursive: true });
}
const missing = heads.filter((id) => !out[id]);
if (missing.length > 0) console.warn('No face for', missing.join(' '));
await writeFile(
  'src/lib/family/headFaces.json',
  `${JSON.stringify(Object.fromEntries(heads.filter((id) => out[id]).map((id) => [id, out[id]])))}\n`,
);
console.log(`${heads.length - missing.length} of ${heads.length} heads`);
