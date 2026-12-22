/**
 * Upload the games' cut-outs to Cloudinary.
 *
 *   node scripts/game/upload-stickers.mjs <dir> [--overwrite]
 *
 * <dir> holds any of `hero/<heroId>.webp` (a character die-cut from its own
 * portrait, from `cut-stickers.mjs`), `clue/<name>.webp` (every other sticker, from
 * `cut-sheets.mjs`), `vs/<kind>-<piece>.webp` (from `cut-vs.mjs`), `icon/<name>.webp`
 * (a sticker with no white border, for use as a small label, from `cut-sheets.mjs`
 * too) and `figure/<heroId>.webp` (a character with no border). They land in the
 * folders below, where the app builds its URLs from.
 *
 * Phones and the CDN keep a picture for a month, so better ones of everything want a
 * new folder: that is what `sharp` is. The ones before it are still there, for
 * versions of the app that ask for them.
 *
 * Without --overwrite an image that is already hosted is left alone, so a run
 * that stopped half way can simply be run again.
 *
 * It asks for room in Cloudinary's allowance first, and sends nothing if there is
 * not enough: see scripts/cloudinary/allowance.ts.
 *
 * Needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in
 * the environment: `node --env-file=.env.local scripts/game/upload-stickers.mjs …`
 */
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { askForRoom } from '../cloudinary/allowance.ts';

const cloud = process.env.CLOUDINARY_CLOUD_NAME;
const key = process.env.CLOUDINARY_API_KEY;
const secret = process.env.CLOUDINARY_API_SECRET;
const [dir, flag] = process.argv.slice(2);
if (!dir || !cloud || !key || !secret) {
  console.error('Usage: node --env-file=.env.local scripts/game/upload-stickers.mjs <dir>');
  process.exit(1);
}
const FOLDER = {
  hero: 'game-stickers/sharp/hero',
  clue: 'game-stickers/sharp/clue',
  vs: 'game-stickers/versus',
  icon: 'game-icons/sharp',
  figure: 'game-figures/hero',
};
const overwrite = String(flag === '--overwrite');

async function upload(kind, file) {
  const publicId = `${FOLDER[kind]}/${file.replace(/\.webp$/, '')}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHash('sha256')
    .update(
      `invalidate=${overwrite}&overwrite=${overwrite}&public_id=${publicId}&timestamp=${timestamp}${secret}`,
    )
    .digest('hex');
  const form = new FormData();
  form.append('file', new Blob([await readFile(join(dir, kind, file))], { type: 'image/webp' }));
  form.append('api_key', key);
  form.append('timestamp', String(timestamp));
  form.append('public_id', publicId);
  // With --overwrite, also clear the copies the CDN is already serving.
  form.append('invalidate', overwrite);
  form.append('overwrite', overwrite);
  form.append('signature', signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
    method: 'POST',
    body: form,
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`${publicId}: ${body.error?.message ?? res.status}`);
  return body.existing ? 'kept' : 'new';
}

const queue = [];
for (const kind of Object.keys(FOLDER)) {
  for (const file of await readdir(join(dir, kind)).catch(() => [])) {
    if (file.endsWith('.webp')) queue.push([kind, file]);
  }
}
await askForRoom(queue.length);
const tally = { new: 0, kept: 0, failed: 0 };
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let job = queue.pop(); job; job = queue.pop()) {
      try {
        tally[await upload(...job)] += 1;
      } catch (err) {
        tally.failed += 1;
        console.error(err.message);
      }
    }
  }),
);
console.log(tally);
process.exit(tally.failed ? 1 : 0);
