-- On 26 December 2026 a crawler was reading the site hard at 03:40 while this ran.
-- Nine of its steps hit their hundred second limit one after another, each started
-- again ten seconds later, and for about seven minutes pages took minutes to answer.
-- Visitors come first: it now waits while anybody else is busy, rests after a
-- failure, and after a second one leaves it until tomorrow.

-- Three others working at once, or one that has been at it for four seconds.
create or replace function relating.busy()
returns boolean
language sql volatile
set search_path to ''
as $function$
  select count(*) >= 3
      or coalesce(bool_or(query_start < clock_timestamp() - interval '4 seconds'), false)
  from pg_catalog.pg_stat_activity
  where state = 'active'
    and backend_type = 'client backend'
    and pid <> pg_backend_pid()
    and datname = current_database()
$function$;

create or replace function relating.step()
returns void
language plpgsql
set search_path to 'relating', 'public'
as $function$
declare r relating.run; upto integer; failures integer; last_failure timestamptz;
begin
  select * into r from relating.run for update;
  -- Waiting for a quiet moment is not a reason to wait all night.
  if not found or r.began < now() - interval '60 minutes' then
    perform relating.stop();
    return;
  end if;

  -- A step that fails undoes its own notes, so the count comes from the cron log.
  select count(*), max(d.end_time) into failures, last_failure
  from cron.job_run_details d
  where d.jobid = (select jobid from cron.job where jobname = 'relate-heroes')
    and d.status = 'failed' and d.start_time >= r.began;
  if failures >= 2 then
    perform relating.stop();
    return;
  end if;
  if last_failure > now() - interval '3 minutes' or relating.busy() then
    return;
  end if;

  if r.step = 0 then perform relating.set_out();
  elsif r.step = 1 then perform relating.name_names();
  elsif r.step = 2 then
    perform relating.read_stories();
    update relating.run set next = 1, everybody = (select max(n) from relating.who),
      known = (select max(n) from relating.who where fame >= 5);
  else
    -- Whoever is well known has more to work out.
    upto := least(r.everybody, case when r.next <= r.known then least(r.known, r.next + 299) else r.next + 1499 end);
    perform relating.relate(r.next, upto);
    if upto >= r.everybody then
      perform relating.stop();
      return;
    end if;
    update relating.run set next = upto + 1;
  end if;
  update relating.run set step = r.step + 1;
end $function$;

-- The longest step takes under fifty seconds on a quiet night.
create or replace function public.rebuild_hero_relationships()
returns void
language plpgsql security definer
set search_path to ''
as $function$
begin
  insert into relating.run default values
    on conflict (only_one) do update set step = 0, began = now(), next = 1;
  perform cron.schedule('relate-heroes', '10 seconds',
    $job$set statement_timeout to '75s'; select relating.step();$job$);
end $function$;
