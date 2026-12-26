-- Every Sunday refresh_fame() rewrote all 50,000 heroes whether or not their score
-- had moved, and every rewrite leaves a dead copy of the row behind. That is most
-- of the empty space in the largest table we have, on a 500 MB plan.

-- Same sum and same answers (4,342 combinations compared). As plpgsql because the
-- old body, a SQL function with a WITH, was set up from scratch for every hero.
create or replace function public.compute_fame_score(p_tier smallint, p_n_site real, p_n_movie real, p_n_issue real)
returns smallint
language plpgsql immutable
set search_path to 'public'
as $function$
declare
  lo real := case p_tier when 4 then 80 when 3 then 55 when 2 then 35 when 1 then 15 else 0 end;
  hi real := case p_tier when 4 then 100 when 3 then 80 when 2 then 55 when 1 then 35 else 15 end;
  w  real := least(1.0, greatest(0.0,
    0.5 * coalesce(p_n_site, 0) + 0.3 * coalesce(p_n_movie, 0) + 0.2 * coalesce(p_n_issue, 0)));
begin
  return greatest(0, least(100, round(
    lo + w * (hi - lo) + (case when w > 0.9 then (w - 0.9) * 80 else 0 end)
  )))::smallint;
end
$function$;

create or replace function public.recompute_fame_scores()
returns integer
language plpgsql security definer
set search_path to 'public'
as $function$
declare
  v_site_cap real; v_movie_cap real; v_issue_cap real; v_n integer;
begin
  select percentile_cont(0.99) within group (order by wikidata_sitelinks)
    into v_site_cap from heroes where wikidata_sitelinks > 0;
  select percentile_cont(0.99) within group (order by movie_count)
    into v_movie_cap from heroes where movie_count > 0;
  select percentile_cont(0.99) within group (order by issue_count)
    into v_issue_cap from heroes where issue_count > 0;
  v_site_cap  := greatest(coalesce(v_site_cap, 1), 1);
  v_movie_cap := greatest(coalesce(v_movie_cap, 1), 1);
  v_issue_cap := greatest(coalesce(v_issue_cap, 1), 1);

  with worked_out as materialized (
    select h.id, compute_fame_score(
      coalesce(h.fame_tier, 0)::smallint,
      (ln(1 + least(coalesce(h.wikidata_sitelinks, 0), v_site_cap)) / ln(1 + v_site_cap))::real,
      (ln(1 + least(coalesce(h.movie_count, 0), v_movie_cap)) / ln(1 + v_movie_cap))::real,
      (ln(1 + least(coalesce(h.issue_count, 0), v_issue_cap)) / ln(1 + v_issue_cap))::real
    ) as score
    from heroes h
  )
  update heroes h
  set fame_score = w.score, fame_score_version = 1
  from worked_out w
  where w.id = h.id
    and (h.fame_score is distinct from w.score or h.fame_score_version is distinct from 1);
  get diagnostics v_n = row_count;
  return v_n;
end
$function$;

-- The same for the tiers it sets first. A hero whose tier stands keeps its row.
create or replace function public.auto_tier_unrated_pool()
returns integer
language plpgsql security definer
set search_path to 'public'
as $function$
declare v_n integer;
begin
  with worked_out as materialized (
    select h.id, h.fame_rated_at, h.fame_tier as had, greatest(
        1,
        case
          when coalesce(h.wikidata_sitelinks,0) >= 60 then 4
          when coalesce(h.wikidata_sitelinks,0) >= 30 then 3
          when coalesce(h.wikidata_sitelinks,0) >= 12 then 2
          else 1
        end,
        case
          when coalesce(h.movie_count,0) >= 15 then 4
          when coalesce(h.movie_count,0) >= 8  then 3
          when coalesce(h.movie_count,0) >= 3  then 2
          else 1
        end,
        case when coalesce(h.issue_count,0) >= 5000 then 2 else 1 end
      )::smallint as tier
    from heroes h
    where (h.movie_count >= 2 or h.issue_count >= 200 or h.franchise is not null)
      and coalesce(h.publisher,'') not in ('Non-Fictional','In the Public Domain','Company-Licensed')
      and (h.fame_rated_at is null or h.fame_rated_by = 'auto-signal')
  )
  update heroes h
  set fame_tier = w.tier, fame_rated_at = now(), fame_rated_by = 'auto-signal'
  from worked_out w
  where w.id = h.id and (w.fame_rated_at is null or w.had is distinct from w.tier);
  get diagnostics v_n = row_count;
  return v_n;
end
$function$;
