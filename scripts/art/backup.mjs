/**
 * Make the copies of the artwork that the site shows when Cloudinary cannot.
 *
 *   node scripts/art/backup.mjs <dir>
 *
 * <dir> holds the originals, on this computer, in the folders below: nothing is
 * downloaded. They come out small, in public/backup/, which goes live with the site.
 * Nobody sees one unless the real picture fails: src/lib/pictureBackup.ts.
 *
 * A character who is not in `painting` is still covered, by the ordinary picture every
 * one of them has: see api/picture.ts.
 */
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { join, parse } from 'node:path';
import sharp from 'sharp';

/** How wide each is kept: big enough to look right on a phone, and no bigger. */
const WIDTH = { figure: 440, sticker: 340, clue: 260, icon: 200, versus: 360, painting: 560 };
const OUT = 'public/backup';
const LIST = 'api/_lib/backupPaintings.ts';
const AT_ONCE = 6;

const [dir] = process.argv.slice(2);
if (!dir) {
  console.error('Usage: node scripts/art/backup.mjs <dir>');
  process.exit(1);
}

let total = 0;
for (const [kind, width] of Object.entries(WIDTH)) {
  const files = (await readdir(join(dir, kind))).filter((f) => !f.startsWith('.'));
  await mkdir(join(OUT, kind), { recursive: true });
  let bytes = 0;
  const next = files.values();
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (const file of next) {
        const to = join(OUT, kind, `${parse(file).name}.avif`);
        await sharp(join(dir, kind, file))
          .resize({ width, withoutEnlargement: true })
          .avif({ quality: 48, effort: 4 })
          .toFile(to);
        const { size } = await stat(to);
        bytes += size;
      }
    }),
  );
  total += bytes;
  console.log(`${kind}: ${files.length} pictures, ${(bytes / 1e6).toFixed(1)} MB`);
  if (kind === 'painting') {
    const ids = files.map((f) => parse(f).name).sort();
    await writeFile(
      LIST,
      `// Written by scripts/art/backup.mjs: every character with a painting in ${OUT}.\n` +
        `export const BACKUP_PAINTINGS: readonly string[] =\n  '${ids.join(' ')}'.split(\n    ' ',\n  );\n`,
    );
  }
}
console.log(`${(total / 1e6).toFixed(1)} MB in all`);
