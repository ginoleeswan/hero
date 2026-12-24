import { supabase } from '../supabase';
import type { RelatedHeroCard } from './heroes';
import type { TitleExtras, TitleRecommendation } from '../tmdb/extras';

export type { TitleExtras, TitleRecommendation, TitleReview } from '../tmdb/extras';

export type MediaType = 'film' | 'tv' | 'game';
export type TitleSource = 'tmdb' | 'igdb';

export interface HeroTitleCastMember {
  name: string;
  character: string | null;
  profile_url: string | null;
}

/**
 * A title as a hero's film strip needs it: enough to draw a card and open the
 * title page, which loads the rest itself.
 *
 * The full row carries the whole cast, every streaming provider in every
 * region and a list of stills. For Spider-Man that was 281 KB to draw a row of
 * posters, by far the largest download on the character page; this is 10 KB.
 */
export interface HeroTitleCard {
  id: string; // '<source>:<external_id>', e.g. 'tmdb:603'
  source: TitleSource;
  mediaType: MediaType;
  externalId: string;
  title: string;
  year: number | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  voteAverage: number | null;
  /** How many people that is the average of. Games have none. */
  voteCount: number | null;
  runtime: number | null;
  overview: string | null;
  trailerKey: string | null;
}

/** The whole title, for the title page. */
export interface HeroTitle extends HeroTitleCard {
  watchProviders: Record<string, unknown> | null;
  cast: HeroTitleCastMember[] | null;
  stills: string[] | null;
  revenue: number | null;
  details: Record<string, unknown> | null;
}

export type WatchKind = 'flatrate' | 'rent' | 'buy';

export interface WatchProvider {
  name: string;
  logoUrl: string | null;
  kind: WatchKind;
}

export interface WatchInfo {
  /** TMDB/JustWatch region page where the user picks a provider. */
  link: string | null;
  providers: WatchProvider[];
}

export interface TitlesByMedia {
  film: HeroTitleCard[];
  tv: HeroTitleCard[];
  game: HeroTitleCard[];
}

export function buildTitleId(source: TitleSource, externalId: string): string {
  return `${source}:${externalId}`;
}

export function parseTitleId(id: string): { source: string; externalId: string } {
  const i = id.indexOf(':');
  return i === -1
    ? { source: id, externalId: '' }
    : { source: id.slice(0, i), externalId: id.slice(i + 1) };
}

/** Strongest title to feature: highest-rated with a backdrop, else highest-rated. */
export function pickFeaturedTitle(titles: HeroTitleCard[]): HeroTitleCard | null {
  if (titles.length === 0) return null;
  const withBackdrop = titles.filter((tt) => !!tt.backdropUrl);
  const pool = withBackdrop.length > 0 ? withBackdrop : titles;
  return pool.reduce(
    (best, tt) => ((tt.voteAverage ?? 0) > (best.voteAverage ?? 0) ? tt : best),
    pool[0],
  );
}

/** Split a flat title list into per-media-type buckets, preserving order. */
export function groupTitlesByMedia(titles: HeroTitleCard[]): TitlesByMedia {
  const out: TitlesByMedia = { film: [], tv: [], game: [] };
  for (const tt of titles) out[tt.mediaType].push(tt);
  return out;
}

const TMDB_LOGO_BASE = 'https://image.tmdb.org/t/p/w92';

/**
 * Watch providers from the raw TMDB blob: prefer US, dedupe by provider_name
 * (first hit wins, so flatrate beats rent beats buy), and surface the region
 * link. TMDB gives one link per region — not per provider.
 */
export function extractProviders(blob: Record<string, unknown> | null): WatchInfo {
  if (!blob) return { link: null, providers: [] };
  const regionData =
    (blob['US'] as Record<string, unknown> | undefined) ??
    Object.values(blob).find(
      (v): v is Record<string, unknown> => typeof v === 'object' && v !== null,
    );
  if (!regionData) return { link: null, providers: [] };
  const link = typeof regionData['link'] === 'string' ? regionData['link'] : null;
  const seen = new Map<string, WatchProvider>();
  for (const kind of ['flatrate', 'rent', 'buy'] as const) {
    const arr = regionData[kind];
    if (!Array.isArray(arr)) continue;
    for (const p of arr) {
      if (typeof p !== 'object' || p === null) continue;
      const row = p as Record<string, unknown>;
      const name = typeof row['provider_name'] === 'string' ? row['provider_name'] : null;
      if (!name || seen.has(name)) continue;
      const logoPath = typeof row['logo_path'] === 'string' ? row['logo_path'] : null;
      seen.set(name, { name, logoUrl: logoPath ? TMDB_LOGO_BASE + logoPath : null, kind });
    }
  }
  return { link, providers: Array.from(seen.values()) };
}

interface TitleCardRow {
  id: string;
  source: TitleSource;
  media_type: MediaType;
  external_id: string;
  title: string;
  year: number | null;
  poster_url: string | null;
  backdrop_url: string | null;
  vote_average: number | null;
  vote_count?: number | null;
  runtime: number | null;
  overview: string | null;
  trailer_key: string | null;
}

interface TitleRow extends TitleCardRow {
  watch_providers: Record<string, unknown> | null;
  cast_members: HeroTitleCastMember[] | null;
  stills: string[] | null;
  revenue: number | null;
  details: Record<string, unknown> | null;
}

const TITLE_CARD_SELECT =
  'id, source, media_type, external_id, title, year, poster_url, backdrop_url, vote_average, runtime, overview, trailer_key, vote_count:details->voteCount';

const TITLE_SELECT = `${TITLE_CARD_SELECT}, watch_providers, cast_members, stills, revenue, details`;

function titleRowToCard(r: TitleCardRow): HeroTitleCard {
  return {
    id: r.id,
    source: r.source,
    mediaType: r.media_type,
    externalId: r.external_id,
    title: r.title,
    year: r.year,
    posterUrl: r.poster_url,
    backdropUrl: r.backdrop_url,
    voteAverage: r.vote_average,
    voteCount: r.vote_count ?? null,
    runtime: r.runtime,
    overview: r.overview,
    trailerKey: r.trailer_key,
  };
}

function titleRowToHeroTitle(r: TitleRow): HeroTitle {
  return {
    ...titleRowToCard(r),
    watchProviders: r.watch_providers,
    cast: r.cast_members,
    stills: r.stills,
    revenue: r.revenue,
    details: r.details,
  };
}

interface JoinRow {
  rank: number | null;
  titles: TitleCardRow | null;
}

/** Titles a hero appears in, richest-first (rank = issue_count). */
export async function getHeroTitles(heroId: string): Promise<HeroTitleCard[]> {
  const { data, error } = await supabase
    .from('hero_media_appearances')
    .select(`rank, titles ( ${TITLE_CARD_SELECT} )`)
    .eq('hero_id', heroId)
    .order('rank', { ascending: false, nullsFirst: false });
  if (error || !data) return [];
  return (data as unknown as JoinRow[])
    .filter((r) => r.titles !== null)
    .map((r) => titleRowToCard(r.titles!));
}

/** A single title by composite id ('tmdb:603'). Null on error/not found. */
export async function getTitleById(id: string): Promise<HeroTitle | null> {
  const { data, error } = await supabase.from('titles').select(TITLE_SELECT).eq('id', id).single();
  if (error || !data) return null;
  return titleRowToHeroTitle(data as unknown as TitleRow);
}

/**
 * The extras bag stored in titles.details (genres, recommendations, reviews,
 * crew, certification, …). Works for both film and TV (TV also carries its
 * season/episode fields in the same object).
 */
export function titleExtras(t: HeroTitle): Partial<TitleExtras> {
  return (t.details ?? {}) as Partial<TitleExtras>;
}

/** Which of the given composite title ids actually exist in our catalogue. */
export async function getInCatalogTitleIds(ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const { data, error } = await supabase.from('titles').select('id').in('id', ids);
  if (error || !data) return new Set();
  return new Set((data as { id: string }[]).map((r) => r.id));
}

/**
 * TMDB recommendations for a title, narrowed to titles we actually hold (so
 * every card is tappable and on-brand). Empty until the title is re-enriched.
 */
export async function getRecommendedTitles(t: HeroTitle): Promise<TitleRecommendation[]> {
  const recs = titleExtras(t).recommendations ?? [];
  if (recs.length === 0) return [];
  const inCatalog = await getInCatalogTitleIds(recs.map((r) => r.id));
  return recs.filter((r) => inCatalog.has(r.id));
}

/**
 * Other in-catalogue titles in the same TMDB collection ("More in this
 * universe"), newest first, excluding the current title. Empty until siblings
 * are re-enriched with their collection tag.
 */
export async function getCollectionTitles(t: HeroTitle): Promise<TitleRecommendation[]> {
  const collectionId = titleExtras(t).collection?.id;
  if (!collectionId) return [];
  const { data, error } = await supabase
    .from('titles')
    .select('id, title, poster_url, year')
    .eq('details->collection->>id', collectionId)
    .neq('id', t.id)
    .order('year', { ascending: true, nullsFirst: false })
    .limit(20);
  if (error || !data) return [];
  return (
    data as { id: string; title: string; poster_url: string | null; year: number | null }[]
  ).map((r) => ({ id: r.id, title: r.title, posterUrl: r.poster_url, year: r.year }));
}

interface TitleWithRow {
  id: string;
  title: string;
  year: number | null;
  poster_url: string | null;
  votes: number | null;
}

/** Everything somebody is in, whatever most people have seen first. */
export async function getTitlesWith(heroId: string): Promise<TitleRecommendation[]> {
  const { data, error } = await supabase
    .from('hero_media_appearances')
    .select('titles ( id, title, year, poster_url, votes:details->voteCount )')
    .eq('hero_id', heroId)
    .limit(300);
  if (error || !data) return [];
  const seen = (t: TitleWithRow) => (t.poster_url ? 1e9 : 0) + (Number(t.votes) || 0);
  return (data as unknown as { titles: TitleWithRow | null }[])
    .flatMap(({ titles: t }) => (t ? [t] : []))
    .sort((a, b) => seen(b) - seen(a) || (b.year ?? 0) - (a.year ?? 0))
    .map((t) => ({ id: t.id, title: t.title, posterUrl: t.poster_url, year: t.year }));
}

/** Somebody in a film, and enough about them to tell which of the cast plays them. */
export type TitleHero = RelatedHeroCard & {
  full_name: string | null;
  fame_score: number | null;
};

/** Heroes appearing in a title, ranked desc. */
export async function getTitleHeroes(id: string): Promise<TitleHero[]> {
  const { data, error } = await supabase
    .from('hero_media_appearances')
    .select(
      'heroes ( id, name, avatar_url, image_url, image_md_url, portrait_url, publisher, alignment, full_name, fame_score )',
    )
    .eq('title_id', id)
    .order('rank', { ascending: false, nullsFirst: false })
    .limit(30);
  if (error || !data) return [];
  return (data as unknown as { heroes: TitleHero | null }[])
    .filter((r) => r.heroes !== null)
    .map((r) => r.heroes!);
}

export interface TitleSearchResult {
  id: string;
  title: string;
  media_type: string;
  year: number | null;
  poster_url: string | null;
}

/** A pooled title row with the signals used to rank prominence. */
export interface TitlePoolRow extends TitleSearchResult {
  revenue: number | string | null;
  popularity: number | string | null;
  vote_average: number | string | null;
}

const titleNorm = (s: string) => s.trim().toLowerCase();
const num = (v: number | string | null | undefined) => {
  const n = typeof v === 'string' ? parseFloat(v) : (v ?? 0);
  return Number.isFinite(n) ? (n as number) : 0;
};

/**
 * Prominence on a single scale across films AND tv: blockbuster revenue dominates
 * (so the icons win — revenue in $millions), but titles with no revenue (tv,
 * obscure) still rank via TMDB popularity or rating. TMDB `popularity` alone is a
 * volatile "trending now" signal that floats unreleased/obscure films above
 * classics — never order by it directly.
 */
function titleProminence(r: TitlePoolRow): number {
  return num(r.revenue) / 1_000_000 + num(r.popularity) * 0.3 + num(r.vote_average);
}

// A name-match nudge that lets a better match win between similarly-prominent
// titles, while a far-more-prominent title can still override one tier (a
// blockbuster "The Batman" beats an obscure prefix "Batman Ninja").
function titleTierBonus(title: string, q: string): number {
  const n = titleNorm(title);
  if (n === q) return 300;
  if (n.startsWith(q)) return 100;
  return 0;
}

/**
 * Re-rank an ILIKE title pool by a blend of name relevance + prominence, so the
 * canonical/blockbuster title wins. Pure + tested.
 */
export function rankTitles(rows: TitlePoolRow[], query: string): TitlePoolRow[] {
  const q = titleNorm(query);
  return rows
    .map((r, i) => ({ r, i, score: titleProminence(r) + titleTierBonus(r.title, q) }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((x) => x.r);
}

/** Most-prominent films/shows (by revenue) for the empty-search showcase. */
export async function getTrendingTitles(limit = 2): Promise<TitleSearchResult[]> {
  const { data, error } = await supabase
    .from('titles')
    .select('id, title, media_type, year, poster_url')
    .not('poster_url', 'is', null)
    .order('revenue', { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) {
    console.warn('[getTrendingTitles] error:', error.message);
    return [];
  }
  return (data ?? []) as TitleSearchResult[];
}

/**
 * Title search for the unified search surface. Fetches a revenue-ordered ILIKE
 * pool (so the blockbusters are always in it), then re-ranks by relevance +
 * prominence and returns the lean rows. Empty query short-circuits; degrades to []
 * so a DB hiccup never blanks the other result sections.
 */
export async function searchTitles(query: string, limit = 6): Promise<TitleSearchResult[]> {
  const q = query.trim();
  if (!q) return [];
  const { data, error } = await supabase
    .from('titles')
    .select('id, title, media_type, year, poster_url, revenue, popularity, vote_average')
    .ilike('title', `%${q}%`)
    .order('revenue', { ascending: false, nullsFirst: false })
    .limit(60);
  if (error) {
    console.warn('[searchTitles] error:', error.message);
    return [];
  }
  return rankTitles((data ?? []) as TitlePoolRow[], q)
    .slice(0, limit)
    .map(({ id, title, media_type, year, poster_url }) => ({
      id,
      title,
      media_type,
      year,
      poster_url,
    }));
}
