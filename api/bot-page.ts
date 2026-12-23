// Search-crawler content pages. Search engines (matched by user-agent rewrites
// in vercel.json) land here instead of the static SPA shell and get fully
// rendered, internally-linked HTML for /character pages — the SPA renders
// nothing without JS, so this route is what makes the catalogue indexable.
// Social preview bots stay on /api/share-meta; humans never hit either.
import {
  buildCategoryBotPage,
  buildCharacterBotPage,
  buildFranchiseBotPage,
  buildHouseBotPage,
  buildNotFoundPage,
  buildTeamBotPage,
  buildTitleBotPage,
  buildEventEditionBotPage,
  buildEventHubBotPage,
  buildUniverseBotPage,
  buildVsBotPage,
  CATEGORY_SEO,
  type BotEventAnnouncement,
  type BotEventEdition,
  type BotHero,
  type BotHeroExtras,
  type BotHouse,
  type BotTeam,
  type BotTitle,
  type RelatedLite,
} from './_lib/botPage';
import { universeBrandBySlug, universeBrandForPublisher } from '../src/constants/universeBrands';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';

// Minimal req/res typing — avoids a dependency on @vercel/node just for types.
type Req = { query: Record<string, string | string[] | undefined> };
type Res = {
  setHeader: (k: string, v: string) => void;
  status: (code: number) => { send: (body: string) => void };
};

const HERO_COLUMNS =
  'id,name,full_name,aliases,alignment,publisher,franchise,description,summary,' +
  'first_appearance,occupation,place_of_birth,race,gender,height_metric,weight_metric,' +
  'base,creators,teams,powers,intelligence,strength,speed,durability,power,combat,' +
  'portrait_url,image_url,wikidata_qid,enwiki_title';

/**
 * Call a security-definer RPC and return its jsonb, or null.
 *
 * Fail-soft by design: every caller treats null as "no page", which becomes a
 * noindex 404. A crawler seeing a 404 for a page that briefly failed is
 * recoverable; a crawler indexing a half-rendered page is not.
 */
async function rpc<T>(fn: string, body: Record<string, unknown>): Promise<T | null> {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) return null;
    const json = (await r.json()) as T | null;
    return json ?? null;
  } catch {
    return null;
  }
}

async function fetchHero(id: string): Promise<BotHero | null> {
  const url = `${SUPABASE_URL}/rest/v1/heroes?id=eq.${encodeURIComponent(
    id,
  )}&select=${HERO_COLUMNS}`;
  const r = await fetch(url, { headers: { apikey: SUPABASE_KEY } });
  if (!r.ok) return null;
  const rows = (await r.json()) as BotHero[];
  return rows[0] ?? null;
}

// Same graph the app's related rows use (get_related_heroes RPC, popularity
// ranked). Fail-soft to [] — a relationships hiccup must not 404 the page.
async function fetchRelated(
  heroId: string,
  kind: 'enemy' | 'ally' | 'teammate',
): Promise<RelatedLite[]> {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_related_heroes`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({
        p_hero_id: heroId,
        p_kind: kind,
        p_limit: 12,
        // As the character page asks: without it Batman's first ally is Captain America.
        p_same_universe: true,
      }),
    });
    if (!r.ok) return [];
    const rows = (await r.json()) as { id?: string; name?: string }[];
    return rows.filter((h): h is RelatedLite => !!h.id && !!h.name);
  } catch {
    return [];
  }
}

/** Rows from a table, or none: a page without its trivia is still a page. */
async function rows<T>(path: string): Promise<T[]> {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      headers: { apikey: SUPABASE_KEY },
    });
    return r.ok ? ((await r.json()) as T[]) : [];
  } catch {
    return [];
  }
}

/** Family, films and trivia: the same rows the character page draws them from. */
async function fetchExtras(heroId: string): Promise<BotHeroExtras> {
  const of = `hero_id=eq.${encodeURIComponent(heroId)}`;
  const [family, houses, titles, facts] = await Promise.all([
    rows<BotHeroExtras['family'][number]>(
      `hero_relatives?${of}&select=name,role,related_hero_id&order=tier.desc,position.asc&limit=40`,
    ),
    rows<{ houses: BotHeroExtras['houses'][number] | null }>(
      `house_members?${of}&select=houses(slug,name)&limit=4`,
    ),
    rows<{ titles: BotHeroExtras['titles'][number] | null }>(
      `hero_media_appearances?${of}&select=titles(id,title,year)&order=rank.desc.nullslast&limit=24`,
    ),
    rows<BotHeroExtras['facts'][number]>(
      `hero_narrative_facts?${of}&select=kind,content,subject,position&limit=20`,
    ),
  ]);
  return {
    family,
    houses: houses.flatMap((r) => (r.houses ? [r.houses] : [])),
    titles: titles.flatMap((r) => (r.titles ? [r.titles] : [])),
    facts,
  };
}

/** The written verdict on a fight. One row a pair, smaller id first, as the app stores it. */
async function fetchVerdict(a: string, b: string): Promise<string | null> {
  const [x, y] = [a, b].sort((p, q) => (p < q ? -1 : 1)).map(encodeURIComponent);
  const found = await rows<{ verdict: string | null }>(
    `verdicts?hero_a_id=eq.${x}&hero_b_id=eq.${y}&select=verdict&limit=1`,
  );
  return found[0]?.verdict ?? null;
}

const TITLE_COLUMNS =
  'id,title,media_type,year,release_date,runtime,vote_average,overview,poster_url';

async function fetchTitle(id: string): Promise<BotTitle | null> {
  const url = `${SUPABASE_URL}/rest/v1/titles?id=eq.${encodeURIComponent(
    id,
  )}&select=${TITLE_COLUMNS}`;
  const r = await fetch(url, { headers: { apikey: SUPABASE_KEY } });
  if (!r.ok) return null;
  const rows = (await r.json()) as BotTitle[];
  return rows[0] ?? null;
}

/** Catalogue characters appearing in a title, richest-first (rank = issue count). */
async function fetchTitleCharacters(titleId: string): Promise<RelatedLite[]> {
  try {
    const url =
      `${SUPABASE_URL}/rest/v1/hero_media_appearances?title_id=eq.${encodeURIComponent(titleId)}` +
      `&select=rank,heroes(id,name)&order=rank.desc.nullslast&limit=24`;
    const r = await fetch(url, { headers: { apikey: SUPABASE_KEY } });
    if (!r.ok) return [];
    const rows = (await r.json()) as { heroes: { id?: string; name?: string } | null }[];
    return rows.map((row) => row.heroes).filter((h): h is RelatedLite => !!h && !!h.id && !!h.name);
  } catch {
    return [];
  }
}

async function fetchTeam(id: string): Promise<BotTeam | null> {
  const url = `${SUPABASE_URL}/rest/v1/teams?id=eq.${encodeURIComponent(
    id,
  )}&select=id,name,publisher,member_count`;
  const r = await fetch(url, { headers: { apikey: SUPABASE_KEY } });
  if (!r.ok) return null;
  const rows = (await r.json()) as BotTeam[];
  return rows[0] ?? null;
}

async function fetchTeamRoster(teamId: string): Promise<RelatedLite[]> {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_team_roster`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ p_team_id: teamId, p_limit: 24 }),
    });
    if (!r.ok) return [];
    const rows = (await r.json()) as { id?: string; name?: string }[];
    return rows.filter((h): h is RelatedLite => !!h.id && !!h.name);
  } catch {
    return [];
  }
}

/**
 * The votes people cast. Not `get_matchup_tally`: that one adds `matchup_vote_seeds`, a made-up
 * starting score, and this page tells search engines the number is people taking part.
 */
async function fetchTally(a: string, b: string): Promise<{ votesA: number; votesB: number }> {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_matchup_tally_v2`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ p_a: a, p_b: b, p_voter_key: '' }),
    });
    if (!r.ok) return { votesA: 0, votesB: 0 };
    const t = (await r.json()) as { votes_a?: number; votes_b?: number };
    return { votesA: t.votes_a ?? 0, votesB: t.votes_b ?? 0 };
  } catch {
    return { votesA: 0, votesB: 0 };
  }
}

// Number of characters listed on a hub page — enough dense internal linking to
// be crawl-valuable, bounded so a page never balloons.
const HUB_LIMIT = 100;

// PostgREST query per category slug. Mirrors the predicates in
// getAllHeroesBySlug (src/lib/db/heroes/categories.ts) — this RN-free bundle
// can't import that module, so keep the two in sync when categories change.
// Values are raw PostgREST filter expressions; URLSearchParams percent-encodes
// them (parens, quotes, `*` wildcards, spaces all decode correctly server-side).
type CatQuery = {
  select: string;
  params: [string, string][];
  order: string;
  /**
   * A hub defined by a hero_tags tag rather than a heroes column. Resolved to
   * ids BEFORE the heroes query — never embedded as `hero_tags!inner(tag)`.
   *
   * The embedded form is correct PostgREST and catastrophic here: the planner
   * drives it off `heroes` instead of `hero_tags_tag_idx`, and because these
   * tags are thin (anime 29, horror-icon 15) it never fills `limit=100` and so
   * walks the whole fame/issue index to the end. Against the anon key — which
   * is what this bundle uses — that hits the 3s statement_timeout and returns
   * HTTP 500, which fetchHubHeroes fail-softs to [], which renders a noindex
   * 404. All six tag hubs were serving Googlebot a 404. Same fix as the app's
   * category grid (src/lib/db/heroes/categories.ts → heroIdsForTags).
   */
  tag?: string;
};
const CATEGORY_QUERY: Record<string, CatQuery> = {
  popular: {
    select: 'id,name',
    params: [['category', 'eq.popular']],
    order: 'fame_score.desc.nullslast',
  },
  villain: {
    select: 'id,name',
    params: [
      ['alignment', 'eq.bad'],
      ['publisher', 'not.in.("Non-Fictional","In the Public Domain")'],
    ],
    order: 'fame_score.desc.nullslast',
  },
  xmen: {
    select: 'id,name',
    params: [['or', '(group_affiliation.ilike.*x-men*,group_affiliation.ilike.*xmen*)']],
    order: 'fame_score.desc.nullslast',
  },
  'anti-heroes': {
    select: 'id,name',
    params: [['alignment', 'ilike.*neutral*']],
    order: 'fame_score.desc.nullslast',
  },
  marvel: {
    select: 'id,name',
    params: [['publisher', 'ilike.*marvel*']],
    order: 'fame_score.desc.nullslast',
  },
  dc: {
    select: 'id,name',
    params: [['publisher', 'ilike.*dc*']],
    order: 'fame_score.desc.nullslast',
  },
  image: {
    select: 'id,name',
    params: [['publisher', 'ilike.*image*']],
    order: 'fame_score.desc.nullslast',
  },
  'dark-horse': {
    select: 'id,name',
    params: [['publisher', 'ilike.*dark horse*']],
    order: 'fame_score.desc.nullslast',
  },
  strongest: {
    select: 'id,name',
    params: [['strength', 'not.is.null']],
    order: 'strength.desc.nullslast',
  },
  'most-intelligent': {
    select: 'id,name',
    params: [['intelligence', 'not.is.null']],
    order: 'intelligence.desc.nullslast',
  },
  'most-iconic': {
    select: 'id,name',
    params: [['publisher', 'not.in.("Non-Fictional","In the Public Domain","Company-Licensed")']],
    order: 'fame_score.desc.nullslast',
  },
  'franchise-icons': {
    select: 'id,name',
    params: [['franchise', 'not.is.null']],
    order: 'issue_count.desc.nullslast',
  },
  anime: {
    select: 'id,name',
    params: [],
    tag: 'anime',
    order: 'issue_count.desc.nullslast',
  },
  'video-games': {
    select: 'id,name',
    params: [],
    tag: 'video-game',
    order: 'issue_count.desc.nullslast',
  },
  horror: {
    select: 'id,name',
    params: [],
    tag: 'horror-icon',
    order: 'issue_count.desc.nullslast',
  },
  magic: {
    select: 'id,name',
    params: [],
    tag: 'magic-user',
    order: 'fame_score.desc.nullslast',
  },
  aliens: {
    select: 'id,name',
    params: [],
    tag: 'alien',
    order: 'fame_score.desc.nullslast',
  },
  mythology: {
    select: 'id,name',
    params: [],
    tag: 'mythological',
    order: 'fame_score.desc.nullslast',
  },
};

/** Every hero carrying a tag. The junction table is small and `tag` is indexed,
 *  so this is a cheap indexed lookup — the whole point of not letting the
 *  planner reach it through `heroes`. Ids are short numeric SuperheroAPI keys,
 *  so even the widest tag (~200) makes a compact `in.(…)` list. */
async function heroIdsForTag(tag: string): Promise<string[]> {
  const sp = new URLSearchParams();
  sp.set('select', 'hero_id');
  sp.set('tag', `eq.${tag}`);
  const r = await fetch(`${SUPABASE_URL}/rest/v1/hero_tags?${sp.toString()}`, {
    headers: { apikey: SUPABASE_KEY },
  });
  if (!r.ok) return [];
  const rows = (await r.json()) as { hero_id?: string }[];
  return rows.map((row) => row.hero_id).filter((id): id is string => !!id);
}

/** Fetch the top HUB_LIMIT heroes for a hub query, id+name only. Fail-soft to
 *  [] so a hub with no results (or a transient error) becomes a noindex 404
 *  rather than a served 500. */
async function fetchHubHeroes(spec: CatQuery): Promise<RelatedLite[]> {
  try {
    const sp = new URLSearchParams();
    sp.set('select', spec.select);
    for (const [k, v] of spec.params) sp.append(k, v);
    if (spec.tag) {
      const ids = await heroIdsForTag(spec.tag);
      if (!ids.length) return [];
      sp.append('id', `in.(${ids.join(',')})`);
    }
    sp.set('order', spec.order);
    sp.set('limit', String(HUB_LIMIT));
    const r = await fetch(`${SUPABASE_URL}/rest/v1/heroes?${sp.toString()}`, {
      headers: { apikey: SUPABASE_KEY },
    });
    if (!r.ok) return [];
    const rows = (await r.json()) as { id?: string; name?: string }[];
    return rows.filter((h): h is RelatedLite => !!h.id && !!h.name);
  } catch {
    return [];
  }
}

function str(v: string | string[] | undefined): string {
  return typeof v === 'string' ? v : '';
}

/** Render the requested page, or null when the subject doesn't exist. */
async function render(query: Req['query']): Promise<string | null> {
  const kind = str(query.kind);
  const id = str(query.id);
  if (kind === 'character' && id) {
    const hero = await fetchHero(id);
    if (!hero) return null;
    const [allies, enemies, teammates, extras] = await Promise.all([
      fetchRelated(hero.id, 'ally'),
      fetchRelated(hero.id, 'enemy'),
      fetchRelated(hero.id, 'teammate'),
      fetchExtras(hero.id),
    ]);
    return buildCharacterBotPage(hero, { allies, enemies, teammates }, extras);
  }
  if (kind === 'title' && id) {
    const title = await fetchTitle(id);
    if (!title) return null;
    return buildTitleBotPage(title, await fetchTitleCharacters(title.id));
  }
  if (kind === 'team' && id) {
    const team = await fetchTeam(id);
    if (!team) return null;
    return buildTeamBotPage(team, await fetchTeamRoster(team.id));
  }
  if (kind === 'vs') {
    const [a, b] = await Promise.all([fetchHero(str(query.a)), fetchHero(str(query.b))]);
    if (!a || !b || a.id === b.id) return null;
    const [tally, forA, forB, verdict] = await Promise.all([
      fetchTally(a.id, b.id),
      fetchRelated(a.id, 'enemy'),
      fetchRelated(b.id, 'enemy'),
      fetchVerdict(a.id, b.id),
    ]);
    return buildVsBotPage(a, b, tally, { forA, forB }, verdict);
  }
  if (kind === 'house') {
    const tree = await rpc<BotHouse>('get_house', { p_slug: str(query.slug).trim() });
    if (!tree?.house || !tree.members || tree.members.length < 2) return null;
    return buildHouseBotPage({ ...tree, edges: tree.edges ?? [] });
  }
  if (kind === 'category') {
    const slug = str(query.slug);
    const spec = CATEGORY_QUERY[slug];
    // Only render known slugs (CATEGORY_QUERY and CATEGORY_SEO share the set) —
    // an unknown slug becomes a noindex 404 instead of an empty hub.
    if (!spec || !CATEGORY_SEO[slug]) return null;
    const heroes = await fetchHubHeroes(spec);
    if (heroes.length === 0) return null;
    return buildCategoryBotPage(slug, heroes);
  }
  if (kind === 'universe') {
    // The param may arrive as a registry slug (app links: /universe/marvel) or a
    // raw publisher name (older/character-page links: /universe/Marvel Comics).
    // Resolve both to ONE canonical brand so the two forms collapse to a single
    // indexable URL (registered → stable slug; unregistered → the raw name).
    const param = str(query.slug).trim();
    if (!param) return null;
    const brand = universeBrandBySlug(param) ?? universeBrandForPublisher(param);
    const term = brand ? brand.query : param; // ILIKE term against `publisher`
    const name = brand ? brand.name : param; // display name / H1
    const slug = brand ? brand.slug : param; // canonical path segment
    const heroes = await fetchHubHeroes({
      select: 'id,name',
      params: [['publisher', `ilike.*${term}*`]],
      order: 'fame_score.desc.nullslast',
    });
    if (heroes.length === 0) return null;
    return buildUniverseBotPage(name, slug, heroes);
  }
  if (kind === 'franchise') {
    // Franchise is an exact `franchise` value (no registry); the param is the
    // URL-encoded raw name, matching how /franchise/[slug] resolves it.
    const name = str(query.slug).trim();
    if (!name) return null;
    const heroes = await fetchHubHeroes({
      select: 'id,name',
      params: [['franchise', `eq.${name}`]],
      order: 'fame_score.desc.nullslast',
    });
    if (heroes.length === 0) return null;
    return buildFranchiseBotPage(name, heroes);
  }
  if (kind === 'event') {
    // Both event shapes come from the same two security-definer RPCs the app
    // uses, so the crawlable page and the rendered page cannot disagree about
    // what an event contains. Reading the tables directly is not an option
    // anyway: watched_events has RLS enabled with no policies.
    const slug = str(query.slug).trim();
    if (!slug) return null;
    const edition = str(query.edition).trim();

    if (edition) {
      const d = await rpc<Record<string, unknown>>('get_event_edition', {
        p_slug: slug,
        p_edition: edition,
      });
      const e = d?.event as Record<string, unknown> | undefined;
      if (!e) return null;
      const list = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
      return buildEventEditionBotPage(
        slug,
        edition,
        String(e.headline ?? slug),
        (e.live_from as string) ?? null,
        (e.live_to as string) ?? null,
        list<BotEventAnnouncement>(d?.announcements),
        list<{ title_id: string; title: string }>(d?.trailers).map((t) => ({
          id: t.title_id,
          title: t.title,
        })) as BotTitle[],
        list<{ hero_id: string; name: string }>(d?.movers).map((m) => ({
          id: m.hero_id,
          name: m.name,
        })),
      );
    }

    const hub = await rpc<Record<string, unknown>>('get_event_hub', { p_slug: slug });
    if (!hub || typeof hub.headline !== 'string') return null;
    const editions = Array.isArray(hub.editions) ? (hub.editions as BotEventEdition[]) : [];
    // A hub with no editions is an empty page. Better a noindex 404 than a URL
    // that promises an archive and delivers a heading.
    if (editions.length === 0) return null;
    return buildEventHubBotPage(slug, hub.headline, editions);
  }
  return null;
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('content-type', 'text/html; charset=utf-8');
  try {
    const html = await render(req.query);
    if (html) {
      // A day at the edge + a week stale: crawl bursts never hammer Supabase,
      // and catalogue edits still surface within a day.
      res.setHeader('cache-control', 'public, s-maxage=86400, stale-while-revalidate=604800');
      res.status(200).send(html);
      return;
    }
  } catch {
    // fall through to the noindex 404 — never serve a crawler a 500
  }
  res.setHeader('cache-control', 'public, s-maxage=3600');
  res.status(404).send(buildNotFoundPage());
}
