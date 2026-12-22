-- Who was a person?
--
-- "Visitors" counted browsers, and most of the browsers were not people. In the
-- 28 days to 22 Dec 2026, 264 were counted after bot filtering: 209 were one
-- crawler with an exactly square window, 21 were our own test tools, 6 were the
-- owner, and 24 were guests who opened one page and gave no sign either way.
--
-- 1. Tests, square windows and inhumanly fast browsing are marked like any
--    other bot (marked, never deleted: bot_reason says which rule did it).
-- 2. visitor_signals: the site writes one row per browser the first time
--    somebody taps, types or scrolls by hand. No content, only that it happened.
-- 3. visitor_labels(): one place that decides who each browser was, and why.
--    Every audience figure reads it, so they cannot disagree.

-- 1. Marking ------------------------------------------------------------------

create or replace function public.classify_user_agent(p_ua text)
returns text language sql immutable as $function$
  select case
    when p_ua is null or btrim(p_ua) = '' then 'no-user-agent'
    -- Our own: the smoke test, and Claude's built-in browser.
    when p_ua ~* '(mythiquesmoke|claude/[0-9])' then 'test-tool'
    when p_ua ~* '(headlesschrome|phantomjs|puppeteer|playwright|selenium|webdriver|electron/)'
      then 'headless-browser'
    when p_ua ~* '(python-requests|python-urllib|curl/|wget|go-http-client|node-fetch|axios|okhttp|java/|libwww|scrapy|httpx|aiohttp|guzzle|postman)'
      then 'http-client'
    when p_ua ~* '(bot|crawl|spider|slurp|scrape|feedfetcher|ahrefs|semrush|mj12|dotbot|bytespider|petalbot|gptbot|claudebot|perplexity|diffbot)'
      then 'declared-bot'
    else null
  end;
$function$;

create or replace function public.page_views_stamp_request()
returns trigger language plpgsql set search_path to 'public' as $function$
declare
  v_headers json;
  v_ua text;
  v_ip text;
begin
  begin
    v_headers := nullif(current_setting('request.headers', true), '')::json;
  exception when others then
    v_headers := null;
  end;

  if v_headers is not null then
    v_ua := v_headers ->> 'user-agent';
    v_ip := nullif(btrim(split_part(coalesce(
              v_headers ->> 'x-forwarded-for',
              v_headers ->> 'cf-connecting-ip',
              v_headers ->> 'x-real-ip',
              ''), ',', 1)), '');
  end if;

  new.ip := v_ip;
  new.user_agent := coalesce(v_ua, new.user_agent);

  new.bot_reason := public.classify_user_agent(new.user_agent);
  -- No person has a window that is exactly as wide as it is tall.
  if new.bot_reason is null and new.user_id is null and new.screen_w = new.screen_h then
    new.bot_reason := 'square-window';
  end if;
  new.is_bot := new.bot_reason is not null;

  return new;
end;
$function$;

-- 2. Signals ------------------------------------------------------------------

create table if not exists public.visitor_signals (
  session_id text primary key check (char_length(session_id) between 8 and 64),
  first_at   timestamptz not null default now()
);
comment on table public.visitor_signals is
  'Browsers in which somebody tapped, typed or scrolled by hand. Insert-only; read through visitor_labels().';
alter table public.visitor_signals enable row level security;
revoke all on public.visitor_signals from anon, authenticated;
grant insert (session_id) on public.visitor_signals to anon, authenticated;
drop policy if exists visitor_signals_insert on public.visitor_signals;
create policy visitor_signals_insert on public.visitor_signals
  for insert to anon, authenticated with check (true);

-- The admin's own browsers, kept here because the connection match below needs
-- IP addresses and those are cleared after 30 days.
create table if not exists public.visitor_own_sessions (
  session_id text primary key,
  why        text not null check (why in ('your-account', 'your-connection')),
  noted_at   timestamptz not null default now()
);
comment on table public.visitor_own_sessions is
  'Browsers that belong to an admin, so their visits are not counted as audience. Filled by classify_bot_traffic().';
alter table public.visitor_own_sessions enable row level security;
revoke all on public.visitor_own_sessions from anon, authenticated;

create index if not exists page_views_user_idx
  on public.page_views (user_id, created_at desc) where user_id is not null;

create or replace function public.note_own_sessions(p_since timestamptz)
returns void language sql security definer set search_path to 'public' as $function$
  with own as (
    select pv.session_id, pv.ip, date_trunc('day', pv.created_at) as day
    from public.page_views pv
    where pv.created_at >= p_since and pv.session_id is not null
      and pv.user_id in (select id from public.user_profiles where is_admin)
  ),
  net as (select distinct ip, day from own where ip is not null)
  insert into public.visitor_own_sessions (session_id, why)
  select session_id, min(why) from (
    select session_id, 'your-account' as why from own
    union all
    -- A guest on the admin's internet connection the same day. A member is
    -- somebody else, wherever they signed in.
    select pv.session_id, 'your-connection'
    from public.page_views pv
    join net on net.ip = pv.ip and net.day = date_trunc('day', pv.created_at)
    where pv.created_at >= p_since and pv.session_id is not null
    group by pv.session_id
    having bool_and(pv.user_id is null)
  ) s
  group by session_id
  on conflict (session_id) do update
    set why = excluded.why where visitor_own_sessions.why > excluded.why;
$function$;
revoke all on function public.note_own_sessions(timestamptz) from public, anon, authenticated;

-- 3. Labels -------------------------------------------------------------------

-- One row per browser seen since p_since.
--   kind: member | person | unsure | you | bot
--   why:  signed-in | interacted | pages | one-page | your-account |
--         your-connection | <bot_reason>
--   visitor: what to count, so a member on two devices is one person.
create or replace function public.visitor_labels(p_since timestamptz)
returns table (session_id text, visitor text, kind text, why text)
language sql stable security definer set search_path to 'public' as $function$
  with s as (
    select pv.session_id,
           count(*) as views,
           (array_agg(pv.user_id order by pv.created_at desc)
              filter (where pv.user_id is not null))[1] as account,
           max(pv.bot_reason) filter (where pv.is_bot and pv.bot_reason not like 'ip-%') as machine,
           max(pv.bot_reason) filter (where pv.is_bot and pv.bot_reason like 'ip-%') as busy_ip
    from public.page_views pv
    where pv.created_at >= p_since and pv.session_id is not null
    group by pv.session_id
  )
  select s.session_id,
         coalesce(s.account::text, s.session_id),
         l.kind,
         l.why
  from s
  left join public.visitor_own_sessions own on own.session_id = s.session_id
  left join public.visitor_signals sig on sig.session_id = s.session_id
  left join public.user_profiles up on up.id = s.account
  cross join lateral (
    select case
             when s.machine is not null then 'bot'
             when coalesce(up.is_admin, false) or own.why = 'your-account' then 'you'
             when s.account is not null then 'member'
             when own.session_id is not null then 'you'
             when s.busy_ip is not null then 'bot'
             when sig.session_id is not null or s.views > 1 then 'person'
             else 'unsure'
           end as kind,
           case
             when s.machine is not null then s.machine
             when coalesce(up.is_admin, false) or own.why = 'your-account' then 'your-account'
             when s.account is not null then 'signed-in'
             when own.session_id is not null then own.why
             when s.busy_ip is not null then s.busy_ip
             when sig.session_id is not null then 'interacted'
             when s.views > 1 then 'pages'
             else 'one-page'
           end as why
  ) l;
$function$;
revoke all on function public.visitor_labels(timestamptz) from public, anon, authenticated;

-- The hourly job: the two IP rules as before, then the new ones.
create or replace function public.classify_bot_traffic(
  p_days integer default 2, p_max_sessions integer default 8, p_max_views_hour integer default 120)
returns integer language plpgsql security definer set search_path to 'public' as $function$
declare
  v_since timestamptz := now() - make_interval(days => greatest(coalesce(p_days, 2), 1));
  v_flagged integer := 0;
  v_fast integer := 0;
begin
  with candidates as (
    select ip, date_trunc('day', created_at) as day
    from public.page_views
    where created_at >= v_since and ip is not null and not is_bot
    group by 1, 2
    having count(distinct session_id) > p_max_sessions
  ),
  rate as (
    select ip, date_trunc('hour', created_at) as hour
    from public.page_views
    where created_at >= v_since and ip is not null and not is_bot
    group by 1, 2
    having count(*) > p_max_views_hour
  ),
  updated as (
    update public.page_views pv
    set is_bot = true,
        bot_reason = case
          when exists (select 1 from candidates c
                        where c.ip = pv.ip and c.day = date_trunc('day', pv.created_at))
            then 'ip-session-rotation'
          else 'ip-request-rate'
        end
    where pv.created_at >= v_since
      and not pv.is_bot
      and pv.ip is not null
      and (exists (select 1 from candidates c
                    where c.ip = pv.ip and c.day = date_trunc('day', pv.created_at))
        or exists (select 1 from rate r
                    where r.ip = pv.ip and r.hour = date_trunc('hour', pv.created_at)))
    returning 1
  )
  select count(*) into v_flagged from updated;

  -- 60 pages inside 10 minutes, signed out, and nobody ever touched the page.
  with paced as (
    select session_id, created_at - lag(created_at, 59) over (partition by session_id order by created_at) as took
    from public.page_views
    where created_at >= v_since and session_id is not null and not is_bot
  ),
  fast as (
    select distinct p.session_id from paced p
    where p.took < interval '10 minutes'
      and not exists (select 1 from public.visitor_signals v where v.session_id = p.session_id)
      and not exists (select 1 from public.page_views u
                       where u.session_id = p.session_id and u.user_id is not null)
  ),
  updated as (
    update public.page_views pv set is_bot = true, bot_reason = 'too-fast'
    from fast where pv.session_id = fast.session_id and not pv.is_bot
    returning 1
  )
  select count(*) into v_fast from updated;

  perform public.note_own_sessions(v_since);

  return v_flagged + v_fast;
end;
$function$;
revoke all on function public.classify_bot_traffic(integer, integer, integer) from public, anon, authenticated;

-- 4. The figures --------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_traffic_overview(p_days integer DEFAULT 28)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  is_admin boolean := exists (
    select 1 from public.user_profiles up where up.id = auth.uid() and up.is_admin
  );
  v_days int := greatest(p_days, 1);
  v_since timestamptz := (current_date - make_interval(days => v_days - 1));
  v_prev_since timestamptz := (current_date - make_interval(days => v_days * 2 - 1));
  v_out json;
begin
  if not is_admin then
    return json_build_object('authorized', false);
  end if;

  with lab as materialized (
    select * from public.visitor_labels(v_prev_since)
  ),
  seen as materialized (
    select pv.*, lab.visitor, lab.kind, lab.why
    from public.page_views pv join lab on lab.session_id = pv.session_id
    where pv.created_at >= v_prev_since
  ),
  -- The audience: everybody but bots, tests and the admin.
  aud as materialized (select * from seen where kind in ('member', 'person', 'unsure'))
  select json_build_object(
    'authorized', true,
    'rangeDays', v_days,
    -- What every figure below leaves out, besides the admin's own visits.
    'bots', (select json_build_object(
      'views',    count(*),
      'sessions', count(distinct session_id)
    ) from seen where kind = 'bot' and created_at >= v_since),
    -- Who they were. People and unsure count visitors; you and bots count browsers.
    'who', (select json_build_object(
      'members',    count(distinct visitor) filter (where kind = 'member'),
      'touched',    count(distinct visitor) filter (where why = 'interacted'),
      'browsed',    count(distinct visitor) filter (where why = 'pages'),
      'unsure',     count(distinct visitor) filter (where kind = 'unsure'),
      'you',        count(distinct session_id) filter (where kind = 'you'),
      'tests',      count(distinct session_id) filter (where why = 'test-tool'),
      'bots',       count(distinct session_id) filter (where kind = 'bot' and why <> 'test-tool'),
      'today', json_build_object(
        'people', count(distinct visitor) filter (where kind in ('member', 'person') and created_at >= current_date),
        'unsure', count(distinct visitor) filter (where kind = 'unsure' and created_at >= current_date),
        'you',    count(distinct session_id) filter (where kind = 'you' and created_at >= current_date),
        'bots',   count(distinct session_id) filter (where kind = 'bot' and created_at >= current_date)),
      'now', json_build_object(
        'people', count(distinct visitor) filter (where kind in ('member', 'person') and created_at > now() - interval '5 minutes'),
        'unsure', count(distinct visitor) filter (where kind = 'unsure' and created_at > now() - interval '5 minutes'),
        'you',    count(distinct session_id) filter (where kind = 'you' and created_at > now() - interval '5 minutes'),
        'bots',   count(distinct session_id) filter (where kind = 'bot' and created_at > now() - interval '5 minutes')),
      'prevPeople', (select count(distinct visitor) from aud
                      where kind <> 'unsure' and created_at < v_since),
      -- When the site began noticing taps; before that a one-page visit can
      -- only ever be "unsure".
      'touchSince', (select min(first_at) from public.visitor_signals)
    ) from seen where created_at >= v_since),
    'totals', (select json_build_object(
      'pageViews', count(*),
      'visitors',  count(distinct visitor)
    ) from aud where created_at >= v_since),
    -- Previous equal-length window, for period-over-period deltas.
    'prev', (select json_build_object(
      'pageViews', count(*),
      'visitors',  count(distinct visitor)
    ) from aud where created_at >= v_prev_since and created_at < v_since),
    -- Signed-in vs anonymous visitors over the window.
    'audience', (select json_build_object(
      'signedIn', count(distinct user_id) filter (where user_id is not null),
      'anon',     count(distinct session_id) filter (where user_id is null)
    ) from aud where created_at >= v_since),
    'today', (select json_build_object(
      'views',    count(*),
      'visitors', count(distinct visitor)
    ) from aud where created_at >= current_date),
    'yesterday', (select json_build_object(
      'views', count(*)
    ) from aud where created_at >= current_date - 1 and created_at < current_date),
    -- Live: unique visitors (signed-in or anon) seen in the last 5 minutes.
    'activeNow', (select count(distinct visitor)::int
                    from aud where created_at > now() - interval '5 minutes'),
    -- Daily trend, gap-filled across the window so the chart has one point/day.
    'series', (select coalesce(json_agg(r), '[]'::json) from (
      select to_char(d.day, 'YYYY-MM-DD') as day,
             count(pv.id)::int as views,
             count(distinct pv.visitor)::int as visitors,
             count(distinct pv.visitor) filter (where pv.kind <> 'unsure')::int as people
      from generate_series(v_since, current_date, interval '1 day') as d(day)
      left join aud pv
        on pv.created_at >= d.day and pv.created_at < d.day + interval '1 day'
      group by d.day
      order by d.day
    ) r),
    'topPages', (select coalesce(json_agg(r), '[]'::json) from (
      select route, count(*)::int as views
      from aud
      where created_at >= v_since
      group by route
      order by count(*) desc
      limit 8
    ) r),
    'topReferrers', (select coalesce(json_agg(r), '[]'::json) from (
      select referrer as source, count(*)::int as views
      from aud
      where created_at >= v_since and referrer is not null and referrer <> ''
      group by referrer
      order by count(*) desc
      limit 8
    ) r),
    'devices', (select coalesce(json_agg(r), '[]'::json) from (
      select coalesce(nullif(device, ''), 'unknown') as label, count(*)::int as views
      from aud
      where created_at >= v_since
      group by coalesce(nullif(device, ''), 'unknown')
      order by count(*) desc
    ) r),
    -- What's hot: character routes resolved to real hero names (+ art).
    'topHeroes', (select coalesce(json_agg(r), '[]'::json) from (
      select h.id, h.name, coalesce(h.portrait_url, h.image_url) as image, pv.cnt::int as views
      from (
        select split_part(path, '/', 3) as hid, count(*) as cnt
        from aud
        where created_at >= v_since and path like '/character/%'
        group by split_part(path, '/', 3)
      ) pv
      join public.heroes h on h.id = pv.hid
      order by pv.cnt desc
      limit 8
    ) r),
    -- Live activity feed: the most recent views, hero name resolved where the path
    -- is a character route.
    'live', (select coalesce(json_agg(r), '[]'::json) from (
      select pv.route,
             pv.path,
             h.name as name,
             pv.created_at as at,
             pv.kind
      from aud pv
      left join public.heroes h
        on pv.path like '/character/%' and h.id = split_part(pv.path, '/', 3)
      order by pv.created_at desc
      limit 12
    ) r),
    -- Acquisition: first-touch sessions in the window, bucketed by campaign
    -- (falling back to source, then referrer, then 'direct').
    --   visitors — distinct first-touch sessions
    --   engaged  — of those, sessions with ≥2 page views (they stayed)
    --   signups  — of those, sessions signed in on any view
    'acquisition', (select coalesce(json_agg(r), '[]'::json) from (
      select
        coalesce(nullif(sa.utm_campaign, ''), nullif(sa.utm_source, ''),
                 nullif(sa.referrer, ''), 'direct') as label,
        sa.utm_source   as source,
        sa.utm_campaign as campaign,
        count(distinct sa.session_id)::int                                as visitors,
        count(distinct sa.session_id) filter (where s.views >= 2)::int    as engaged,
        count(distinct sa.session_id) filter (where s.signed_in)::int     as signups
      from public.session_attribution sa
      left join lateral (
        select count(*)::int as views,
               bool_or(pv.user_id is not null) as signed_in
        from aud pv
        where pv.session_id = sa.session_id and pv.created_at >= v_since
      ) s on true
      where sa.first_seen >= v_since and s.views > 0
      group by 1, 2, 3
      order by count(distinct sa.session_id) desc
      limit 10
    ) r)
  ) into v_out;
  return v_out;
end;
$function$;

-- A new argument is a new function to Postgres; two of them would be ambiguous.
drop function if exists public.admin_audience_breakdown(integer);
CREATE OR REPLACE FUNCTION public.admin_audience_breakdown(p_days integer DEFAULT 28, p_who text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  is_admin boolean := exists (
    select 1 from public.user_profiles up where up.id = auth.uid() and up.is_admin
  );
  v_days  int := greatest(coalesce(p_days, 28), 1);
  v_since timestamptz := (current_date - make_interval(days => v_days - 1));
begin
  if not is_admin then
    return json_build_object('authorized', false);
  end if;

  return (
    -- Labelled over the same span as admin_traffic_overview, so the two agree.
    with lab as materialized (
      select * from public.visitor_labels((current_date - make_interval(days => v_days * 2 - 1)))
    ),
    pv as materialized (
      select p.*, lab.visitor, lab.kind, lab.why
      from public.page_views p join lab on lab.session_id = p.session_id
      where p.created_at >= v_since
        and case coalesce(p_who, 'audience')
              when 'people' then lab.kind in ('member', 'person')
              when 'unsure' then lab.kind = 'unsure'
              when 'you'    then lab.kind = 'you'
              when 'bots'   then lab.kind = 'bot'
              else lab.kind in ('member', 'person', 'unsure')
            end
    ),
    -- First page + first referrer per session in one sorted pass each. These
    -- were correlated subqueries over pv, i.e. a full rescan per session.
    firsts as (
      select distinct on (session_id) session_id, path as first_path
      from pv order by session_id, created_at
    ),
    first_ref as (
      select distinct on (session_id) session_id, referrer
      from pv where referrer is not null and referrer <> ''
      order by session_id, created_at
    ),
    sess as (
      -- One row per browser session seen in the window.
      select session_id,
             min(created_at) as first_at,
             max(created_at) as last_at,
             count(*)        as views,
             bool_or(user_id is not null) as signed_in
      from pv group by session_id
    ),
    returning_flag as (
      -- "Returning" = the session was already seen BEFORE the window opened.
      select s.session_id,
             exists (select 1 from public.page_views p0
                      where p0.session_id = s.session_id and p0.created_at < v_since) as is_returning
      from sess s
    )
    select json_build_object(
      'authorized', true,
      'rangeDays', v_days,
      'totals', (select json_build_object(
        'sessions',   count(*),
        'signedIn',   count(*) filter (where signed_in),
        'bounced',    count(*) filter (where views = 1),
        'avgViews',   round(coalesce(avg(views), 0)::numeric, 1),
        -- Per VISIT, not per browser id: a returning visitor's first→last view
        -- spans days, so the session-level span read as hundreds of minutes.
        -- A 30-minute gap between views starts a new visit; single-view visits
        -- have no duration and are excluded from the average.
        'avgMinutes', (select round(coalesce(avg(minutes) filter (where views > 1), 0)::numeric, 1)
          from (
            select count(*) as views,
                   extract(epoch from (max(created_at) - min(created_at))) / 60.0 as minutes
            from (
              -- Two window passes: the gap flag first, then its running sum
              -- (Postgres does not allow a window call inside another).
              select session_id, created_at,
                     sum(starts_visit)
                       over (partition by session_id order by created_at rows unbounded preceding) as visit_no
              from (
                select session_id, created_at,
                       case when created_at - lag(created_at) over (partition by session_id order by created_at)
                                 > interval '30 minutes' then 1 else 0 end as starts_visit
                from pv
              ) gaps
            ) g
            group by session_id, visit_no
          ) visits),
        'countries',  (select count(distinct country) from pv where country is not null),
        -- Shown so that leaving them out is visible, not silent.
        'botSessions', (select count(distinct p.session_id)
                        from public.page_views p join lab on lab.session_id = p.session_id
                        where p.created_at >= v_since and lab.kind = 'bot')
      ) from sess),
      -- How many browsers are in each group, whichever one is being shown.
      'groups', (select json_build_object(
        'people', count(distinct p.session_id) filter (where lab.kind in ('member', 'person')),
        'unsure', count(distinct p.session_id) filter (where lab.kind = 'unsure'),
        'you',    count(distinct p.session_id) filter (where lab.kind = 'you'),
        'bots',   count(distinct p.session_id) filter (where lab.kind = 'bot')
      ) from public.page_views p join lab on lab.session_id = p.session_id
        where p.created_at >= v_since),
      -- Which rule or sign put them there.
      'reasons', (select coalesce(json_agg(r), '[]'::json) from (
        select why as label, count(distinct session_id)::int as visitors
        from pv group by 1 order by 2 desc
      ) r),
      'newVsReturning', (select json_build_object(
        'new',       count(*) filter (where not is_returning),
        'returning', count(*) filter (where is_returning)
      ) from returning_flag),
      'countries', (select coalesce(json_agg(r), '[]'::json) from (
        select coalesce(nullif(country, ''), 'unknown') as code,
               count(distinct session_id)::int as visitors, count(*)::int as views
        from pv group by 1 order by 2 desc, 3 desc limit 20
      ) r),
      'regions', (select coalesce(json_agg(r), '[]'::json) from (
        select country as code, region, count(distinct session_id)::int as visitors
        from pv where region is not null and region <> ''
        group by 1, 2 order by 3 desc limit 20
      ) r),
      'cities', (select coalesce(json_agg(r), '[]'::json) from (
        select country as code, city, count(distinct session_id)::int as visitors
        from pv where city is not null and city <> ''
        group by 1, 2 order by 3 desc limit 20
      ) r),
      'devices', (select coalesce(json_agg(r), '[]'::json) from (
        select coalesce(nullif(device, ''), 'unknown') as label,
               count(distinct session_id)::int as visitors, count(*)::int as views
        from pv group by 1 order by 2 desc
      ) r),
      'browsers', (select coalesce(json_agg(r), '[]'::json) from (
        select coalesce(nullif(browser, ''), 'unknown') as label,
               count(distinct session_id)::int as visitors, count(*)::int as views
        from pv group by 1 order by 2 desc limit 10
      ) r),
      'os', (select coalesce(json_agg(r), '[]'::json) from (
        select coalesce(nullif(os, ''), 'unknown') as label,
               count(distinct session_id)::int as visitors, count(*)::int as views
        from pv group by 1 order by 2 desc limit 10
      ) r),
      'languages', (select coalesce(json_agg(r), '[]'::json) from (
        select coalesce(nullif(lang, ''), 'unknown') as label,
               count(distinct session_id)::int as visitors
        from pv group by 1 order by 2 desc limit 10
      ) r),
      'timezones', (select coalesce(json_agg(r), '[]'::json) from (
        select timezone as label, count(distinct session_id)::int as visitors
        from pv where timezone is not null and timezone <> ''
        group by 1 order by 2 desc limit 10
      ) r),
      -- Viewport buckets, by the width the layout actually branches on.
      'screens', (select coalesce(json_agg(r), '[]'::json) from (
        select case
                 when screen_w is null then 'unknown'
                 when screen_w < 480  then 'phone (<480)'
                 when screen_w < 760  then 'large phone (480–759)'
                 when screen_w < 1024 then 'tablet (760–1023)'
                 when screen_w < 1440 then 'laptop (1024–1439)'
                 else 'desktop (1440+)'
               end as label,
               count(distinct session_id)::int as visitors
        from pv group by 1 order by 2 desc
      ) r),
      -- How they got here: first-touch attribution per session (UTM, else the
      -- referrer host, else direct). Left join keeps direct sessions counted.
      'sources', (select coalesce(json_agg(r), '[]'::json) from (
        select coalesce(nullif(sa.utm_source, ''), nullif(sa.referrer, ''),
                        nullif(pvr.referrer, ''), 'direct') as source,
               sa.utm_medium   as medium,
               sa.utm_campaign as campaign,
               count(*)::int as visitors,
               count(*) filter (where s.views > 1)::int as engaged,
               count(*) filter (where s.signed_in)::int as "signedIn"
        from sess s
        left join public.session_attribution sa on sa.session_id = s.session_id
        left join first_ref pvr on pvr.session_id = s.session_id
        group by 1, 2, 3 order by 4 desc limit 15
      ) r),
      'referrers', (select coalesce(json_agg(r), '[]'::json) from (
        select referrer as host, count(distinct session_id)::int as visitors, count(*)::int as views
        from pv where referrer is not null and referrer <> ''
        group by 1 order by 2 desc limit 15
      ) r),
      'landings', (select coalesce(json_agg(r), '[]'::json) from (
        select first_path as path, count(*)::int as sessions,
               count(*) filter (where views > 1)::int as engaged
        from (
          select s.session_id, s.views, f.first_path
          from sess s join firsts f on f.session_id = s.session_id
        ) l
        group by 1 order by 2 desc limit 15
      ) r),
      -- When: hour of day (UTC) and weekday (0 = Sunday), gap-filled.
      'hours', (select coalesce(json_agg(r order by r.hour), '[]'::json) from (
        select g.hour,
               count(distinct pv.session_id)::int as visitors,
               count(pv.id)::int as views
        from generate_series(0, 23) as g(hour)
        left join pv on extract(hour from pv.created_at)::int = g.hour
        group by g.hour
      ) r),
      'weekdays', (select coalesce(json_agg(r order by r.dow), '[]'::json) from (
        select g.dow,
               count(distinct pv.session_id)::int as visitors,
               count(pv.id)::int as views
        from generate_series(0, 6) as g(dow)
        left join pv on extract(dow from pv.created_at)::int = g.dow
        group by g.dow
      ) r)
    )
  );
end;

$function$;
revoke all on function public.admin_audience_breakdown(integer, text) from public, anon;
grant execute on function public.admin_audience_breakdown(integer, text) to authenticated, service_role;

drop function if exists public.admin_audience_sessions(integer, timestamptz, integer, text, text, text, text);
CREATE OR REPLACE FUNCTION public.admin_audience_sessions(p_days integer DEFAULT 28, p_before timestamp with time zone DEFAULT NULL::timestamp with time zone, p_limit integer DEFAULT 25, p_country text DEFAULT NULL::text, p_device text DEFAULT NULL::text, p_browser text DEFAULT NULL::text, p_source text DEFAULT NULL::text, p_who text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  is_admin boolean := exists (
    select 1 from public.user_profiles up where up.id = auth.uid() and up.is_admin
  );
  v_days   int := greatest(coalesce(p_days, 28), 1);
  v_since  timestamptz := (current_date - make_interval(days => v_days - 1));
  v_limit  int := least(greatest(coalesce(p_limit, 25), 1), 100);
  v_before timestamptz := coalesce(p_before, now() + interval '1 minute');
begin
  if not is_admin then
    return json_build_object('authorized', false);
  end if;

  return json_build_object(
    'authorized', true,
    'sessions', (select coalesce(json_agg(r), '[]'::json) from (
      with lab as materialized (
        select * from public.visitor_labels((current_date - make_interval(days => v_days * 2 - 1))) l
        where case coalesce(p_who, 'audience')
                when 'people' then l.kind in ('member', 'person')
                when 'unsure' then l.kind = 'unsure'
                when 'you'    then l.kind = 'you'
                when 'bots'   then l.kind = 'bot'
                else l.kind in ('member', 'person', 'unsure')
              end
      ),
      sess as (
        select session_id,
               min(created_at) as first_at,
               max(created_at) as last_at,
               count(*)::int   as views,
               bool_or(user_id is not null) as signed_in,
               (array_agg(user_id order by created_at desc) filter (where user_id is not null))[1] as user_id,
               (array_agg(country  order by created_at desc) filter (where country  is not null and country  <> ''))[1] as country,
               (array_agg(region   order by created_at desc) filter (where region   is not null and region   <> ''))[1] as region,
               (array_agg(city     order by created_at desc) filter (where city     is not null and city     <> ''))[1] as city,
               (array_agg(device   order by created_at desc) filter (where device   is not null and device   <> ''))[1] as device,
               (array_agg(browser  order by created_at desc) filter (where browser  is not null and browser  <> ''))[1] as browser,
               (array_agg(os       order by created_at desc) filter (where os       is not null and os       <> ''))[1] as os,
               (array_agg(lang     order by created_at desc) filter (where lang     is not null and lang     <> ''))[1] as lang,
               (array_agg(timezone order by created_at desc) filter (where timezone is not null and timezone <> ''))[1] as timezone,
               (array_agg(screen_w order by created_at desc) filter (where screen_w is not null))[1] as screen_w,
               (array_agg(screen_h order by created_at desc) filter (where screen_h is not null))[1] as screen_h,
               (array_agg(referrer order by created_at asc)  filter (where referrer is not null and referrer <> ''))[1] as referrer
        from public.page_views
        where created_at >= v_since and session_id in (select lab.session_id from lab)
        group by session_id
      )
      select s.session_id      as "sessionId",
             s.first_at        as "firstAt",
             s.last_at         as "lastAt",
             s.views,
             s.signed_in       as "signedIn",
             lab.kind, lab.why,
             up.display_name   as "displayName",
             s.country, s.region, s.city,
             s.device, s.browser, s.os, s.lang, s.timezone,
             s.screen_w        as "screenW",
             s.screen_h        as "screenH",
             coalesce(nullif(sa.utm_source, ''), nullif(sa.referrer, ''), s.referrer, 'direct') as source,
             sa.utm_medium     as medium,
             sa.utm_campaign   as campaign,
             sa.landing_path   as landing,
             exists (select 1 from public.page_views p0
                      where p0.session_id = s.session_id and p0.created_at < v_since) as "returning",
             -- The ordered page trail (oldest → newest, capped at the last 20).
             (select coalesce(json_agg(t order by t.at), '[]'::json) from (
                select p.path, p.route, h.name, p.created_at as at
                from public.page_views p
                left join public.heroes h
                  on p.path like '/character/%' and h.id = split_part(p.path, '/', 3)
                where p.session_id = s.session_id and p.created_at >= v_since
                order by p.created_at desc
                limit 20
             ) t) as trail
      from sess s
      join lab on lab.session_id = s.session_id
      left join public.session_attribution sa on sa.session_id = s.session_id
      left join public.user_profiles up on up.id = s.user_id
      where s.last_at < v_before
        and (p_country is null or coalesce(s.country, 'unknown') = p_country)
        and (p_device  is null or coalesce(s.device,  'unknown') = p_device)
        and (p_browser is null or coalesce(s.browser, 'unknown') = p_browser)
        and (p_source  is null or
             coalesce(nullif(sa.utm_source, ''), nullif(sa.referrer, ''), s.referrer, 'direct') = p_source)
      order by s.last_at desc
      limit v_limit
    ) r)
  );
end;

$function$;
revoke all on function public.admin_audience_sessions(integer, timestamptz, integer, text, text, text, text, text) from public, anon;
grant execute on function public.admin_audience_sessions(integer, timestamptz, integer, text, text, text, text, text) to authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_activity_feed(p_before timestamp with time zone DEFAULT NULL::timestamp with time zone, p_limit integer DEFAULT 40, p_kind text DEFAULT 'all'::text)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  is_admin boolean := exists (
    select 1 from public.user_profiles up where up.id = auth.uid() and up.is_admin
  );
  v_limit  int := least(greatest(coalesce(p_limit, 40), 1), 200);
  v_before timestamptz := coalesce(p_before, now() + interval '1 minute');
  v_kind   text := coalesce(p_kind, 'all');
begin
  if not is_admin then
    return json_build_object('authorized', false);
  end if;

  return json_build_object(
    'authorized', true,
    'items', (select coalesce(json_agg(r), '[]'::json) from (
      select * from (
        select 'view'::text as kind,
               pv.created_at as at,
               h.id   as "heroId",
               h.name as "heroName",
               pv.route, pv.path,
               pv.session_id as "sessionId",
               (pv.user_id is not null) as "signedIn",
               pv.country, pv.city, pv.device, pv.browser, pv.os,
               null::bigint as "runId", null::text as "runStatus", null::int as "runDone",
               null::text as text,
               (pv.user_id in (select id from public.user_profiles up where up.is_admin)
                or exists (select 1 from public.visitor_own_sessions o where o.session_id = pv.session_id)) as you
          from public.page_views pv
          left join public.heroes h
            on pv.path like '/character/%' and h.id = split_part(pv.path, '/', 3)
          where v_kind in ('all', 'view') and pv.created_at < v_before and not pv.is_bot
          order by pv.created_at desc
          limit v_limit
      ) v
      union all
      select * from (
        select 'favourite'::text, f.created_at, h.id, h.name,
               null::text, null::text, null::text, true, null::text, null::text, null::text, null::text, null::text,
               null::bigint, null::text, null::int, null::text,
               f.user_id in (select id from public.user_profiles up where up.is_admin)
          from public.user_favourites f join public.heroes h on h.id = f.hero_id
          where v_kind in ('all', 'engagement') and f.created_at < v_before
          order by f.created_at desc
          limit v_limit
      ) f
      union all
      select * from (
        select 'vote'::text, mv.created_at, h.id, h.name,
               null::text, null::text, null::text, (mv.user_id is not null), null::text, null::text, null::text, null::text, null::text,
               null::bigint, null::text, null::int, null::text,
               coalesce(mv.user_id in (select id from public.user_profiles up where up.is_admin), false)
          from public.matchup_votes mv join public.heroes h on h.id = mv.picked_id
          where v_kind in ('all', 'engagement') and mv.created_at < v_before
          order by mv.created_at desc
          limit v_limit
      ) mv
      union all
      select * from (
        select 'contribution'::text, c.created_at, h.id, h.name,
               null::text, null::text, null::text, true, null::text, null::text, null::text, null::text, null::text,
               null::bigint, null::text, null::int, coalesce('edited ' || c.target_field, c.kind),
               c.user_id in (select id from public.user_profiles up where up.is_admin)
          from public.contributions c join public.heroes h on h.id = c.hero_id
          where v_kind in ('all', 'engagement') and c.created_at < v_before
          order by c.created_at desc
          limit v_limit
      ) c
      union all
      select * from (
        select 'run'::text, er.created_at, null::text, null::text,
               null::text, null::text, null::text, null::boolean, null::text, null::text, null::text, null::text, null::text,
               er.id, er.status, er.done, er.run_type, false
          from public.enrichment_runs er
          where v_kind in ('all', 'run') and er.created_at < v_before
          order by er.created_at desc
          limit v_limit
      ) er
      order by at desc
      limit v_limit
    ) r)
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.compute_admin_community_overview()
 RETURNS json
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select json_build_object(
    'authorized', true,
    'totals', json_build_object(
      'members',(select count(*) from public.user_profiles),
      'favourites',(select count(*) from public.user_favourites),
      'views',(select count(*) from public.user_view_history),
      'compares',(select count(*) from public.verdicts),
      'votes',(select count(*) from public.matchup_votes),
      'contributions',(select count(*) from public.contributions)),
    'newThisWeek',(select count(*)::int from public.user_profiles where created_at > now() - interval '7 days'),
    'online', json_build_object(
      'onlineNow',(select count(*) from public.user_profiles where last_seen_at > now() - interval '5 minutes'),
      'activeToday',(select count(*) from public.user_profiles where last_seen_at > now() - interval '1 day'),
      'activeVisitors',(select count(distinct coalesce(user_id::text, session_id))::int from public.page_views
        where created_at > now() - interval '5 minutes' and not is_bot
          and session_id not in (select session_id from public.visitor_own_sessions)
          and coalesce(user_id not in (select id from public.user_profiles where is_admin), true)),
      'recent',(select coalesce(json_agg(r),'[]'::json) from (
        select id as "userId", display_name as "displayName", avatar_url as "avatarUrl",
               is_admin as "isAdmin", is_supporter as "isSupporter", created_at as "joinedAt",
               last_seen_at as "lastSeenAt",
               (last_seen_at > now() - interval '5 minutes') as "live"
        from public.user_profiles where last_seen_at is not null order by last_seen_at desc limit 8) r)),
    'members',(select coalesce(json_agg(r),'[]'::json) from (
      select p.id as "userId", p.display_name as "displayName", p.avatar_url as "avatarUrl",
             p.is_admin as "isAdmin", p.is_supporter as "isSupporter", p.supporter_since as "supporterSince",
             p.created_at as "joinedAt", p.last_seen_at as "lastSeenAt",
             (p.last_seen_at > now() - interval '5 minutes') as "live",
             cs.level as "contributorLevel",
             coalesce(fv.n,0) as favourites, coalesce(vw.n,0) as views,
             coalesce(vt.n,0) as votes, coalesce(co.n,0) as contributions
      from public.user_profiles p
      left join public.contributor_stats cs on cs.user_id = p.id
      left join (select user_id, count(*)::int n from public.user_favourites group by user_id) fv on fv.user_id = p.id
      left join (select user_id, count(*)::int n from public.user_view_history group by user_id) vw on vw.user_id = p.id
      left join (select user_id, count(*)::int n from public.matchup_votes where user_id is not null group by user_id) vt on vt.user_id = p.id
      left join (select user_id, count(*)::int n from public.contributions group by user_id) co on co.user_id = p.id
      order by p.last_seen_at desc nulls last, p.created_at desc limit 60) r),
    'topViewed',(select coalesce(json_agg(r),'[]'::json) from (
      select h.id,h.name,h.image_url,h.publisher,count(*)::int as count
      from public.user_view_history v join public.heroes h on h.id=v.hero_id
      group by h.id,h.name,h.image_url,h.publisher order by count(*) desc limit 8) r),
    'topFavourited',(select coalesce(json_agg(r),'[]'::json) from (
      select h.id,h.name,h.image_url,h.publisher,count(*)::int as count
      from public.user_favourites f join public.heroes h on h.id=f.hero_id
      group by h.id,h.name,h.image_url,h.publisher order by count(*) desc limit 8) r),
    'topBacked',(select coalesce(json_agg(r),'[]'::json) from (
      with picks as (select picked_id as hero_id,count(*)::int as picked from public.matchup_votes group by picked_id),
      appearances as (select hero_id,count(*)::int as total from (
        select hero_a_id as hero_id from public.matchup_votes union all select hero_b_id from public.matchup_votes) a group by hero_id)
      select h.id,h.name,h.image_url,h.publisher,p.picked as count,
             case when ap.total>0 then round(100.0*p.picked/ap.total)::int else null end as "winRate"
      from picks p join public.heroes h on h.id=p.hero_id left join appearances ap on ap.hero_id=p.hero_id
      order by p.picked desc limit 8) r),
    'topContributors',(select coalesce(json_agg(r),'[]'::json) from (
      select cs.user_id as "userId", p.display_name as "displayName", cs.approved, cs.level
      from public.contributor_stats cs left join public.user_profiles p on p.id=cs.user_id
      order by cs.approved desc, cs.updated_at desc limit 8) r),
    'contributionsByStatus',(select json_build_object(
      'pending',count(*) filter (where status='pending'),
      'approved',count(*) filter (where status='approved'),
      'rejected',count(*) filter (where status='rejected')) from public.contributions),
    'recent',(select coalesce(json_agg(r),'[]'::json) from (
      select kind,at,"heroId","heroName",text from (
        select 'view'::text as kind, v.viewed_at as at, h.id as "heroId", h.name as "heroName", null::text as text
          from public.user_view_history v join public.heroes h on h.id=v.hero_id
        union all select 'favourite', f.created_at, h.id, h.name, null
          from public.user_favourites f join public.heroes h on h.id=f.hero_id
        union all select 'vote', mv.created_at, h.id, h.name, null
          from public.matchup_votes mv join public.heroes h on h.id=mv.picked_id
        union all select 'compare', vd.created_at, h.id, h.name, vd.verdict
          from public.verdicts vd join public.heroes h on h.id=vd.hero_a_id
        union all select 'contribution', c.created_at, h.id, h.name, coalesce('edited '||c.target_field,c.kind)
          from public.contributions c join public.heroes h on h.id=c.hero_id
      ) u order by at desc nulls last limit 12) r));
$function$;
-- This one has no admin check and anybody could call it, so the member list was
-- readable without signing in. admin_community_overview() is the way in.
revoke all on function public.compute_admin_community_overview() from public, anon, authenticated;
-- Housekeeping: for the hourly and nightly jobs, not for members.
revoke all on function public.purge_page_view_ips(integer) from public, anon, authenticated;

-- What is already recorded ----------------------------------------------------
-- Marks only. To undo: set is_bot = false, bot_reason = null for these reasons.

update public.page_views set is_bot = true, bot_reason = 'test-tool'
where not is_bot and user_agent ~* '(mythiquesmoke|claude/[0-9])';

update public.page_views set is_bot = true, bot_reason = 'square-window'
where not is_bot and user_id is null and screen_w = screen_h;

-- Only the new pace rule reaches back; these limits switch the two IP rules off.
select public.classify_bot_traffic(365, 1000000, 1000000);
select public.note_own_sessions('-infinity');
