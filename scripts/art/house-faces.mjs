// Who is in the picture of each family, for the pages that show a lot of them at once: whoever
// in it has been painted, the best known first. Reads only what anybody can. Run it when there
// is a new house, or when somebody in one has been painted:
//   node --env-file=.env.local scripts/art/house-faces.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const [URL_, KEY] = [process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_KEY];
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const heads = read('src/lib/family/heads.json');
/** The same rule as `sits` in lib/family/portrait: all of them, down to the shoulders. */
const [faces, cutouts, figures, backs] = ['debate/faces', 'debate/cutouts', 'game/figures', 'debate/backs'].map((f) => read(`src/lib/${f}.json`)); // prettier-ignore
const stands = Object.keys(faces).filter(
  (id) =>
    id in figures && cutouts[id]?.[1] >= 6 && (backs[id] ?? 0) >= 0 && (backs[id] ?? 0) <= 2.1,
);
const CROPPED = ['cv-42413'];
/** Whoever's painting is not to be made anything of. */
const held = new Set(Object.keys(read('src/lib/landing/held.json')));
const MOST = 9;

const ask = async (path, body) => {
  const res = await fetch(`${URL_}/rest/v1/${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { apikey: KEY, authorization: `Bearer ${KEY}`, 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
};
const painted = new Set([...(Array.isArray(heads) ? heads : Object.keys(heads)), ...stands]);
const out = {};
for (const { slug } of await ask('houses?select=slug&order=slug')) {
  const { members } = await ask('rpc/get_house', { p_slug: slug });
  const who = members
    .filter((m) => painted.has(m.id) && !held.has(m.id) && !CROPPED.includes(m.id))
    .slice(0, MOST);
  if (who.length > 0) out[slug] = who.map((m) => m.id);
}
writeFileSync('src/lib/family/houseFaces.json', `${JSON.stringify(out, null, 2)}\n`);
console.log(
  Object.entries(out)
    .map(([slug, ids]) => `${slug} ${ids.length}`)
    .join(', '),
);
