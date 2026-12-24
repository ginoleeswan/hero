import { supabase } from '../supabase';
import type { RosterHero } from '../clash/draft';

export interface TeamSummary {
  id: string;
  name: string;
  publisher: string | null;
  logo_url: string | null;
  member_count: number;
}

export type TeamSearchResult = TeamSummary;

const TEAM_SUMMARY_COLS = 'id, name, publisher, logo_url, member_count';

const teamNorm = (s: string) => s.trim().toLowerCase();

/**
 * Re-rank a popularity-ordered team pool by name relevance: exact > prefix >
 * contains, popularity preserved within a tier (stable sort). Pure + tested.
 */
export function rankTeams(teams: TeamSearchResult[], query: string): TeamSearchResult[] {
  const q = teamNorm(query);
  if (!q) return teams;
  const tier = (name: string) => {
    const n = teamNorm(name);
    if (n === q) return 0;
    if (n.startsWith(q)) return 1;
    return 2;
  };
  return teams
    .map((t, i) => ({ t, i, r: tier(t.name) }))
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.t);
}

/**
 * Team search for the unified search surface. Fetches a popularity-ordered pool of
 * ILIKE matches (dropping ≤1-member junk like one-off "teams"), then re-ranks by
 * name relevance so exact/prefix matches lead. Empty query short-circuits; degrades
 * to [] so a DB hiccup never blanks the other result sections.
 */
export async function searchTeams(query: string, limit = 6): Promise<TeamSearchResult[]> {
  const q = query.trim();
  if (!q) return [];
  const { data, error } = await supabase
    .from('teams')
    .select(TEAM_SUMMARY_COLS)
    .ilike('name', `%${q}%`)
    .gte('member_count', 2)
    .order('popularity', { ascending: false, nullsFirst: false })
    .limit(40);
  if (error) {
    console.warn('[searchTeams] error:', error.message);
    return [];
  }
  return rankTeams((data ?? []) as TeamSearchResult[], q).slice(0, limit);
}

/** Most-popular featured teams for the empty-search showcase. */
export async function getTrendingTeams(limit = 2): Promise<TeamSearchResult[]> {
  const { data, error } = await supabase
    .from('teams')
    .select(TEAM_SUMMARY_COLS)
    .eq('is_featured', true)
    .order('popularity', { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) {
    console.warn('[getTrendingTeams] error:', error.message);
    return [];
  }
  return (data ?? []) as TeamSearchResult[];
}

/**
 * Resolve team names (e.g. a hero's `teams[]` affiliations) to their team rows,
 * so the affiliation chips on a character page can link to /team/[id]. Names with
 * no matching team simply aren't returned (those chips stay non-tappable text).
 */
export async function getTeamsByNames(names: string[]): Promise<TeamSummary[]> {
  if (names.length === 0) return [];
  const { data, error } = await supabase.from('teams').select(TEAM_SUMMARY_COLS).in('name', names);
  if (error) {
    console.warn('[getTeamsByNames] error:', error.message);
    return [];
  }
  return (data ?? []) as TeamSummary[];
}

/** A team with whoever anybody would know in it, best known first. */
export interface TeamFaces {
  id: string;
  name: string;
  members: number;
  people: { id: string; name: string }[];
}

/** As far down each of them as it is worth looking for somebody who has been painted. */
const DEEP = 24;

/** Who is in each of these teams, the best known team first. Empty rather than an error. */
export async function getTeamFaces(ids: string[]): Promise<TeamFaces[]> {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from('teams')
    .select('id, name, member_count, team_members(rank, heroes(id, name))')
    .in('id', ids)
    .lte('team_members.rank', DEEP)
    .order('popularity', { ascending: false, nullsFirst: false })
    .limit(ids.length);
  if (error) {
    console.warn('[getTeamFaces] error:', error.message);
    return [];
  }
  return (data ?? []).map((t) => ({
    id: t.id,
    name: t.name.trim(),
    members: t.member_count,
    people: [...t.team_members]
      .sort((a, b) => (a.rank ?? DEEP) - (b.rank ?? DEEP))
      .flatMap(({ heroes }) => (heroes ? [{ id: heroes.id, name: heroes.name }] : [])),
  }));
}

/** One team's summary for the /team/[id] page header. null when not found. */
export async function getTeamById(id: string): Promise<TeamSummary | null> {
  const { data, error } = await supabase
    .from('teams')
    .select(TEAM_SUMMARY_COLS)
    .eq('id', id)
    .single();
  // PGRST116 (no rows) is the only null; every other failure throws so the
  // screen can tell "no such team" from "could not reach the database".
  if (error && error.code !== 'PGRST116') {
    throw new Error(`[getTeamById] ${error.message}`);
  }
  return (data as TeamSummary | null) ?? null;
}

const DRAFT_COLS =
  'id, name, portrait_url, image_url, intelligence, strength, speed, durability, power, combat';

/**
 * Fetch up to five heroes by id for a drafted battle side, returned in the same
 * order as `ids` (Postgres `in()` does not preserve order). Missing ids are
 * dropped. Degrades to `[]` on error — the battle offers the builder instead.
 */
export async function getDraftRoster(ids: string[]): Promise<RosterHero[]> {
  const wanted = ids.slice(0, 5);
  if (wanted.length === 0) return [];
  const { data, error } = await supabase.from('heroes').select(DRAFT_COLS).in('id', wanted);
  if (error) {
    console.warn('[getDraftRoster] error:', error.message);
    return [];
  }
  const byId = new Map((data ?? []).map((h) => [(h as RosterHero).id, h as unknown as RosterHero]));
  return wanted.map((id) => byId.get(id)).filter((h): h is RosterHero => !!h);
}
