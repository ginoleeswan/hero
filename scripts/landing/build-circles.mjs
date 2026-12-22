// Who is around each famous character, for the landing page's favourite scene: the lists in
// circles.txt, with everybody's name and picture looked up, and the line somebody wrote about
// each pair.
//
//   node --env-file=.env.local scripts/landing/build-circles.mjs
//
// Writes src/lib/landing/circles.json. The scene steps from one character to the next, and
// asking the database takes a second or more every time, so for all of these it is here
// already. Whoever is not in it is asked for. The links in the database cannot be used for
// this: they are everybody who was ever in an issue together, and put Thanos against
// Daredevil before the Kingpin.
//
// Run it again after changing circles.txt, or after new paintings or notes on a pair.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { format, resolveConfig } from 'prettier';

const LISTS = 'scripts/landing/circles.txt';
const OUT = 'src/lib/landing/circles.json';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;
if (!url || !key) throw new Error('Needs the two EXPO_PUBLIC_SUPABASE_ variables.');
const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const [figures, faces, cutouts] = ['game/figures', 'debate/faces', 'debate/cutouts'].map((f) =>
  json(`src/lib/${f}.json`),
);
const held = json('src/lib/landing/held.json');
const stands = (id) => !!(figures[id] && faces[id] && cutouts[id]);

async function get(path) {
  const res = await fetch(`${url}/rest/v1/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw new Error(`${path.slice(0, 60)}: ${res.status} ${await res.text()}`);
  return res.json();
}
/** In turn, this many at a time: the database gives up on anything that takes it long. */
async function inTurn(jobs, at = 4) {
  const out = [];
  for (let i = 0; i < jobs.length; i += at) {
    out.push(...(await Promise.all(jobs.slice(i, i + at).map(get))));
  }
  return out.flat();
}
const chunks = (list, n) =>
  Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
const quoted = (list) => encodeURIComponent(list.map((x) => `"${x}"`).join(','));

const text = readFileSync(LISTS, 'utf8')
  .split('\n')
  .filter((l) => l.trim() && !l.startsWith('#'));
const asked = text.flatMap((l) => l.replace(': ', ',').split(/[,|~]/)).map((e) => e.trim().split(/[=@]/)[0]); // prettier-ignore
const names = [...new Set(asked.filter(Boolean))];
const COLUMNS = 'id,name,full_name,publisher,fame_score,portrait_url';
const drawn = Object.keys(figures).filter(stands);
const [heroes, notes] = await Promise.all([
  inTurn([
    ...chunks(names, 40).map((n) => `heroes?select=${COLUMNS}&name=in.(${quoted(n)})`),
    ...chunks(drawn, 90).map((ids) => `heroes?select=${COLUMNS}&id=in.(${quoted(ids)})`),
  ]),
  inTurn([0, 1000].map((from) => `hero_relationship_blurbs?select=hero_a,hero_b,blurb&status=eq.written&order=hero_a,hero_b&limit=1000&offset=${from}`)), // prettier-ignore
]);
const people = new Map(
  heroes.filter((h) => h.portrait_url).map((h) => [h.id, { ...h, name: h.name.trim() }]),
);

// ── the lists ───────────────────────────────────────────────────────────────
const called = new Map();
for (const h of people.values()) called.set(h.name, [...(called.get(h.name) ?? []), h]);
const missing = new Set();
/** The one of that name anybody would mean: from the same world, or the best known. */
function find(asked, world) {
  const [name, publisher] = asked.trim().split('@');
  const rank = (h) =>
    (h.publisher === (publisher ?? world) ? 1000 : 0) + (h.fame_score ?? 0) + (stands(h.id) ? 40 : 0); // prettier-ignore
  const found = (called.get(name) ?? [])
    .filter((h) => !publisher || h.publisher === publisher)
    .sort((a, b) => rank(b) - rank(a))[0];
  if (!found) missing.add(asked.trim());
  return found;
}

const [WITH, AGAINST, LIKE] = [0, 1, 2];
const circles = {};
const unknown = [];
for (const line of text) {
  const [, name, rest] = line.match(/^(.*?): *(.*)$/);
  if (/~.*\|/.test(rest)) throw new Error(`${name}: others like them go last.`);
  const me = find(name);
  if (!me) continue;
  if (circles[me.id]) throw new Error(`${name} is in there twice.`);
  const [sides, like = ''] = rest.split('~');
  const [beside = '', against = ''] = sides.split('|');
  circles[me.id] = [beside, against, like].map((part) =>
    part.split(',').flatMap((entry) => {
      const [who, word] = entry.trim().split('=');
      const them = who && find(who, me.publisher);
      return them ? [word ? [them.id, word] : [them.id]] : [];
    }),
  );
}
for (const id of Object.keys(figures)) if (stands(id) && !circles[id]) unknown.push(people.get(id)?.name ?? id); // prettier-ignore

/** True both ways round. */
const BOTH = /^(Best friend|Friend|Old friend|Friend and rival|Unlikely friend|Teammate|Partner|Archenemy|Nemesis|Rival|Great love|First love|Old love|Old flame|Sweetheart|Cousin|Crewmate|Neighbour|Sinister Six|Defender|Fellow .*|The Seven|Outsider|X-Factor|Shadaloo|Birds of Prey|Suicide Squad|Justice Society)$/; // prettier-ignore
// Whoever is only in other people's lists has those people in theirs.
const named = new Set(Object.keys(circles));
for (const id of named) {
  circles[id].forEach((side, at) => {
    for (const [them, word] of side) {
      if (named.has(them)) continue;
      const theirs = (circles[them] ??= [[], [], []]);
      const most = at === LIKE ? 6 : 3;
      if (theirs[at].length < most) theirs[at].push(BOTH.test(word) ? [id, word] : [id]);
    }
  });
}

// ── the file ────────────────────────────────────────────────────────────────
const pair = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const written = new Map(notes.map((n) => [pair(n.hero_a, n.hero_b), n.blurb.trim()]));
const lines = {};
for (const [id, sides] of Object.entries(circles)) {
  for (const [them] of [...sides[WITH], ...sides[AGAINST]]) {
    const line = written.get(pair(id, them));
    if (line) lines[pair(id, them)] = line;
  }
}
const fame = (id) => people.get(id).fame_score ?? 0;
// The best known first, and in a list: an object with numbers for keys is in their order.
const who = [];
for (const id of Object.keys(circles).sort((a, b) => fame(b) - fame(a) || (a < b ? -1 : 1))) {
  const h = people.get(id);
  const real = h.full_name && h.full_name !== h.name && h.full_name.length > 2 ? h.full_name : '';
  const world = /Public Domain|Company-Licensed/.test(h.publisher) ? '' : (h.publisher ?? '');
  // Nothing for a painting there is our own copy of, or one that is not to be shown.
  const ours = held[id] || existsSync(`public/backup/painting/${id}.avif`);
  const art = ours ? '' : h.portrait_url.split('/image/upload/')[1];
  const entry = [id, h.name.replace(/\s+/g, ' '), world, real, art];
  while (entry.at(-1) === '') entry.pop();
  who.push(entry);
}
const style = await resolveConfig(OUT);
writeFileSync(
  OUT,
  await format(`${JSON.stringify({ who, circles, lines })}\n`, { ...style, parser: 'json' }),
);
console.log(`${named.size} lists, ${who.length} people, ${Object.keys(lines).length} notes`); // prettier-ignore
if (missing.size) console.log(`No painting: ${[...missing].join(', ')}`);
if (unknown.length) console.log(`No list: ${unknown.join(', ')}`);
