-- Who somebody knows, closest first, worked out a few hundred people at a time.
--
-- It was the names in their own list and nothing else, sorted by how many comics the OTHER person
-- had been in, and that list stops at a hundred: Batman had no Riddler, no Two-Face and no Ra's al
-- Ghul, all of whom name him. Now a tie counts whichever of the two says it, a name nobody has is
-- looked for as a real name, people in each other's biographies or in the same film are "story",
-- and the nearest come first.
--
-- closer_relationships did that in one go and took the site down. This does one small step every
-- ten seconds: 54 of them, about nine minutes, none over a second or so, each committed by itself.
-- Everything that called rebuild_hero_relationships() still does, and it sets this going.
create schema if not exists relating;
revoke all on schema relating from public;

create or replace function relating.set_out() returns void
language plpgsql set search_path to 'relating', 'public' as $function$
begin
  drop table if exists relating.who, relating.member, relating.best, relating.named, relating.links, relating.headline;
  -- By number, best known first, so that everything after this is small.
  create unlogged table relating.who as
  select row_number() over (order by fame_score desc nulls last, issue_count desc nulls last, id)::integer as n,
         id, name, publisher, franchise, alignment, comicvine_id as cv,
         coalesce(fame_score, 0)::integer as fame, coalesce(issue_count, 0) as issues,
         name_key(name) as k, name_key(full_name) as fk
  from public.heroes;
  create unique index on relating.who (n);
  create unique index on relating.who (id);
  analyze relating.who;

  create unlogged table relating.member as
  select distinct w.n, dense_rank() over (order by t.team)::integer as team
  from public.heroes h join relating.who w on w.id = h.id
  cross join lateral unnest(h.teams) as t(team);
  create index on relating.member (n);
  -- From each team's thirty best known, or a team of five hundred is everybody's.
  create unlogged table relating.best as
  select team, n from (
    select team, n, row_number() over (partition by team order by n) as rn from relating.member
  ) r where rn <= 30;
  create index on relating.best (team);
  analyze relating.member; analyze relating.best;
end $function$;

create or replace function relating.name_names() returns void
language plpgsql set search_path to 'relating', 'public' as $function$
begin
  drop table if exists relating.named, relating.called;
  -- A name nobody has is looked for without its punctuation, then as a real name (Dick
  -- Grayson), then without what is in brackets.
  create unlogged table relating.called as
  with names as (select distinct nm from public.heroes h cross join lateral unnest(h.friends || h.enemies) as nm),
  exact as (select x.nm, w.n from names x join relating.who w on w.name = x.nm),
  rest as (select nm, name_key(nm) as k, name_key(regexp_replace(nm, '\s*\([^)]*\)\s*$', '')) as short
           from names x where not exists (select 1 from exact e where e.nm = x.nm)),
  near as (select r.nm, w.n from rest r join relating.who w on w.k = r.k),
  real as (select r.nm, w.n from rest r join relating.who w on w.fk = r.k
           where length(r.k) >= 6 and not exists (select 1 from near e where e.nm = r.nm)),
  plain as (select r.nm, w.n from rest r join relating.who w on w.k = r.short
            where not exists (select 1 from near e where e.nm = r.nm)
              and not exists (select 1 from real e where e.nm = r.nm))
  select * from exact union select * from near union select * from real union select * from plain;
  create index on relating.called (nm);
  analyze relating.called;

  create unlogged table relating.named as
  select distinct a, b, foe from (
    -- Of two with the same name, the one from the same world.
    select distinct on (x.n, k.foe, said) x.n as a, y.n as b, k.foe
    from public.heroes h
    join relating.who x on x.id = h.id
    cross join (values (true), (false)) as k(foe)
    cross join lateral unnest(case when k.foe then h.enemies else h.friends end) as said
    join relating.called c on c.nm = said and c.n <> x.n
    join relating.who y on y.n = c.n
    where x.fame >= 5 or y.fame >= 5
    order by x.n, k.foe, said, (y.publisher is not distinct from x.publisher) desc, y.issues desc, y.n
  ) q;
  drop table relating.called;
  alter table relating.who add column known integer not null default 0;
  update relating.who w set known = q.c from (select b, count(*) as c from relating.named group by b) q where q.b = w.n;
  create index on relating.named (a);
  create index on relating.named (b);
  analyze relating.named;
end $function$;

create or replace function relating.read_stories() returns void
language plpgsql set search_path to 'relating', 'public' as $function$
begin
  drop table if exists relating.links, relating.headline;
  create unlogged table relating.links as
  select x.n as a, y.n as b, m.n::integer as times,
         (m.n::real / sum(m.n) over (partition by x.n))::real as share
  from public.hero_mentions hm
  join relating.who x on x.id = hm.hero_id
  cross join lateral unnest(hm.cv, hm.n) as m(cv, n)
  join relating.who y on y.cv = m.cv::text and y.n <> x.n;
  create index on relating.links (a);
  create index on relating.links (b);
  analyze relating.links;

  -- The famous ones, both ways round, above anything worked out.
  create unlogged table relating.headline as
  with curated(a, b) as (
    values
      ('Batman','Superman'),('Batman','Joker'),('Batman','Bane'),
      ('Superman','Magneto'),('Superman','Captain America'),
      ('Joker','Captain America'),
      ('Spider-Man','Green Goblin'),('Spider-Man','Venom'),('Spider-Man','Wolverine'),
      ('Iron Man','Doctor Doom'),('Iron Man','Wolverine'),('Iron Man','Hulk'),
      ('Captain America','Magneto'),('Captain America','Doctor Doom'),
      ('Wolverine','Hulk'),('Wolverine','Sabretooth'),
      ('Hulk','Thor'),('Thor','Magneto'),('Thor','Loki'),
      ('Loki','Iron Man'),('Magneto','Cyclops'),
      ('Wonder Woman','Batman'),('Wonder Woman','Superman'),
      ('Doctor Strange','Doctor Doom'),('Doctor Strange','Loki'),
      ('Darth Vader','Superman'),('Darth Vader','Captain America'),
      ('Cyclops','Mystique'),('Mystique','Wolverine'),('Storm','Magneto')
  ),
  pairs(a, b) as (select a, b from curated union select b, a from curated)
  select distinct on (p.a, p.b) x.n as a, y.n as b
  from pairs p join relating.who x on x.name = p.a join relating.who y on y.name = p.b and y.n <> x.n
  order by p.a, p.b, x.issues desc, x.id, y.issues desc, y.id;
end $function$;

create or replace function relating.relate(p_from integer, p_to integer) returns integer
language plpgsql set search_path to 'relating', 'public' as $function$
declare changed integer := 0; more integer;
begin
  drop table if exists pg_temp.nxt;
  create temp table nxt on commit drop as
  with p as (
    select a, b, foe::integer as foe, (not foe)::integer as pal, 1 as by_a, 0 as by_b, 0 as shared,
           0 as mo, 0 as mi, 0::real as share, 0 as seen
    from relating.named where a between p_from and p_to
    union all
    select b, a, foe::integer, (not foe)::integer, 0, 1, 0, 0, 0, 0, 0
    from relating.named where b between p_from and p_to
    union all
    select a, b, 0, 0, 0, 0, 0, times, 0, 0, 0 from relating.links where a between p_from and p_to
    union all
    select b, a, 0, 0, 0, 0, 0, 0, times, share, 0 from relating.links where b between p_from and p_to
    union all
    select m.n, o.n, 0, 0, 0, 0, count(*)::integer, 0, 0, 0, 0
    from relating.member m join relating.best o on o.team = m.team and o.n <> m.n
    where m.n between p_from and p_to
    group by 1, 2
    union all
    -- In the same film, show or game, from the same world.
    select x.n, y.n, 0, 0, 0, 0, 0, 0, 0, 0, count(*)::integer
    from relating.who x
    join public.hero_media_appearances m1 on m1.hero_id = x.id
    join public.hero_media_appearances m2 on m2.title_id = m1.title_id and m2.hero_id <> m1.hero_id
    join relating.who y on y.id = m2.hero_id and (y.publisher = x.publisher or y.franchise = x.franchise)
    where x.n between p_from and p_to
      -- Everybody there is was in Space Jam.
      and (select count(*) from (select 1 from public.hero_media_appearances c where c.title_id = m1.title_id limit 31) c) <= 30
    group by 1, 2
  ),
  near as (
    select a, b, sum(foe) as foe, sum(pal) as pal, max(by_a) + max(by_b) as sides,
           sum(shared) as shared, sum(mo) as mo, sum(mi) as mi, max(share) as share, max(seen) as seen
    from p group by a, b
  ),
  scored as (
    select n.*, x.fame, y.fame as theirs, x.id as aid, y.id as bid,
           ((y.publisher is not distinct from x.publisher) or coalesce(y.franchise = x.franchise, false)) as own,
           -- Both at once is common, and one of them is truer. Good against bad is a fight; two
           -- heroes who once fell out are not enemies.
           n.foe + case when n.foe > 0 and (x.alignment, y.alignment) in (('good', 'bad'), ('bad', 'good'))
                        then 2.5 else 0 end as against,
           n.pal + case when x.alignment = 'good' and y.alignment = 'good' then 1 else 0 end
                 + least(n.shared, 2) * 0.5 as beside,
           case when n.sides = 2 then 2 else 0 end
             + 1.6 * ln(1 + n.mo) + 1.2 * ln(1 + n.mi) + 3 * least(1, n.share * 3)
             + least(n.shared, 4) * 0.35 + 0.8 * ln(1 + n.seen) + y.fame / 100.0 * 3
             -- Whoever is everybody's enemy is not much of one.
             + 6 / ln(6 + y.known) as score
    from near n join relating.who x on x.n = n.a join relating.who y on y.n = n.b
    where x.fame >= 5 or y.fame >= 5
  ),
  sided as (
    select *, case when foe > 0 and against > beside then 'enemy' when pal > 0 then 'ally' end as tie from scored
  ),
  kinds as (
    select aid, bid, own, fame, score, tie as kind from sided where tie is not null
    union all
    select aid, bid, own, fame, score, 'teammate' from sided where shared > 0 and tie is null
      -- Batman was in the Green Lantern Corps for a day.
      and (fame < 5 or theirs >= 12 or shared > 1)
    union all
    select aid, bid, own, fame, score, 'story' from sided s
    where tie is null and shared = 0 and (mo > 0 or seen > 0 or (mi > 0 and share >= 0.2))
      and not exists (select 1 from public.hero_relatives r where r.hero_id = s.aid and r.related_hero_id = s.bid)
      and not exists (select 1 from public.hero_relatives r where r.hero_id = s.bid and r.related_hero_id = s.aid)
  ),
  ranked as (
    select *, row_number() over (partition by aid, kind order by score + own::integer * 3 desc, bid) as rank from kinds
  )
  select aid as hero_id, bid as related_id, kind, 'comicvine'::text as source, rank::integer as rank, not own as cross_universe
  from ranked
  -- Whoever people look up has room for everybody. The database has none to spare.
  where rank <= case when fame >= 5 then case kind when 'teammate' then 36 when 'story' then 24 else 64 end
                     else case kind when 'teammate' then 10 when 'story' then 8 else 16 end end;
  create unique index on pg_temp.nxt (hero_id, kind, related_id);

  insert into pg_temp.nxt
  select x.id, y.id, 'enemy', 'curated', 0, y.publisher is distinct from x.publisher
  from relating.headline c join relating.who x on x.n = c.a join relating.who y on y.n = c.b
  where c.a between p_from and p_to
  on conflict (hero_id, kind, related_id) do update set source = 'curated', rank = 0;
  analyze pg_temp.nxt;

  -- Only what differs. A row that has not changed is not written, or even locked.
  delete from public.hero_relationships cur using relating.who w
  where w.n between p_from and p_to and cur.hero_id = w.id
    and not exists (select 1 from pg_temp.nxt x where x.hero_id = cur.hero_id and x.kind = cur.kind and x.related_id = cur.related_id);
  get diagnostics changed = row_count;
  insert into public.hero_relationships as cur (hero_id, related_id, kind, source, rank, cross_universe)
  select x.hero_id, x.related_id, x.kind, x.source, x.rank, x.cross_universe from pg_temp.nxt x
  where not exists (select 1 from public.hero_relationships o where o.hero_id = x.hero_id and o.kind = x.kind and o.related_id = x.related_id
                      and (o.source, o.rank, o.cross_universe) is not distinct from (x.source, x.rank, x.cross_universe))
  on conflict (hero_id, kind, related_id)
    do update set source = excluded.source, rank = excluded.rank, cross_universe = excluded.cross_universe;
  get diagnostics more = row_count;
  return changed + more;
end $function$;

create table if not exists relating.run (
  only_one boolean primary key default true check (only_one),
  step integer not null default 0,
  began timestamptz not null default now(),
  next integer not null default 1,
  known integer,
  everybody integer
);

create or replace function relating.stop() returns void
language plpgsql set search_path to 'relating', 'public' as $function$
begin
  delete from relating.run;
  drop table if exists relating.who, relating.member, relating.best, relating.named, relating.called, relating.links, relating.headline;
  perform cron.unschedule(jobid) from cron.job where jobname = 'relate-heroes';
end $function$;

create or replace function relating.step() returns void
language plpgsql set search_path to 'relating', 'public' as $function$
declare r relating.run; upto integer;
begin
  select * into r from relating.run for update;
  -- One that keeps failing is not tried for ever.
  if not found or r.began < now() - interval '40 minutes' then
    perform relating.stop();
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

revoke all on all functions in schema relating from public;
revoke all on relating.run from public;

create or replace function public.rebuild_hero_relationships() returns void
language plpgsql security definer set search_path to '' as $function$
begin
  insert into relating.run default values
    on conflict (only_one) do update set step = 0, began = now(), next = 1;
  perform cron.schedule('relate-heroes', '10 seconds',
    $job$set statement_timeout to '45s'; select relating.step();$job$);
end $function$;
revoke all on function public.rebuild_hero_relationships() from public, anon, authenticated;

-- Somebody whose own world has hardly anybody in it is shown the friends and enemies they have
-- made in others. Not the teams: every dragon there is, in anything, is in "Dragons".
create or replace function public.get_related_heroes(
  p_hero_id text, p_kind text default 'enemy', p_limit integer default 60, p_same_universe boolean default false)
returns table(id text, name text, image_url text, image_md_url text, portrait_url text,
              publisher text, alignment text, rank integer, source text)
language sql stable
set search_path to 'public'
as $$
  select m.id, m.name, m.image_url, m.image_md_url, m.portrait_url, m.publisher, m.alignment, r.rank, r.source
  from (
    select r.*, count(*) filter (where not r.cross_universe) over () as own
    from public.hero_relationships r
    where r.hero_id = p_hero_id and r.kind = p_kind
  ) r
  join public.heroes m on m.id = r.related_id
  where not p_same_universe or not r.cross_universe or r.source = 'curated'
     or (r.own < 8 and r.kind in ('ally', 'enemy'))
  order by r.rank asc nulls last
  limit p_limit;
$$;

do $$
declare def text; was text;
begin
  -- Whoever is on a team with somebody and is their friend is only written down as the friend.
  def := pg_get_functiondef('public.get_team_synergy'::regproc);
  was := 'where r.kind = ''teammate''';
  if position(was in def) > 0 then
    execute replace(def, was, 'where r.kind in (''ally'', ''teammate'')');
  end if;
  -- The web is the people closest to somebody, now that how close they are is known.
  def := pg_get_functiondef('public.get_hero_neighborhood'::regproc);
  was := 'order by is_out desc, same_universe desc, fame_score desc nulls last,
                 best_rank asc nulls last, id';
  if position(was in def) = 0 then raise exception 'the web orders people some other way now'; end if;
  execute replace(def, was, 'order by is_out desc, same_universe desc, best_rank asc nulls last,
                 fame_score desc nulls last, id');
end $$;
