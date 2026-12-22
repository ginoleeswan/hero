/**
 * Lets a browser script open the app without using up Cloudinary: a picture is fetched
 * once, kept in a folder, and served from there every time after.
 *
 *   import { keepPictures } from '…/scripts/cloudinary/keep-pictures.mjs';
 *   const seen = await keepPictures(context, '/some/folder');
 *   …
 *   console.log(seen); // { kept: 118, fetched: 2 }
 *
 * `context` is a Playwright browser context. A picture that fails is passed on as it
 * is and not kept, so a missing one still shows up as missing.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function keepPictures(context, folder) {
  await mkdir(folder, { recursive: true });
  const seen = { kept: 0, fetched: 0 };
  await context.route('https://res.cloudinary.com/**', async (route) => {
    // The format depends on what the browser says it can read, so that is part of the name.
    const accepts = route.request().headers().accept ?? '';
    const name = createHash('sha256').update(`${route.request().url()} ${accepts}`).digest('hex');
    const file = join(folder, name);
    try {
      const type = await readFile(`${file}.type`, 'utf8');
      const body = await readFile(file);
      seen.kept += 1;
      const headers = { 'access-control-allow-origin': '*' };
      await route.fulfill({ body, contentType: type, headers });
      return;
    } catch {
      // Not kept yet.
    }
    const answer = await route.fetch();
    seen.fetched += 1;
    if (answer.ok()) {
      await writeFile(file, await answer.body());
      await writeFile(`${file}.type`, answer.headers()['content-type'] ?? 'image/webp');
    }
    await route.fulfill({ response: answer });
  });
  return seen;
}
