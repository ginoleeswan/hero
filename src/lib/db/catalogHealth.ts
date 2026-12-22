import { supabase } from '../supabase';

// ── Aggregate coverage (one round trip via the catalog_health() RPC) ──────────

export interface PublisherCoverage {
  publisher: string;
  total: number;
  portrait: number;
  stats: number;
  summary: number;
}

export interface CatalogHealth {
  /** Renderable heroes (enriched_at set) — the denominator for coverage. */
  total: number;
  metrics: {
    portrait: number;
    image: number;
    stats: number;
    summary: number;
    firstIssue: number;
  };
  /** comicvine_status → count, across ALL rows (incl. un-enriched). */
  cvStatus: Record<string, number>;
  byPublisher: PublisherCoverage[];
}

export async function getCatalogHealth(): Promise<CatalogHealth> {
  const { data, error } = await supabase.rpc('catalog_health');
  if (error) throw error;
  const d = (data ?? {}) as Partial<CatalogHealth>;
  return {
    total: d.total ?? 0,
    metrics: {
      portrait: d.metrics?.portrait ?? 0,
      image: d.metrics?.image ?? 0,
      stats: d.metrics?.stats ?? 0,
      summary: d.metrics?.summary ?? 0,
      firstIssue: d.metrics?.firstIssue ?? 0,
    },
    cvStatus: d.cvStatus ?? {},
    byPublisher: d.byPublisher ?? [],
  };
}

/**
 * Ask the database to recompute the cached totals behind the dashboard.
 *
 * `catalog_health`, `enrichment_progress` and `get_source_coverage` read a cache
 * a cron refills every six hours, which keeps them instant. This tops it up when
 * something needs fresher numbers. The database throttles it, so it is safe to
 * call from a poll. Resolves true only if it recomputed, i.e. a refetch will see
 * something new. Never throws: the totals on screen are still valid without it.
 */
export async function refreshCatalogMetrics(
  scope: 'counts' | 'catalog' = 'counts',
  maxAgeSeconds = 15,
): Promise<boolean> {
  const { data, error } = await supabase.rpc('admin_refresh_metrics', {
    p_scope: scope,
    p_max_age_seconds: maxAgeSeconds,
  });
  if (error) {
    console.warn('[refreshCatalogMetrics] error:', error.message);
    return false;
  }
  return data === true;
}

// ── Gap worklists: renderable heroes missing a given field, popular first ─────

export type CoverageMetric = 'portrait' | 'summary' | 'firstIssue';

const METRIC_COLUMN: Record<CoverageMetric, string> = {
  portrait: 'portrait_url',
  summary: 'summary',
  firstIssue: 'first_issue_id',
};

export interface GapHero {
  id: string;
  name: string;
  publisher: string | null;
  image_url: string | null;
  issue_count: number | null;
}

export interface GapPage {
  heroes: GapHero[];
  total: number;
}

export const GAP_PAGE_SIZE = 12;

/** How catalog_health() labels heroes that have no publisher. */
export const NO_PUBLISHER = '(none)';

/** A publisher as shown to people. */
export const publisherLabel = (publisher: string): string =>
  publisher === NO_PUBLISHER ? 'No publisher' : publisher;

/** Heroes that are renderable (enriched_at set) but missing `metric`, ordered by
 *  popularity so the most-visible gaps surface first. Paginated; `total` is the
 *  full gap count for the metric (+ optional publisher facet). */
export async function getCoverageGaps(
  metric: CoverageMetric,
  opts: { publisher?: string | null; page?: number } = {},
): Promise<GapPage> {
  const col = METRIC_COLUMN[metric];
  const page = opts.page ?? 0;
  const from = page * GAP_PAGE_SIZE;

  let q = supabase
    .from('heroes')
    .select('id, name, publisher, image_url, issue_count', { count: 'exact' })
    .not('enriched_at', 'is', null)
    .is(col, null)
    .order('issue_count', { ascending: false, nullsFirst: false })
    .range(from, from + GAP_PAGE_SIZE - 1);

  if (opts.publisher === NO_PUBLISHER) q = q.is('publisher', null);
  else if (opts.publisher) q = q.eq('publisher', opts.publisher);

  const { data, error, count } = await q;
  if (error) throw error;
  return { heroes: (data ?? []) as GapHero[], total: count ?? 0 };
}

// ── Monitoring: enrichment runs + cron status ─────────────────────────────────

export interface EnrichmentRun {
  id: number;
  run_type: string;
  triggered_by: string;
  status: string;
  started_at: string | null;
  cancel_requested: boolean;
  processed: number;
  done: number;
  failed: number;
  retry: number;
  remaining: number | null;
  duration_ms: number | null;
  created_at: string;
}

export async function getRecentRuns(limit = 8): Promise<EnrichmentRun[]> {
  const { data, error } = await supabase
    .from('enrichment_runs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as EnrichmentRun[];
}

export interface RunHistoryPage {
  /** Most-recent `limit` runs, newest first. */
  runs: EnrichmentRun[];
  /** Lifetime run count (for "showing N of TOTAL" + load-more). */
  total: number;
}

/** Paginated run history with the lifetime count, for the run-history dashboard. */
export async function getRunHistory(limit = 30): Promise<RunHistoryPage> {
  const { data, error, count } = await supabase
    .from('enrichment_runs')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(0, Math.max(0, limit - 1));
  if (error) throw error;
  return { runs: (data ?? []) as EnrichmentRun[], total: count ?? 0 };
}

export interface RecentlyEnriched {
  heroId: string;
  name: string;
  imageUrl: string | null;
  runType: string;
  at: string;
}

/** The heroes most-recently touched by any drain, newest run first (audit log). */
export async function getRecentlyEnriched(limit = 24): Promise<RecentlyEnriched[]> {
  const { data, error } = await supabase
    .from('enrichment_run_heroes')
    .select(
      'run_id, heroes ( id, name, image_md_url, image_url, portrait_url ), enrichment_runs ( run_type, created_at )',
    )
    .order('run_id', { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  if (!data) return [];
  type Row = {
    heroes: {
      id: string;
      name: string;
      image_md_url: string | null;
      image_url: string | null;
      portrait_url: string | null;
    } | null;
    enrichment_runs: { run_type: string; created_at: string } | null;
  };
  return (data as unknown as Row[])
    .filter((r) => r.heroes !== null)
    .map((r) => ({
      heroId: r.heroes!.id,
      name: r.heroes!.name,
      imageUrl: r.heroes!.portrait_url ?? r.heroes!.image_md_url ?? r.heroes!.image_url,
      runType: r.enrichment_runs?.run_type ?? '',
      at: r.enrichment_runs?.created_at ?? '',
    }));
}

export interface CronJob {
  jobname: string;
  schedule: string;
  active: boolean;
  lim: number | null; // batch size parsed from the job command (null = no limit, e.g. snapshot)
  last_run: string | null;
  /** pg_cron's own verdict. For a job that only queues an HTTP POST this is
   *  always 'succeeded' and says nothing about the work — read http_status. */
  last_status: string | null;
  last_ms: number | null;
  avg_ms_7d: number | null;
  runs_24h: number | null;
  fails_24h: number | null;
  /** The edge function's actual response code, or null for SQL-only jobs (which
   *  have no HTTP call to have an outcome — absent, not missing). */
  http_status: number | null;
  http_at: string | null;
  http_fails_24h: number | null;
}

export async function getCronStatus(): Promise<CronJob[]> {
  const { data, error } = await supabase.rpc('admin_cron_status');
  if (error) throw error;
  return (data ?? []) as unknown as CronJob[];
}

/** Enable/disable any pg_cron job by name (keeps its schedule). */
export async function toggleCron(jobname: string, enabled: boolean): Promise<void> {
  const { error } = await supabase.rpc('admin_toggle_cron', {
    p_jobname: jobname,
    p_enabled: enabled,
  });
  if (error) throw error;
}

/** Reconfigure a cron's cadence (5-field schedule) and optional batch size. */
export async function rescheduleCron(
  jobname: string,
  schedule: string,
  limit: number | null,
): Promise<void> {
  const { error } = await supabase.rpc('admin_reschedule_cron', {
    p_jobname: jobname,
    p_schedule: schedule,
    p_limit: limit ?? undefined,
  });
  if (error) throw error;
}

/** ComicVine API units consumed in the last hour (rate-limit gauge, ~200/hr). */
export async function getComicvineUsageLastHour(): Promise<number> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('api_usage')
    .select('units')
    .eq('api', 'comicvine')
    .gte('created_at', since);
  if (error) throw error;
  return (data ?? []).reduce((sum, r) => sum + ((r as { units: number }).units ?? 0), 0);
}

// ── Actions (admin-guarded RPCs) ──────────────────────────────────────────────

export async function runDrain(limit = 25): Promise<void> {
  const { error } = await supabase.rpc('admin_run_drain', { p_limit: limit });
  if (error) throw error;
}

export async function retryFailed(): Promise<number> {
  const { data, error } = await supabase.rpc('admin_retry_failed');
  if (error) throw error;
  return (data as number | null) ?? 0;
}

export async function setDrainCron(enabled: boolean): Promise<string> {
  const { data, error } = await supabase.rpc('admin_set_drain_cron', { p_enabled: enabled });
  if (error) throw error;
  return (data as string | null) ?? '';
}

export async function stopRun(runId: number): Promise<boolean> {
  const { data, error } = await supabase.rpc('admin_stop_run', { p_run_id: runId });
  if (error) throw error;
  return !!data;
}

// ── Single-hero console: search any hero, re-fetch one on demand ──────────────

export interface AdminHeroResult {
  id: string;
  name: string;
  publisher: string | null;
  comicvine_status: string | null;
  enriched_at: string | null;
  portrait_url: string | null;
  image_url: string | null;
}

export async function searchHeroesAdmin(q: string): Promise<AdminHeroResult[]> {
  const term = q.trim();
  if (term.length < 2) return [];
  const { data, error } = await supabase
    .from('heroes')
    .select('id, name, publisher, comicvine_status, enriched_at, portrait_url, image_url')
    .ilike('name', `%${term}%`)
    .order('issue_count', { ascending: false, nullsFirst: false })
    .limit(12);
  if (error) throw error;
  return (data ?? []) as AdminHeroResult[];
}

export async function reenrichHero(id: string): Promise<void> {
  const { error } = await supabase.rpc('admin_reenrich_hero', { p_id: id });
  if (error) throw error;
}

export interface AmbiguousHero {
  id: string;
  name: string;
  publisher: string | null;
  imageUrl: string | null;
  candidates: { qid: string; score: number }[];
}

/** Heroes the Wikidata resolver flagged as ambiguous, marquee-first. */
export async function getAmbiguousHeroes(limit = 25): Promise<AmbiguousHero[]> {
  const { data, error } = await supabase
    .from('heroes')
    .select('id, name, publisher, image_md_url, image_url, wikidata_candidates')
    .eq('wikidata_status', 'ambiguous')
    .order('issue_count', { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  if (!data) return [];
  return (
    data as {
      id: string;
      name: string;
      publisher: string | null;
      image_md_url: string | null;
      image_url: string | null;
      wikidata_candidates: { qid: string; score: number }[] | null;
    }[]
  ).map((r) => ({
    id: r.id,
    name: r.name,
    publisher: r.publisher,
    imageUrl: r.image_md_url ?? r.image_url,
    candidates: r.wikidata_candidates ?? [],
  }));
}

/** Set a hero's Wikidata QID by hand (flips status to 'resolved'). */
export async function resolveHeroQid(heroId: string, qid: string): Promise<void> {
  const { error } = await supabase.rpc('resolve_hero_qid', { p_hero_id: heroId, p_qid: qid });
  if (error) throw error;
}

/** Mark a hero unresolved — used when none of the review candidates are right. */
export async function markHeroUnresolved(heroId: string): Promise<void> {
  const { error } = await supabase.rpc('mark_hero_unresolved', { p_hero_id: heroId });
  if (error) throw error;
}

/** Queue a Wikidata hero->QID resolve batch (mirrors runDrain for ComicVine). */
export async function runWikidataResolve(limit = 10): Promise<void> {
  const { error } = await supabase.rpc('admin_run_wikidata_resolve', { p_limit: limit });
  if (error) throw error;
}

/** Queue a Wikidata enrich batch (appearance edges + performers for resolved heroes). */
export async function runWikidataEnrich(limit = 10): Promise<void> {
  const { error } = await supabase.rpc('admin_run_wikidata_enrich', { p_limit: limit });
  if (error) throw error;
}

export interface EnrichmentProgress {
  heroesTotal: number;
  comicvineDone: number;
  // Terminal "no ComicVine character by this name" (mantle aliases / non-comic
  // figures). Not an error — excluded from the actionable backlog, never retried.
  comicvineUnmatched: number;
  resolved: number;
  ambiguous: number;
  unresolved: number;
  enriched: number; // resolved heroes whose appearances/people have been pulled
  filmTitles: number;
  tvTitles: number;
  gameTitles: number;
  mediaDone: number; // tmdb (film+tv) titles enriched
}

/** Hero names a given run touched (per-run audit). */
export async function getRunHeroes(runId: number): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase
    .from('enrichment_run_heroes')
    .select('heroes ( id, name )')
    .eq('run_id', runId)
    .limit(200);
  if (error) throw new Error(error.message);
  if (!data) return [];
  type Row = { heroes: { id: string; name: string } | null };
  return (data as unknown as Row[]).filter((r) => r.heroes !== null).map((r) => r.heroes!);
}

/** One snapshot of every enrichment pipeline's progress, for the Enrichment hub.
 *  All counts come back from a single `enrichment_progress()` RPC (two server-side
 *  scans) rather than 11 parallel `count: 'exact'` head queries. The old approach
 *  swallowed per-query errors — an intermittent statement-timeout on any one count
 *  returned null → 0, corrupting the funnel with false zeros. One round trip either
 *  fully succeeds or throws, so the numbers can no longer be partially wrong. */
export async function getEnrichmentProgress(): Promise<EnrichmentProgress> {
  const { data, error } = await supabase.rpc('enrichment_progress');
  if (error) throw error;
  const d = (data ?? {}) as Partial<EnrichmentProgress>;
  return {
    heroesTotal: d.heroesTotal ?? 0,
    comicvineDone: d.comicvineDone ?? 0,
    comicvineUnmatched: d.comicvineUnmatched ?? 0,
    resolved: d.resolved ?? 0,
    ambiguous: d.ambiguous ?? 0,
    unresolved: d.unresolved ?? 0,
    enriched: d.enriched ?? 0,
    filmTitles: d.filmTitles ?? 0,
    tvTitles: d.tvTitles ?? 0,
    gameTitles: d.gameTitles ?? 0,
    mediaDone: d.mediaDone ?? 0,
  };
}

export type ComicvineStatus = 'ok' | 'limited' | 'error';
export async function pingComicvine(): Promise<ComicvineStatus> {
  const { data, error } = await supabase.functions.invoke<{ status?: string }>('comicvine-ping');
  if (error) return 'error';
  const s = data?.status;
  return s === 'ok' || s === 'limited' ? s : 'error';
}

export async function snapshotNow(): Promise<void> {
  const { error } = await supabase.rpc('admin_snapshot_now');
  if (error) throw error;
}

// ── Gemini / GCP spend (BigQuery billing export via the gemini-spend edge fn) ──

export interface GeminiSpend {
  available: boolean;
  reason?: string;
  currency?: string;
  total28?: number;
  monthToDate?: number;
  days?: { day: string; cost: number }[];
  byService?: { service: string; cost: number }[];
}

export async function getGeminiSpend(): Promise<GeminiSpend> {
  const { data, error } = await supabase.functions.invoke<GeminiSpend>('gemini-spend');
  if (error) return { available: false, reason: error.message };
  return data ?? { available: false, reason: 'no response' };
}

// ── Charts: history + distributions ───────────────────────────────────────────

export interface HealthSnapshot {
  captured_at: string;
  total: number;
  portrait: number;
  image: number;
  stats: number;
  summary: number;
  first_issue: number;
}

export async function getHealthSnapshots(limit = 60): Promise<HealthSnapshot[]> {
  const { data, error } = await supabase
    .from('catalog_health_snapshots')
    .select('captured_at, total, portrait, image, stats, summary, first_issue')
    .order('captured_at', { ascending: true })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as HealthSnapshot[];
}

export interface Distributions {
  alignment: { good: number; bad: number; neutral: number; unknown: number };
  power_hist: { label: string; n: number }[];
}

export async function getCatalogDistributions(): Promise<Distributions> {
  const { data, error } = await supabase.rpc('catalog_distributions');
  if (error) throw error;
  const d = (data ?? {}) as Partial<Distributions>;
  return {
    alignment: d.alignment ?? { good: 0, bad: 0, neutral: 0, unknown: 0 },
    power_hist: d.power_hist ?? [],
  };
}

// ── Per-source coverage (for the Sources view) ─────────────────────────────────
export interface SourceCoverage {
  total: number;
  superhero_api: { linked: number };
  comicvine: { linked: number; done: number; pending: number; failed: number };
  wikidata: { resolved: number; ambiguous: number; unresolved: number; enriched: number };
  tmdb: { titles: number; enriched: number; films: number; tv: number };
}

/** How much of the catalogue each external source accounts for + its health. */
export async function fetchSourceCoverage(): Promise<SourceCoverage | null> {
  const { data, error } = await supabase.rpc('get_source_coverage');
  if (error) throw new Error(error.message);
  if (!data) return null;
  return data as unknown as SourceCoverage;
}

// ── Unbranded universe gaps ──────────────────────────────────────────────────
// A ComicVine-enriched hero can end up with no real franchise three ways: a NULL
// publisher (ComicVine returned none), the 'Company-Licensed' catch-all, or the
// 'Creator-Owned' bucket — all of which hide the character from universe browsing
// and the fame pool. We surface every enriched one so the gap is drainable
// (un-enriched heroes are excluded — their publisher fills when the ComicVine
// drain reaches them, so they aren't an editorial task). Assignment stays
// hand-curated; ComicVine gives the comic house, not the franchise.
export const UNBRANDED_BUCKETS = ['Company-Licensed', 'Creator-Owned'] as const;

export interface UnbrandedHero {
  id: string;
  name: string;
  comicvineId: string | null;
  teams: string[] | null;
  hint: string | null;
  image: string | null;
  /** The bucket it currently sits in (a UNBRANDED_BUCKETS value or null) — so an
   *  undo restores it to exactly where it came from, not a hardcoded catch-all. */
  currentPublisher: string | null;
}

const stripHtml = (s: string | null): string | null => {
  if (!s) return null;
  const t = s
    .replace(/<[^>]*>/g, ' ')
    .replace(/&[a-z]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return t ? t.slice(0, 90) : null;
};

/** Place one hero into a real universe (publisher); admin-gated. */
export async function setHeroUniverse(heroId: string, publisher: string): Promise<void> {
  const { error } = await supabase.rpc('admin_set_universe', {
    p_hero_id: heroId,
    p_publisher: publisher,
  });
  if (error) throw new Error(error.message);
}

const UNBRANDED_FILTER = `publisher.is.null,publisher.in.("${UNBRANDED_BUCKETS.join('","')}")`;

/** How many heroes need a universe. The alert and the Hygiene badge only need the
 *  number, and they are on every page of the command center.
 *
 *  Selects `issue_count` because that is the column `heroes_unbranded_worklist_idx`
 *  holds, so the count never opens the table: 2 ms, against 1.5–3.5 s for `id`. */
export async function countUnbrandedHeroes(): Promise<number> {
  const { count, error } = await supabase
    .from('heroes')
    .select('issue_count', { count: 'exact', head: true })
    .eq('comicvine_status', 'done')
    .or(UNBRANDED_FILTER)
    .limit(1);
  return error ? 0 : (count ?? 0);
}

/** ComicVine-enriched heroes with no real universe (NULL publisher or a catch-all
 *  bucket), most-recognizable first so notable gaps surface at the top.
 *  `description` is left out on purpose: it is a full HTML biography per row, 1.8 MB
 *  of a 1.9 MB response, and only its first 90 characters were ever shown. */
export async function listUnbrandedHeroes(limit = 300): Promise<UnbrandedHero[]> {
  const { data, error } = await supabase
    .from('heroes')
    .select(
      'id, name, publisher, comicvine_id, teams, image_md_url, image_url, portrait_url, summary',
    )
    .eq('comicvine_status', 'done')
    .or(UNBRANDED_FILTER)
    .order('issue_count', { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map((h) => ({
    id: h.id,
    name: h.name,
    comicvineId: h.comicvine_id,
    teams: h.teams,
    image: h.portrait_url ?? h.image_md_url ?? h.image_url ?? null,
    hint: stripHtml(h.summary),
    currentPublisher: h.publisher,
  }));
}
