/**
 * Upload the Guess the Hero stickers to Cloudinary.
 *
 *   node scripts/game/upload-stickers.mjs <dir> [--overwrite]
 *
 * <dir> holds `hero/<heroId>.webp` (a character die-cut from its own portrait)
 * and `clue/<name>.webp` (the generic clue stickers). They land at
 * `game-stickers/hero/<heroId>` and `game-stickers/clue/<name>`, which is where
 * `src/lib/game/packets.ts` builds its URLs from.
 *
 * Without --overwrite an image that is already hosted is left alone, so a run
 * that stopped half way can simply be run again.
 *
 * Needs CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in
 * the environment: `node --env-file=.env.local scripts/game/upload-stickers.mjs …`
 */
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const cloud = process.env.CLOUDINARY_CLOUD_NAME;
const key = process.env.CLOUDINARY_API_KEY;
const secret = process.env.CLOUDINARY_API_SECRET;
const [dir, flag] = process.argv.slice(2);
if (!dir || !cloud || !key || !secret) {
  console.error('Usage: node --env-file=.env.local scripts/game/upload-stickers.mjs <dir>');
  process.exit(1);
}
const overwrite = String(flag === '--overwrite');

async function upload(kind, file) {
  const publicId = `game-stickers/${kind}/${file.replace(/\.webp$/, '')}`;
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
for (const kind of ['hero', 'clue']) {
  for (const file of await readdir(join(dir, kind))) {
    if (file.endsWith('.webp')) queue.push([kind, file]);
  }
}
const tally = { new: 0, kept: 0, failed: 0 };
await Promise.all(
  Array.from({ length: 12 }, async () => {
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
