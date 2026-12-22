-- Who may do what.
--
-- An audit on 22 Dec 2026 found that anybody who signed up could make themselves
-- an admin: user_profiles let a member insert their own row with any columns,
-- is_admin included, and nothing creates the row at sign-up. Nobody had.
-- The rest of this file closes the smaller gaps the same audit found.

-- 1. Profiles -----------------------------------------------------------------
-- A member may set their name and pictures, never is_admin or is_supporter.
-- There was also no update policy, so changing a name or picture always failed.

revoke insert, update, delete on public.user_profiles from anon, authenticated;
grant insert (id, display_name, avatar_url, cover_url) on public.user_profiles to authenticated;
-- id is here because an upsert sets every column it was sent; the policy pins it.
grant update (id, display_name, avatar_url, cover_url) on public.user_profiles to authenticated;

drop policy if exists profiles_update on public.user_profiles;
create policy profiles_update on public.user_profiles
  for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- 2. Functions ----------------------------------------------------------------

-- For the server's own jobs: this one writes to the events archive unchecked.
revoke all on function public.merge_backfilled_edition(text, text, text, text, date, date, jsonb, integer, integer, numeric) from public, anon, authenticated;
revoke all on function public.channel_videos_needing_discovery(integer) from public, anon, authenticated;
revoke all on function public.rebuild_teams() from public, anon, authenticated;
revoke all on function public.compute_catalog_health() from public, anon, authenticated;
revoke all on function public.compute_enrichment_progress() from public, anon, authenticated;
revoke all on function public.compute_get_source_coverage() from public, anon, authenticated;

-- For the command center: nobody signed out has a use for them.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname in ('admin_list_watched_events', 'admin_set_watched_event_approval',
        'admin_set_watched_event_enabled', 'enrichment_progress', 'catalog_distributions',
        'find_duplicate_heroes', 'get_pending_build_ids')
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end $$;

-- The only admin_ function that never asked who was calling.
create or replace function public.admin_events_health()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $function$
begin
  if not exists (select 1 from public.user_profiles where id = auth.uid() and is_admin) then
    raise exception 'not authorized';
  end if;
  return (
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
  )
  );
end;
$function$;
revoke all on function public.admin_events_health() from public, anon;
grant execute on function public.admin_events_health() to authenticated, service_role;

-- Posting again used to put a take an admin had hidden back on show.
create or replace function public.post_take(p_a text, p_b text, p_picked text, p_body text)
returns json language plpgsql security definer set search_path to 'public' as $function$
declare
  v_uid  uuid := auth.uid();
  v_lo   text := least(p_a, p_b);
  v_hi   text := greatest(p_a, p_b);
  v_body text := regexp_replace(trim(p_body), '[\x00-\x1f\x7f]', ' ', 'g');
  v_row  public.matchup_takes;
begin
  if v_uid is null then raise exception 'not authenticated'; end if;
  if p_picked is distinct from p_a and p_picked is distinct from p_b then
    raise exception 'pick must be one of the two heroes';
  end if;
  if char_length(v_body) < 3 or char_length(v_body) > 280 then
    raise exception 'take must be 3-280 characters';
  end if;
  if (select count(*) from public.matchup_takes
      where user_id = v_uid and created_at > now() - interval '1 day') >= 20 then
    raise exception 'rate limited';
  end if;
  insert into public.matchup_takes (hero_a_id, hero_b_id, user_id, picked_id, body)
  values (v_lo, v_hi, v_uid, p_picked, v_body)
  -- status is left alone: only an admin changes it.
  on conflict (hero_a_id, hero_b_id, user_id)
    do update set picked_id = excluded.picked_id, body = excluded.body,
                  created_at = now(), agree_count = 0
  returning * into v_row;
  -- Re-posting resets agreements (it is a different take now). On a fresh
  -- insert this deletes zero rows, so it is safe to run unconditionally.
  delete from public.take_agreements where take_id = v_row.id;
  return row_to_json(v_row);
end;
$function$;

-- 3. Visits and errors --------------------------------------------------------
-- Anyone may record one, but only as themselves or as nobody.

drop policy if exists page_views_insert on public.page_views;
create policy page_views_insert on public.page_views for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));
drop policy if exists client_errors_insert on public.client_errors;
create policy client_errors_insert on public.client_errors for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));

-- 4. Tables -------------------------------------------------------------------
-- Row rules were the only lock: most tables also granted every write, truncate
-- included, to signed-out visitors. Now a write needs a grant and a rule.

revoke insert, update, delete, truncate, references, trigger
  on all tables in schema public from anon;
grant insert on public.page_views, public.client_errors, public.session_attribution to anon;
grant insert (session_id) on public.visitor_signals to anon;

revoke truncate, references, trigger on all tables in schema public from authenticated;
do $$
declare t record; c record;
begin
  for t in select oid, oid::regclass as name from pg_class
            where relnamespace = 'public'::regnamespace and relkind in ('r', 'p', 'v', 'm')
  loop
    for c in select * from (values ('insert', 'a'), ('update', 'w'), ('delete', 'd')) x(cmd, code)
    loop
      if not exists (
        select 1 from pg_policy p where p.polrelid = t.oid and p.polcmd in (c.code::"char", '*')
          and (0 = any(p.polroles) or 'authenticated'::regrole = any(p.polroles))
      ) then
        execute format('revoke %s on %s from authenticated', c.cmd, t.name);
      end if;
    end loop;
  end loop;
end $$;

-- 5. From now on --------------------------------------------------------------
-- A new table or function starts closed. Say who may use it in its migration.

alter default privileges for role postgres in schema public
  revoke insert, update, delete, truncate, references, trigger on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated;
alter default privileges for role postgres revoke execute on functions from public;

-- 6. Uploaded pictures --------------------------------------------------------
-- Any type and any size was accepted, on a public address.

update storage.buckets
  set file_size_limit = 10485760, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
  where id = 'user-media';
-- Replacing a picture reads the old one first.
drop policy if exists "Users can read their own media" on storage.objects;
create policy "Users can read their own media" on storage.objects for select to authenticated
  using (bucket_id = 'user-media' and (storage.foldername(name))[1] = (select auth.uid())::text);
