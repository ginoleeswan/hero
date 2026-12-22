// /api/picture?id=69 — a character's picture from anywhere but Cloudinary, for when a
// painted portrait there fails to load (src/lib/pictureBackup.ts). Sends the browser to
// our own small copy of the painting if there is one, and to the character's ordinary
// picture if not. It only ever goes to an address in our own database.
import { hasRealArt, withComicVineScale } from '../src/constants/heroImages';
import { BACKUP_PAINTINGS } from './_lib/backupPaintings';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';
const COPIES = new Set(BACKUP_PAINTINGS);

// Minimal req/res typing — avoids a dependency on @vercel/node just for types.
type Req = { query: Record<string, string | string[] | undefined> };
type Res = {
  setHeader: (k: string, v: string) => void;
  redirect: (code: number, url: string) => void;
  status: (code: number) => { send: (body: string) => void };
};

async function ordinaryPicture(id: string): Promise<string | null> {
  const r = await fetch(
    `${SUPABASE_URL}/rest/v1/heroes?id=eq.${encodeURIComponent(id)}&select=image_url`,
    { headers: { apikey: SUPABASE_KEY } },
  );
  if (!r.ok) throw new Error(`heroes ${r.status}`);
  const [hero] = (await r.json()) as { image_url: string | null }[];
  const url = hero?.image_url;
  if (!url || !hasRealArt(url) || !URL.canParse(url)) return null;
  const { protocol, hostname } = new URL(url);
  if (protocol !== 'https:' || hostname === 'res.cloudinary.com') return null;
  return withComicVineScale(url, 'scale_medium');
}

export default async function handler(req: Req, res: Res) {
  const id = typeof req.query.id === 'string' ? req.query.id : '';
  // A 3D scene can only use a picture from another address if that address says so.
  res.setHeader('access-control-allow-origin', '*');
  if (!/^[\w-]{1,64}$/.test(id)) {
    res.status(400).send('Which character?');
    return;
  }
  try {
    const to = COPIES.has(id) ? `/backup/painting/${id}.avif` : await ordinaryPicture(id);
    // A day in the browser, a week at the edge: thousands may ask at once.
    res.setHeader('cache-control', 'public, max-age=86400, s-maxage=604800');
    if (to) res.redirect(302, to);
    else res.status(404).send('No picture');
  } catch {
    res.setHeader('cache-control', 'no-store');
    res.status(502).send('Could not look it up');
  }
}
