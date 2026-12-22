-- The command center took 8+ seconds to open, and often failed outright.
--
-- Two mistakes meant the metric cache was almost never used:
--
--   1. catalog_health() and get_source_coverage() are SECURITY INVOKER, but
--      admin_metric_cache has RLS on and no policies. A signed-in admin saw
--      ZERO rows, so both functions recomputed live on every single call. The
--      cache has never served them since it was added (20260715114900).
--   2. enrichment_progress() could read the cache but rejected anything older
--      than 15 minutes. 20260816162607 then moved the refresh to every six
--      hours, so it was "stale" about 96% of the time.
--
-- Each visit therefore ran full scans of the ~250 MB heroes heap. On a small
-- instance those scans starve everything else: on 2026-12-22 the review queue,
-- a 2 ms query, took 8.4 s while they ran.
--
-- Two Hygiene panels could not load inside authenticated's 8 s limit:
-- find_duplicate_heroes() took 45 s (a misestimated nested loop) and
-- admin_data_quality() 13 s (twelve separate scans). Neither needs a scan: both
-- ask about a few hundred rows that an index can find, so they stay live.
--
-- Staleness is now handled by asking for a refresh, not by recomputing on read:
-- admin_refresh_metrics() lets an admin's browser top the cache up in the
-- background, throttled here so polling cannot turn into a scan per tick.

-- ── Data quality: find the few rows in question, don't scan for them ─────────
-- Each check starts from a small indexed set: 161 heroes at fame 80+, 367 at
-- fame 70+, 2,112 with a franchise, and a partial index for stale rows. Same
-- checks, labels and order as before; the sample gains an id tiebreak.
create or replace function public.admin_data_quality()
returns json
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
begin
  if not exists (select 1 from user_profiles where id = auth.uid() and is_admin) then
    return json_build_object('authorized', false);
  end if;

  return (
    with famous as materialized (
      select id, name, fame_score, publisher, portrait_url is null as no_portrait,
             (summary is null or length(summary) = 0) as no_summary
      from heroes where fame_score >= 80
    ),
    famous_names as materialized (
      select distinct name from heroes where fame_score >= 70
    ),
    hits as (
      select 'staleDone' as key, id, name, fame_score from heroes
       where comicvine_status = 'done' and comicvine_id is not null and issue_count is null
      union all
      select 'collisionSuspects', id, name, fame_score from heroes
       where franchise is not null and comicvine_status = 'done' and id not like 'cv-%'
         and (publisher ilike '%marvel%' or publisher ilike '%dc comics%' or publisher = 'DC')
      union all select 'famousNullPublisher',   id, name, fame_score from famous where publisher is null
      union all select 'famousNoSummary',       id, name, fame_score from famous where no_summary
      union all select 'famousMissingPortrait', id, name, fame_score from famous where no_portrait
      union all
      select 'famousDupNames', min(h.id), h.name, max(h.fame_score)
        from famous_names f join heroes h on h.name = f.name
       group by h.name, lower(coalesce(h.publisher, ''))
      having count(*) > 1 and max(h.fame_score) >= 70
    ),
    ranked as materialized (
      select *, row_number() over (partition by key order by fame_score desc nulls last, id) as rn
      from hits
    ),
    checks (ord, key, label) as (
      values (1, 'staleDone',             'Stale enrichment (done, but empty)'),
             (2, 'collisionSuspects',     'Cross-franchise collision suspects'),
             (3, 'famousNullPublisher',   'Famous, no publisher'),
             (4, 'famousNoSummary',       'Famous, no summary'),
             (5, 'famousMissingPortrait', 'Famous, no portrait'),
             (6, 'famousDupNames',        'Famous duplicate names (same publisher)')
    )
    select json_build_object(
      'authorized', true,
      'generatedAt', now(),
      'checks', json_agg(json_build_object(
        'key', c.key,
        'label', c.label,
        'count', (select count(*) from ranked r where r.key = c.key),
        'sample', (select coalesce(
                     json_agg(json_build_object('id', r.id, 'name', r.name, 'fame_score', r.fame_score)
                              order by r.rn), '[]'::json)
                   from ranked r where r.key = c.key and r.rn <= 8)
      ) order by c.ord)
    )
    from checks c
  );
end;
$function$;

-- ── Duplicates: start from the unlinked rows ────────────────────────────────
-- A name-group is a likely duplicate only when it contains a row with no
-- comicvine_id — the realistic case, a legacy/manual row beside its linked twin.
-- Same-name rows that all have distinct ids are different characters. There are
-- ~1,500 unlinked rows, so look up their names instead of grouping all 50,000.
create or replace function public.find_duplicate_heroes(p_limit integer default 60)
returns table(name text, hero_id text, publisher text, comicvine_id text, superhero_api_id text,
              issue_count integer, image_url text, comicvine_status text, wikidata_qid text)
language sql
stable
set search_path to 'public'
as $function$
  with unlinked as materialized (
    select distinct lower(trim(h.name)) as nm from heroes h where h.comicvine_id is null
  ),
  members as materialized (
    select u.nm, m.*, count(*) over (partition by u.nm) as n
    from unlinked u
    -- `offset 0` keeps this an index lookup per name; as a plain join the
    -- planner has already picked the 45-second plan once.
    cross join lateral (
      select h.id, h.name, h.publisher, h.comicvine_id, h.superhero_api_id, h.issue_count,
             coalesce(h.portrait_url, h.image_md_url, h.image_url) as image_url,
             h.comicvine_status, h.wikidata_qid
      from heroes h where lower(trim(h.name)) = u.nm
      offset 0
    ) m
  )
  select m.name, m.id, m.publisher, m.comicvine_id, m.superhero_api_id, m.issue_count,
         m.image_url, m.comicvine_status, m.wikidata_qid
  from members m
  where m.n > 1
  order by m.nm, m.issue_count desc nulls last, m.id
  limit greatest(p_limit, 0) * 6;
$function$;

-- ── Cached readers: able to see the cache, and tolerant of one missed cron ──
create or replace function public.catalog_health()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare cached record;
begin
  select payload, computed_at into cached
  from admin_metric_cache where key = 'catalog_health';
  if found and cached.computed_at > now() - interval '13 hours' then
    return cached.payload;
  end if;
  return public.compute_catalog_health();
end;
$function$;

create or replace function public.get_source_coverage()
returns json
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare cached record;
begin
  select payload, computed_at into cached
  from admin_metric_cache where key = 'source_coverage';
  if found and cached.computed_at > now() - interval '13 hours' then
    return cached.payload::json;
  end if;
  return public.compute_get_source_coverage();
end;
$function$;

create or replace function public.enrichment_progress()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare cached record;
begin
  select payload, computed_at into cached
  from admin_metric_cache where key = 'enrichment_progress';
  if found and cached.computed_at > now() - interval '13 hours' then
    return cached.payload;
  end if;
  return public.compute_enrichment_progress();
end;
$function$;

-- The first two were SECURITY INVOKER and open to signed-out visitors. Nothing
-- but the command center calls them, so now that they read the cache as owner,
-- only signed-in callers may. (enrichment_progress keeps its existing grants.)
revoke execute on function public.catalog_health() from public, anon;
revoke execute on function public.get_source_coverage() from public, anon;
grant execute on function public.catalog_health() to authenticated, service_role;
grant execute on function public.get_source_coverage() to authenticated, service_role;

-- ── Refresh ─────────────────────────────────────────────────────────────────
-- 'counts' is the pair the Overview and Pipelines read; 'catalog' adds source
-- coverage.
create or replace function public.refresh_admin_metrics(p_scope text default 'all')
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if p_scope not in ('all', 'catalog', 'community', 'counts') then
    raise exception 'refresh_admin_metrics: unknown scope %', p_scope;
  end if;

  if p_scope in ('all', 'catalog', 'counts') then
    insert into admin_metric_cache (key, payload, computed_at) values
      ('enrichment_progress', public.compute_enrichment_progress(), now()),
      ('catalog_health',      public.compute_catalog_health(),      now())
    on conflict (key) do update
      set payload = excluded.payload, computed_at = excluded.computed_at;
  end if;

  if p_scope in ('all', 'catalog') then
    insert into admin_metric_cache (key, payload, computed_at) values
      ('source_coverage', public.compute_get_source_coverage()::jsonb, now())
    on conflict (key) do update
      set payload = excluded.payload, computed_at = excluded.computed_at;
  end if;

  if p_scope in ('all', 'community') then
    insert into admin_metric_cache (key, payload, computed_at) values
      ('community_overview', public.compute_admin_community_overview()::jsonb, now())
    on conflict (key) do update
      set payload = excluded.payload, computed_at = excluded.computed_at;
  end if;
end;
$function$;

-- What the browser calls. Returns true only when it recomputed, so the client
-- knows whether to refetch. One refresh at a time: a second caller gets false
-- rather than a second scan.
create or replace function public.admin_refresh_metrics(
  p_scope text default 'counts',
  p_max_age_seconds integer default 900
)
returns boolean
language plpgsql
security definer
set search_path to 'public'
set statement_timeout to '30s'
as $function$
begin
  if not exists (select 1 from user_profiles where id = auth.uid() and is_admin) then
    raise exception 'not authorized';
  end if;
  if p_scope not in ('counts', 'catalog') then
    raise exception 'admin_refresh_metrics: unknown scope %', p_scope;
  end if;
  if not pg_try_advisory_xact_lock(hashtext('admin_refresh_metrics')) then
    return false;
  end if;
  -- Never more than one refresh per 15 seconds, whatever the caller asks for.
  if (select min(computed_at) from admin_metric_cache
      where key = any (case when p_scope = 'counts'
                            then array['catalog_health', 'enrichment_progress']
                            else array['catalog_health', 'enrichment_progress', 'source_coverage'] end))
     > now() - make_interval(secs => greatest(p_max_age_seconds, 15)) then
    return false;
  end if;
  perform public.refresh_admin_metrics(p_scope);
  return true;
end;
$function$;
revoke execute on function public.admin_refresh_metrics(text, integer) from public, anon;
grant execute on function public.admin_refresh_metrics(text, integer) to authenticated, service_role;

-- ── Events health: evaluate the live list once, not twice per event ─────────
create or replace function public.admin_events_health()
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $function$
  with live as materialized (select distinct slug from public.get_live_events()),
  editions as (select slug, count(*) as n from public.event_editions group by slug),
  videos as (
    select channel_id, count(*) as n, count(title_id) as matched
    from public.channel_videos group by channel_id
  )
  select jsonb_build_object(
    'events', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slug', w.slug,
        'headline', w.headline,
        'verdict', w.verdict,
        'approval', w.approval,
        'enabled', w.enabled,
        'spike_ratio', w.spike_ratio,
        'peak', w.peak,
        'edits_recent', w.edits_recent,
        'shape', w.shape,
        'live_from', w.live_from,
        'live_to', w.live_to,
        'ongoing', w.ongoing,
        'checked_at', w.checked_at,
        'first_detected_at', w.first_detected_at,
        'is_live', l.slug is not null,
        'editions', coalesce(e.n, 0)
      ) order by (l.slug is not null) desc, w.spike_ratio desc nulls last)
      from public.watched_events w
      left join live l on l.slug = w.slug
      left join editions e on e.slug = w.slug
    ), '[]'::jsonb),

    'channels', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id,
        'name', c.name,
        'slug', c.slug,
        'official', c.official,
        'enabled', c.enabled,
        'checked_at', c.checked_at,
        'last_video_at', c.last_video_at,
        'videos', coalesce(v.n, 0),
        'matched', coalesce(v.matched, 0)
      ) order by c.last_video_at desc nulls first)
      from public.media_channels c
      left join videos v on v.channel_id = c.id
    ), '[]'::jsonb),

    'editions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slug', e.slug,
        'edition_slug', e.edition_slug,
        'headline', e.headline,
        'live_from', e.live_from,
        'live_to', e.live_to,
        'spike_ratio', e.spike_ratio,
        'movers', jsonb_array_length(e.surges),
        'frozen_at', e.frozen_at
      ) order by e.live_from desc)
      from public.event_editions e
    ), '[]'::jsonb),

    'generated_at', now()
  );
$function$;

-- ── Social: newest snapshot per post and platform ───────────────────────────
-- Publish read the whole history (1,358 rows, and PostgREST returns only the
-- newest 1,000) to show 28 current figures. security_invoker keeps the table's
-- own row-level security in charge.
create or replace view public.social_post_results_latest
with (security_invoker = true) as
  select distinct on (post_id, platform) *
  from public.social_post_results
  order by post_id, platform, recorded_at desc;
revoke all on public.social_post_results_latest from anon;
grant select on public.social_post_results_latest to authenticated, service_role;

-- ── Indexes ─────────────────────────────────────────────────────────────────
-- Built CONCURRENTLY beforehand; no-ops here, correct on a rebuild. The two
-- partial ones hold 35 rows and 0 rows today, so they cost nothing to maintain.
create index if not exists heroes_name_normalised_idx
  on public.heroes (lower(trim(name)));
create index if not exists heroes_stale_done_idx
  on public.heroes (fame_score desc nulls last)
  where comicvine_status = 'done' and comicvine_id is not null and issue_count is null;
create index if not exists heroes_ambiguous_worklist_idx
  on public.heroes (issue_count desc nulls last)
  where wikidata_status = 'ambiguous';
