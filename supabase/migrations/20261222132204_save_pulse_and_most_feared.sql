-- Two sections every visitor sees were worked out again for every visitor.
--
-- get_most_feared read ~23,000 blocks to rank 12 villains, though the links it
-- counts are only rebuilt by nightly_maintenance. get_pulse_candidates is quick
-- when its rows are in memory and slow when they are not (0.5s on average, 4.7s at
-- worst), though trailers, surges and issues only change when an hourly job runs.
-- Both now read a saved answer, and work it out live if that answer is missing,
-- too old, or was asked for at a different size.

create table public.section_cache (
  key text primary key,
  payload jsonb not null,
  refreshed_at timestamptz not null default now()
);
-- No policies on purpose: only the SECURITY DEFINER functions below read it.
alter table public.section_cache enable row level security;
revoke all on public.section_cache from anon, authenticated;

-- ── Pulse ────────────────────────────────────────────────────────────────────
-- The body of get_pulse_candidates, minus live events.
create function public.compute_pulse_sections(p_per_kind integer)
returns table(kind text, event_id text, entity_id text, headline text, subtype text,
  image_url text, accent text, occurred_at timestamptz, media_key text, release_date date,
  provider text, publisher text, character_count integer, max_fame smallint,
  window_from date, window_to date, cause_kind text, cause_label text, cause_date date,
  cause_confidence text, edition_slug text)
language sql stable security definer set search_path to 'public'
as $fn$
  with trailer_rows as (
    select v.title_id, v.key, v.type, v.published_at,
           row_number() over (partition by v.title_id order by v.published_at desc) as vrank
    from public.title_videos v
    where v.published_at is not null and v.published_at > now() - interval '14 days'
      and v.type in ('Trailer','Teaser') and coalesce(v.official, true)
  ),
  trailer_top as (select * from trailer_rows where vrank = 1 order by published_at desc limit p_per_kind),
  trailer_cast as (
    select a.title_id, count(*)::integer as character_count, max(h.fame_score) as max_fame
    from public.hero_media_appearances a join public.heroes h on h.id = a.hero_id
    where a.title_id in (select title_id from trailer_top)
      and (h.portrait_url is not null or h.image_url is not null)
    group by a.title_id
  ),
  trailers as (
    select 'trailer'::text, 'video:' || tt.key, t.id, t.title, tt.type,
      coalesce(t.backdrop_url, t.poster_url), null::text, tt.published_at, tt.key,
      t.release_date, (t.watch_providers::jsonb #>> '{US,flatrate,0,provider_name}')::text,
      null::text, tc.character_count, tc.max_fame, null::date, null::date,
      null::text, null::text, null::date, null::text, null::text
    from trailer_top tt join public.titles t on t.id = tt.title_id
    join trailer_cast tc on tc.title_id = tt.title_id
  ),
  surging as (
    select h.id, h.name, h.publisher, h.fame_score, h.pageviews_spike,
           coalesce(h.portrait_url, h.image_url) as art,
           public.surge_started_at(h.views_daily) as started
    from public.heroes h
    where h.views_daily is not null and h.pageviews_spike >= 2.5
      and h.pageviews_week >= 1500 and h.publisher is not null
      and h.publisher not in ('In the Public Domain','Non-Fictional')
      and (h.portrait_url is not null or h.image_url is not null)
  ),
  dated as (select * from surging where started is not null),
  grouped as (
    select publisher, count(*)::integer as members, max(pageviews_spike) as top_spike,
           max(fame_score) as max_fame, min(started) as started
    from dated group by publisher
  ),
  face as (
    select distinct on (d.publisher) d.publisher, d.id, d.name, d.art, d.started
    from dated d
    order by d.publisher, public.pulse_face_weight(d.fame_score, d.pageviews_spike) desc
  ),
  surges as (
    select 'surge'::text, 'surge:' || g.publisher, f.id, f.name,
      round(g.top_spike, 1)::text, f.art, null::text, g.started::timestamptz, null::text,
      null::date, null::text, g.publisher, g.members, g.max_fame, g.started, null::date,
      -- Attributed on the FACE, because the face is who the card names.
      att.cause_kind, att.cause_label, att.cause_date, att.confidence, null::text
    from grouped g
    join face f on f.publisher = g.publisher
    left join lateral public.attribute_surge(f.id, f.started) att on true
    order by g.top_spike desc limit p_per_kind
  ),
  issue_top as (
    select i.id, i.volume_name, i.issue_number, i.cover_url, i.store_date, i.publisher, i.max_fame
    from public.comic_issues i
    where i.store_date is not null and i.store_date > current_date - 14
      and i.store_date <= current_date and i.cover_url is not null
      and coalesce(i.max_fame, 0) >= 25
    order by i.store_date desc, i.max_fame desc nulls last limit p_per_kind
  ),
  issue_cast as (
    select a.issue_id, count(*)::integer as character_count
    from public.comic_issue_appearances a join public.heroes h on h.id = a.hero_id
    where a.issue_id in (select id from issue_top)
      and (h.portrait_url is not null or h.image_url is not null)
    group by a.issue_id
  ),
  issues as (
    select 'issue'::text, 'issue:' || it.id, it.id, it.volume_name, it.issue_number,
      it.cover_url, null::text, it.store_date::timestamptz, null::text,
      null::date, null::text, it.publisher, coalesce(ic.character_count, 0), it.max_fame,
      null::date, null::date, null::text, null::text, null::date, null::text, null::text
    from issue_top it left join issue_cast ic on ic.issue_id = it.id
  )
  select * from trailers
  union all select * from surges
  union all select * from issues;
$fn$;

create or replace function public.get_pulse_candidates(p_per_kind integer default 20)
returns table(kind text, event_id text, entity_id text, headline text, subtype text,
  image_url text, accent text, occurred_at timestamptz, media_key text, release_date date,
  provider text, publisher text, character_count integer, max_fame smallint,
  window_from date, window_to date, cause_kind text, cause_label text, cause_date date,
  cause_confidence text, edition_slug text)
language plpgsql stable security definer set search_path to 'public'
as $fn$
#variable_conflict use_column
declare
  v_saved jsonb;
begin
  -- Never saved: an event rejected in the command center must go at once, and this
  -- reads a table of about twenty rows.
  return query
    select 'live_event'::text as kind, 'event:' || le.slug as event_id, le.slug as entity_id,
      le.headline, le.shape as subtype, null::text as image_url, le.accent,
      coalesce(w.first_detected_at, le.live_from::timestamptz) as occurred_at,
      null::text as media_key, null::date as release_date, null::text as provider,
      null::text as publisher, 0 as character_count, null::smallint as max_fame,
      le.live_from as window_from, le.live_to as window_to,
      null::text as cause_kind, null::text as cause_label, null::date as cause_date,
      null::text as cause_confidence,
      ed.edition_slug
    from public.get_live_events() le
    join public.watched_events w on w.slug = le.slug
    left join public.event_editions ed
      on ed.slug = le.slug and ed.live_from = le.live_from
  ;

  if p_per_kind = 20 then
    select c.payload into v_saved from section_cache c
    where c.key = 'pulse' and c.refreshed_at > now() - interval '2 hours';
  end if;

  if v_saved is not null then
    return query select * from jsonb_to_recordset(v_saved) as x(kind text, event_id text, entity_id text, headline text, subtype text,
  image_url text, accent text, occurred_at timestamptz, media_key text, release_date date,
  provider text, publisher text, character_count integer, max_fame smallint,
  window_from date, window_to date, cause_kind text, cause_label text, cause_date date,
  cause_confidence text, edition_slug text);
  else
    return query select * from compute_pulse_sections(p_per_kind);
  end if;
end;
$fn$;

-- ── Most feared ──────────────────────────────────────────────────────────────
-- Saves who and how many. Names and pictures are read fresh for the few shown, so
-- an edited portrait or a merged hero is right immediately.
create function public.compute_most_feared(p_limit integer)
returns table(id text, feared_by integer)
language sql stable security definer set search_path to 'public'
as $fn$
  select m.id, count(distinct r.hero_id)::integer
  from public.hero_relationships r
  join public.heroes m on m.id = r.related_id
  where r.kind = 'enemy' and m.alignment in ('bad', 'neutral')
  group by m.id
  order by count(distinct r.hero_id) desc, m.fame_score desc nulls last
  limit p_limit;
$fn$;

create or replace function public.get_most_feared(p_limit integer default 12)
returns table(id text, name text, image_url text, image_md_url text, portrait_url text,
  publisher text, alignment text, feared_by integer)
language plpgsql stable security definer set search_path to 'public'
as $fn$
#variable_conflict use_column
declare
  v_saved jsonb;
begin
  if p_limit <= 40 then
    select c.payload into v_saved from section_cache c
    where c.key = 'most_feared' and c.refreshed_at > now() - interval '50 hours';
  end if;
  if v_saved is null then
    select jsonb_agg(to_jsonb(f)) into v_saved from compute_most_feared(p_limit) f;
  end if;

  return query
  select m.id, m.name, m.image_url, m.image_md_url, m.portrait_url, m.publisher, m.alignment,
         f.feared_by
  from jsonb_to_recordset(coalesce(v_saved, '[]'::jsonb)) as f(id text, feared_by integer)
  join public.heroes m on m.id = f.id
  where m.alignment in ('bad', 'neutral')
  order by f.feared_by desc, m.fame_score desc nulls last
  limit p_limit;
end;
$fn$;

-- ── Refresh ──────────────────────────────────────────────────────────────────
create function public.refresh_section_cache(p_key text)
returns void
language plpgsql security definer set search_path to 'public'
as $fn$
declare
  v_payload jsonb;
begin
  if p_key = 'pulse' then
    select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) into v_payload
    from compute_pulse_sections(20) r;
  elsif p_key = 'most_feared' then
    -- More than any caller asks for, so a merged or re-aligned hero leaves no gap.
    select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) into v_payload
    from compute_most_feared(60) r;
  else
    raise exception 'unknown section %', p_key;
  end if;

  insert into section_cache (key, payload, refreshed_at) values (p_key, v_payload, now())
  on conflict (key) do update
    set payload = excluded.payload, refreshed_at = excluded.refreshed_at;
end;
$fn$;

-- The slow versions and the refresh are for the scheduler, not for visitors.
revoke all on function public.compute_pulse_sections(integer) from public, anon, authenticated;
revoke all on function public.compute_most_feared(integer) from public, anon, authenticated;
revoke all on function public.refresh_section_cache(text) from public, anon, authenticated;
grant execute on function public.get_pulse_candidates(integer) to anon, authenticated, service_role;
grant execute on function public.get_most_feared(integer) to anon, authenticated, service_role;

select public.refresh_section_cache('pulse');
select public.refresh_section_cache('most_feared');

-- Pulse: twice an hour, between the hourly jobs that feed it. Most feared: once,
-- after nightly-maintenance (03:40) has rebuilt the links.
select cron.schedule('refresh-pulse', '12,45 * * * *', $$select public.refresh_section_cache('pulse')$$);
select cron.schedule('refresh-most-feared', '20 4 * * *', $$select public.refresh_section_cache('most_feared')$$);

-- ── More in this universe ────────────────────────────────────────────────────
-- Finding a film's siblings opened the full details of all 4,113 titles. Built
-- beforehand with CREATE INDEX CONCURRENTLY, so this line does nothing on the live
-- database and builds the index on a fresh one.
create index if not exists titles_collection_idx
  on public.titles ((details -> 'collection' ->> 'id'))
  where (details -> 'collection' ->> 'id') is not null;
