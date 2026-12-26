-- No trailer had matched a film since 30 November 2026.
--
-- match_channel_videos() did everything waiting in one go, under the API's eight
-- second limit. On 30 November the Star Wars: Starfighter teaser named a character
-- ("Kade Auberon."), and looking one name up meant tidying all 50,000 hero names
-- with two regular expressions: more than eight seconds. The whole run was undone,
-- so that video was still waiting an hour later, with everything behind it.

-- Finds likely names through the trigram index first, then compares as before.
create or replace function public.resolve_revealed_cast(p_names text[])
returns text[]
language sql stable security definer
set search_path to 'public'
as $function$
  select coalesce(array_agg(hero_id order by fame desc nulls last), '{}')
  from (
    select distinct on (n.norm) h.id as hero_id, h.fame_score as fame
    from (
      select distinct public.normalize_match_text(x) as norm
      from unnest(coalesce(p_names, '{}')) as x
    ) n
    join public.heroes h
      -- "and" is left out of the pattern because it may be written "&".
      on h.name ilike '%' || regexp_replace(regexp_replace(n.norm, '\mand\M', ' ', 'g'), '\s+', '%', 'g') || '%'
     and public.normalize_match_text(h.name) = n.norm
    where n.norm <> ''
      and (h.portrait_url is not null or h.image_url is not null)
    order by n.norm, h.fame_score desc nulls last
  ) s;
$function$;

-- The newest hundred each time, so a backlog drains and one bad video costs one
-- run at most. The matching rules are match_title_for_video()'s, asked for the
-- whole batch at once: that function reads every title again for every video.
create or replace function public.match_channel_videos()
returns jsonb
language plpgsql security definer
set search_path to 'public'
as $function$
declare
  v_looked   integer;
  v_matched  integer;
  v_promoted integer;
  v_cast     integer;
  v_waiting  integer;
begin
  with batch as materialized (
    select id, title, public.normalize_match_text(title) as hay
    from public.channel_videos
    where matched_at is null
    order by published_at desc nulls last
    limit 100
  ), names as materialized (
    select id, title, title_norm
    from public.titles
    where title_norm is not null and length(title_norm) >= 5
  ), hits as materialized (
    select b.id as video, b.title as said, n.id, n.title, n.title_norm
    from batch b
    join names n on position(n.title_norm in b.hay) > 0
  ), best as (
    select distinct on (h.video) h.video, h.id
    from hits h
    join public.titles t on t.id = h.id
    where public.video_title_match_is_credible(h.said, h.title)
    order by
      h.video,
      (case
         when t.release_date is null
           or t.release_date >= current_date - 365
           or (t.details->>'status') in ('Returning Series', 'In Production', 'Planned', 'Pilot')
         then 0 else 1
       end),
      length(h.title_norm) desc,
      t.release_date desc nulls last
  ), m as (
    update public.channel_videos cv
    set title_id = best.id, matched_at = now()
    from batch b
    left join best on best.video = b.id
    where cv.id = b.id
    returning cv.title_id
  )
  select count(*), count(title_id) into v_looked, v_matched from m;

  with batch as materialized (
    select id, description
    from public.channel_videos
    where cast_hero_ids is null and description is not null
    order by published_at desc nulls last
    limit 100
  ), c as (
    update public.channel_videos cv
    set cast_hero_ids = public.resolve_revealed_cast(public.extract_revealed_cast(b.description))
    from batch b
    where cv.id = b.id
    returning 1
  )
  select count(*) into v_cast from c;

  with p as (
    insert into public.title_videos
      (id, title_id, key, site, type, name, official, published_at, first_seen_at)
    select
      'yt:' || cv.id, cv.title_id, cv.id, 'YouTube',
      case when cv.title ~* '\yteaser\y' then 'Teaser' else 'Trailer' end,
      cv.title, ch.official, cv.published_at, now()
    from public.channel_videos cv
    join public.media_channels ch on ch.id = cv.channel_id
    join public.titles t on t.id = cv.title_id
    where cv.title_id is not null
      and cv.title ~* '(official trailer|final trailer|new trailer|teaser|first look|special look|sneak peek)'
      and (
        t.media_type = 'tv'
        or t.release_date is null
        or t.release_date >= current_date - 365
        or (t.details->>'status') in ('Returning Series', 'In Production', 'Planned', 'Pilot')
      )
    on conflict (id) do nothing
    returning 1
  )
  select count(*) into v_promoted from p;

  select count(*) into v_waiting from public.channel_videos where matched_at is null;

  return jsonb_build_object('looked', v_looked, 'matched', v_matched,
    'promoted', v_promoted, 'cast', v_cast, 'waiting', v_waiting);
end;
$function$;
