import { supabase } from '../../supabase';
import type { Hero, HeroRow, HeroSearchResult, PublisherFilter, AlignmentFilter } from './types';
import { HERO_ROW_SELECT } from './columns';

const norm = (s: string) => s.toLowerCase().replace(/[\s\-_.]/g, '');

/** Re-rank Supabase results by relevance: prefix > contains > full_name > alias */
export function rankResults(list: HeroSearchResult[], query: string): HeroSearchResult[] {
  if (!query.trim()) return list;
  const q = query.trim().toLowerCase();
  const qn = norm(q);
  return list
    .map((h) => {
      const nl = h.name.toLowerCase();
      const nn = norm(h.name);
      const fl = (h.full_name ?? '').toLowerCase();
      const an = (h.aliases ?? []).map(norm);
      let score: number;
      if (nl === q) score = 0;
      else if (nl.startsWith(q)) score = 1;
      else if (nn.startsWith(qn)) score = 2;
      else if (nl.includes(q)) score = 3;
      else if (nn.includes(qn)) score = 4;
      else if (fl.startsWith(q)) score = 5;
      else if (fl.includes(q)) score = 6;
      else if (an.some((a) => a.startsWith(qn))) score = 7;
      else score = 8;
      return { h, score };
    })
    .sort((a, b) => a.score - b.score)
    .map((s) => s.h);
}

export async function getHeroByComicvineId(cvId: string): Promise<Hero | null> {
  const { data, error } = await supabase
    .from('heroes')
    .select('*')
    .eq('comicvine_id', cvId)
    .single();
  if (error && error.code !== 'PGRST116') {
    console.warn('[getHeroByComicvineId] Supabase error:', error.message);
  }
  return data ?? null;
}

export async function getHeroById(id: string): Promise<HeroRow | null> {
  // HERO_ROW_SELECT, not '*': '*' dragged the whole biography HTML along —
  // 398 KB on Batman — to every screen that shows a hero, none of which render
  // it. See src/lib/db/heroes/columns.ts.
  const { data, error } = await supabase
    .from('heroes')
    .select(HERO_ROW_SELECT)
    .eq('id', id)
    .single();
  // PGRST116 = "no rows found". That is the ONLY error that means null — the id
  // genuinely is not in the catalog.
  //
  // Anything else (network down, 500, RLS) has to throw. Returning null for it
  // told React Query the fetch had SUCCEEDED with no hero, so `retry` never
  // fired, staleTime cached the nothing, and `planHeroLoad` reported
  // 'not-found' — the character page declared the hero missing instead of
  // offering its retry. Its 'error' branch was unreachable because of this.
  if (error && error.code !== 'PGRST116') {
    throw new Error(`[getHeroById] ${error.message}`);
  }
  return (data as unknown as HeroRow) ?? null;
}

/**
 * The biography HTML on its own — the one payload deliberately kept out of
 * `getHeroById`. Only /biography/[id] asks for this, so the 45 MB of ComicVine
 * prose in the catalogue never travels to a screen that wouldn't show it.
 */
export async function getHeroBiography(id: string): Promise<string | null> {
  const { data, error } = await supabase.from('heroes').select('description').eq('id', id).single();
  if (error && error.code !== 'PGRST116') {
    throw new Error(`[getHeroBiography] ${error.message}`);
  }
  return data?.description ?? null;
}

/**
 * What the chapters of a biography are called and how many words each has, without any of the
 * biography. For the character page, which shows them as doors into /biography/[id].
 */
export async function getBiographyChapters(
  id: string,
): Promise<{ title: string | null; words: number }[]> {
  const { data, error } = await supabase.rpc('biography_chapters', { p_hero_id: id }, { get: true }); // prettier-ignore
  if (error) throw new Error(`[getBiographyChapters] ${error.message}`);
  return (data ?? []) as unknown as { title: string | null; words: number }[];
}

/**
 * Resolve specific heroes by ID, preserving the requested order. Use this when
 * the heroes must come back regardless of popularity — e.g. curated rivals,
 * many of whom have a null `issue_count` and fall outside a ranked slice.
 */
export async function getHeroesByIds(ids: string[]): Promise<HeroSearchResult[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from('heroes')
    .select(
      'id, name, publisher, alignment, image_md_url, image_url, portrait_url, full_name, aliases',
    )
    .in('id', ids);

  if (error) {
    console.warn('[getHeroesByIds] error:', error.message);
    return [];
  }
  const rank = new Map(ids.map((id, i) => [id, i]));
  return ((data ?? []) as HeroSearchResult[]).sort(
    (a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0),
  );
}

/**
 * Pure publisher filter for already-fetched idle heroes (the server applies the
 * same predicate for live searches; this mirrors it client-side for the idle
 * grid so the scope bar can re-filter without a round-trip).
 */
export function filterHeroesByPublisher<T extends { publisher?: string | null }>(
  heroes: T[],
  filter: PublisherFilter,
): T[] {
  if (filter === 'All') return heroes;
  return heroes.filter((h) => {
    const pub = (h.publisher ?? '').toLowerCase();
    if (filter === 'Marvel') return pub.includes('marvel');
    if (filter === 'DC') return pub.includes('dc');
    return !pub.includes('marvel') && !pub.includes('dc');
  });
}

const ALIGNMENT_VALUE: Record<Exclude<AlignmentFilter, 'All'>, string> = {
  Heroes: 'good',
  Villains: 'bad',
  Anti: 'neutral',
};

/** Pure alignment filter (good/bad/neutral) for already-fetched heroes. */
export function filterHeroesByAlignment<T extends { alignment?: string | null }>(
  heroes: T[],
  filter: AlignmentFilter,
): T[] {
  if (filter === 'All') return heroes;
  const target = ALIGNMENT_VALUE[filter];
  return heroes.filter((h) => (h.alignment ?? '').toLowerCase() === target);
}

/**
 * Search / browse via the search_heroes RPC: empty query → top heroes for the
 * publisher (junk publishers excluded); a real query → alias-aware, typo-tolerant
 * ranked search. Single-page convenience wrapper (used by web + suggestions).
 */
export async function searchHeroes(
  query: string,
  publisher: PublisherFilter,
  limit = 100,
): Promise<HeroSearchResult[]> {
  const { data, error } = await supabase.rpc('search_heroes', {
    search_query: query.trim(),
    publisher_filter: publisher,
    alignment_filter: 'All',
    result_limit: limit,
    result_offset: 0,
  });
  if (error) throw new Error(error.message);
  return (data ?? []) as HeroSearchResult[];
}

/**
 * Paginated search/browse for the Search tab's infinite list. Alignment is
 * applied server-side so every page stays correctly filled.
 */
export async function searchHeroesPage(
  query: string,
  publisher: PublisherFilter,
  alignment: AlignmentFilter,
  page: number,
  pageSize: number,
): Promise<HeroSearchResult[]> {
  const { data, error } = await supabase.rpc('search_heroes', {
    search_query: query.trim(),
    publisher_filter: publisher,
    alignment_filter: alignment === 'All' ? 'All' : ALIGNMENT_VALUE[alignment],
    result_limit: pageSize,
    result_offset: page * pageSize,
  });
  if (error) throw new Error(error.message);
  return (data ?? []) as HeroSearchResult[];
}

export async function getSearchIdleHeroes(limit = 30): Promise<HeroSearchResult[]> {
  const { data, error } = await supabase
    .from('heroes')
    .select(
      'id, name, publisher, alignment, image_md_url, image_url, portrait_url, full_name, aliases',
    )
    // Only the SuperheroAPI category buckets are dropped (not real universes).
    // Trending is fame-ranked across EVERY universe — Mickey and Bugs are icons
    // too, which fits "Every universe. Every icon." (the earlier mascot blocklist
    // was a symptom of the old superhero-only framing).
    .not('publisher', 'in', '("Non-Fictional","In the Public Domain","Company-Licensed")')
    .order('fame_score', { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []) as HeroSearchResult[];
}

export async function getHeroCount(): Promise<number> {
  // `estimated`, not `exact`: an exact count seq-scans all ~34k rows (~seconds
  // under I/O pressure, enough to blow the PostgREST timeout — see the same
  // lesson in getPowerPercentile). The planner estimate is instant and plenty
  // for a catalogue-size stat. Keep `heroes` ANALYZEd (autovacuum does) so it
  // stays sharp.
  const { count, error } = await supabase
    .from('heroes')
    .select('id', { count: 'estimated', head: true })
    .limit(1); // HEAD still runs the row query; see getPowerPercentile
  if (error) throw new Error(error.message);
  return count ?? 0;
}
