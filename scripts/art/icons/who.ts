// Who needs an icon next: everybody in a family tree, and everybody well known there is a
// painting of, who has none. The ones most people will come across first.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import stamped from '../../../src/lib/landing/held.json' with { type: 'json' };

export interface Person {
  id: string;
  name: string;
  gender: string | null;
  hair: string | null;
  eyes: string | null;
  /** Whether there is a painting of them, and not only a page of a comic. */
  painted: boolean;
  /** Where that is. It is on Cloudinary, which there is only so much of. */
  painting: string | null;
  picture: string | null;
  fame: number;
}

export interface Tie {
  hero_id: string;
  related_hero_id: string | null;
}

/** ComicVine's own stand-ins for no picture. The same test as heroImages.ts. */
const BLANK = /\/images\/core\/|blank\.png|no-portrait/;
/** Paintings with somebody else's stamp on them: nothing new is made from those. */
const STAMPED = new Set(Object.keys(stamped));

/** Real people. Nobody draws those. */
const REAL = 'Non-Fictional';
/**
 * Whose characters' ordinary pictures are drawings. Anybody else's may well be a photograph of
 * an actor, and in the families those have been picked out by eye (leave-out.json). There are
 * too many of the rest for that, so they wait for their painting.
 */
const DRAWN = new Set([
  'Marvel', 'DC Comics', 'Image', 'Archie Comics', 'Shueisha', 'Warp Graphics', 'Malibu',
  'Rebellion', 'Harvey', 'Valiant/Acclaim', 'Creator-Owned', 'Abstract Studio',
  'Western Publishing', 'Top Cow Productions', 'Caliber Comics', 'Dupuis', 'Oni Press',
  'Le Lombard', 'Fiction House', 'Comico', 'Pines Publishing', 'Vortex Comics',
  'King Features Syndicate', 'Sergio Bonelli Editore', 'Heroic Publishing', 'Gatchaman',
  'Magazine Enterprises', 'Tower', 'Dark Horse Comics', 'Kodansha', 'Shogakukan', 'Looney Tunes',
]); // prettier-ignore

const said = (v: string | null) => (v && v !== '-' && v.toLowerCase() !== 'no hair' ? v : null);

export const COLUMNS =
  'id, name, publisher, gender, hair_color, eye_color, portrait_url, image_md_url, image_url, avatar_url, fame_score';

export interface Row {
  id: string;
  name: string;
  publisher: string | null;
  gender: string | null;
  hair_color: string | null;
  eye_color: string | null;
  portrait_url: string | null;
  image_md_url: string | null;
  image_url: string | null;
  avatar_url: string | null;
  fame_score: number | null;
}

export const personOf = (row: Row): Person => {
  const ordinary = [row.image_url, row.image_md_url].find((url) => url && !BLANK.test(url));
  return {
    id: row.id,
    name: row.name,
    gender: said(row.gender),
    hair: said(row.hair_color),
    eyes: said(row.eye_color),
    painted: !!row.portrait_url && !STAMPED.has(row.id),
    painting: STAMPED.has(row.id) ? null : row.portrait_url,
    picture: ordinary ?? null,
    fame: row.fame_score ?? 0,
  };
};

/** Somebody in nobody's family. Their picture is only gone by if it is sure to be a drawing. */
export const outsider = (row: Row): Person => ({
  ...personOf(row),
  ...(DRAWN.has(row.publisher ?? '') ? null : { picture: null }),
});

/**
 * Somebody is come across on their own page, in the web of whoever they know, and on the page
 * of everybody whose family they are in. So: how well known they are, how well known the best of
 * those are, and a little for how many there are.
 */
export function inOrder(ties: readonly Tie[], people: readonly Person[]): Person[] {
  const fame = new Map(people.map((p) => [p.id, p.fame]));
  const trees = new Map<string, Set<string>>();
  for (const { hero_id, related_hero_id } of ties) {
    for (const id of [hero_id, related_hero_id]) {
      if (id) trees.set(id, (trees.get(id) ?? new Set()).add(hero_id));
    }
  }
  const seen = (p: Person) => {
    const theirs = [...(trees.get(p.id) ?? [])];
    return p.fame + Math.max(p.fame, ...theirs.map((id) => fame.get(id) ?? 0)) + theirs.length;
  };
  return people
    .map((p) => ({ p, at: seen(p) }))
    .sort((a, b) => b.at - a.at || a.p.id.localeCompare(b.p.id))
    .map(({ p }) => p);
}

export function database(role: 'read' | 'write'): SupabaseClient {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key =
    role === 'read' ? process.env.EXPO_PUBLIC_SUPABASE_KEY : process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('The Supabase keys are missing from .env.local.');
  return createClient(url, key, { auth: { persistSession: false } });
}

const PAGE = 1000;

export async function rowsOf(db: SupabaseClient, ids: readonly string[]): Promise<Row[]> {
  const rows: Row[] = [];
  for (let i = 0; i < ids.length; i += 150) {
    const some = ids.slice(i, i + 150);
    const { data, error } = await db.from('heroes').select(COLUMNS).in('id', some).limit(150);
    if (error) throw new Error(`Could not read the characters: ${error.message}`);
    rows.push(...(data as Row[]));
  }
  return rows;
}

/** Less well known than this, and hardly anybody would ever see it. */
const KNOWN = 15;
/** The database is small, and gives up on anything that takes it more than a few seconds. */
const FEW = 200;

/** Everybody there is a painting of who has no icon, and who somebody might have heard of. */
async function painted(db: SupabaseClient): Promise<Row[]> {
  const rows: Row[] = [];
  for (let slow = 0; ;) {
    const { data, error } = await db
      .from('heroes')
      .select(COLUMNS)
      .not('portrait_url', 'is', null)
      .is('avatar_url', null)
      .gte('fame_score', KNOWN)
      .order('fame_score', { ascending: false, nullsFirst: false })
      .order('id')
      .range(rows.length, rows.length + FEW - 1);
    // It has read them by the second time, so that is quicker.
    if (error?.code === '57014' && slow++ < 3) continue;
    if (error) throw new Error(`Could not read the characters: ${error.message}`);
    rows.push(...(data as Row[]));
    if (data.length < FEW) return rows;
  }
}

/** Everybody who has no icon and could, first things first. */
export async function whoIsNext(db: SupabaseClient): Promise<Person[]> {
  const ties: Tie[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from('hero_relatives')
      .select('hero_id, related_hero_id')
      .order('id')
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`Could not read the families: ${error.message}`);
    ties.push(...(data as Tie[]));
    if (data.length < PAGE) break;
  }
  const ids = [...new Set(ties.flatMap((t) => [t.hero_id, t.related_hero_id]))];
  const rows = await rowsOf(
    db,
    ids.filter((id): id is string => !!id),
  );
  const family = new Set(rows.map((r) => r.id));
  const others = (await painted(db)).filter((r) => !family.has(r.id));
  const not = new Set([...rows, ...others].filter((r) => r.avatar_url || r.publisher === REAL).map((r) => r.id)); // prettier-ignore
  return inOrder(ties, [...rows.map(personOf), ...others.map(outsider)]).filter(
    (p) => !not.has(p.id),
  );
}
