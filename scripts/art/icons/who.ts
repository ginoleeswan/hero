// Who needs an icon next: everybody in a family tree who has none, the ones most people
// will come across first.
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

const said = (v: string | null) => (v && v !== '-' && v.toLowerCase() !== 'no hair' ? v : null);

export const COLUMNS =
  'id, name, gender, hair_color, eye_color, portrait_url, image_md_url, image_url, avatar_url, fame_score';

export interface Row {
  id: string;
  name: string;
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
    picture: ordinary ?? null,
    fame: row.fame_score ?? 0,
  };
};

/**
 * Somebody is come across on their own page, and on the page of everybody whose family
 * they are in. So: how well known they are, how well known the best of those are, and a
 * little for how many there are.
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
    return p.fame + Math.max(0, ...theirs.map((id) => fame.get(id) ?? 0)) + theirs.length;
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

/** Everybody in a family tree who has no icon, first things first. */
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
  const drawn = new Set(rows.filter((r) => r.avatar_url).map((r) => r.id));
  return inOrder(ties, rows.map(personOf)).filter((p) => !drawn.has(p.id));
}
