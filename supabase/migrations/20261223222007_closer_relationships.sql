-- Taken back by 20261223222758: run by hand, this took the live site down for two minutes.
-- Kept because the database has it. relate_a_few_at_a_time is the one that is used.
--
-- Who somebody knows, closest first.
--
-- It was the names in their own list and nothing else, sorted by how many comics the OTHER person
-- had been in, and that list stops at a hundred. Batman had no Riddler, no Two-Face and no Ra's al
-- Ghul, all of whom name him. Now a tie counts whichever of the two says it, people linked in each
-- other's biographies or cast in the same film are "story", and the nearest come first.

create or replace function public.name_key(p text)
returns text language sql immutable parallel safe
set search_path to ''
as $$
  select nullif(regexp_replace(replace(replace(lower(p), 'mister', 'mr'), 'doctor', 'dr'),
                               '[^a-z0-9]+', '', 'g'), '')
$$;
revoke all on function public.name_key(text) from public, anon, authenticated;

create or replace function public.rebuild_hero_relationships()
returns void
language plpgsql
set search_path to 'public'
as $function$
begin
  -- An enrichment run or a merge can call this too, and only one of them can be at it.
  perform pg_advisory_xact_lock(hashtext('rebuild_hero_relationships'));

  -- Twice in one transaction is allowed, so clear up after the first.
  drop table if exists pg_temp.who, pg_temp.said, pg_temp.called, pg_temp.named, pg_temp.links,
    pg_temp.near, pg_temp.next_relationships;

  -- Everybody, without the heavy parts of them.
  create temp table who on commit drop as
  select id, name, publisher, franchise, alignment, comicvine_id,
         coalesce(fame_score, 0)::integer as fame, coalesce(issue_count, 0) as issues,
         name_key(name) as k, name_key(full_name) as fk
  from heroes;
  create unique index on pg_temp.who (id);
  create index on pg_temp.who (name);
  analyze pg_temp.who;

  -- What each of them says, and who that is. A name nobody has is looked for without its
  -- punctuation, then as a real name (Dick Grayson), then without what is in brackets.
  create temp table said on commit drop as
  select distinct h.id as a, k.kind, nm
  from heroes h
  cross join (values ('enemy'), ('ally')) as k(kind)
  cross join lateral unnest(case when k.kind = 'ally' then h.friends else h.enemies end) as nm;

  create temp table called on commit drop as
  with names as (select distinct nm from pg_temp.said),
  exact as (select n.nm, w.id from names n join pg_temp.who w on w.name = n.nm),
  rest as (select nm, name_key(nm) as k, name_key(regexp_replace(nm, '\s*\([^)]*\)\s*$', '')) as short
           from names where nm not in (select nm from exact)),
  near as (select r.nm, w.id from rest r join pg_temp.who w on w.k = r.k),
  real as (select r.nm, w.id from rest r join pg_temp.who w on w.fk = r.k
           where length(r.k) >= 6 and r.nm not in (select nm from near)),
  plain as (select r.nm, w.id from rest r join pg_temp.who w on w.k = r.short
            where r.nm not in (select nm from near) and r.nm not in (select nm from real))
  select * from exact union select * from near union select * from real union select * from plain;
  analyze pg_temp.called;

  -- Of two with the same name, the one from the same world.
  create temp table named on commit drop as
  select distinct on (s.a, s.kind, s.nm) s.a, c.id as b, s.kind
  from pg_temp.said s
  join pg_temp.called c on c.nm = s.nm and c.id <> s.a
  join pg_temp.who x on x.id = s.a
  join pg_temp.who y on y.id = c.id
  where x.fame >= 5 or y.fame >= 5
  order by s.a, s.kind, s.nm, (y.publisher is not distinct from x.publisher) desc, y.issues desc, y.id;

  -- Who is in whose biography, and how much of it is about them.
  create temp table links on commit drop as
  select hm.hero_id as a, w.id as b, x.n,
         (x.n::real / sum(x.n) over (partition by hm.hero_id))::real as share
  from hero_mentions hm
  cross join lateral unnest(hm.cv, hm.n) as x(cv, n)
  join pg_temp.who w on w.comicvine_id = x.cv::text and w.id <> hm.hero_id;

  -- Every two people there is anything to say about, once from each side.
  create temp table near on commit drop as
  select p.a, p.b, sum(p.foe) as foe, sum(p.pal) as pal, max(p.by_a) + max(p.by_b) as sides,
         sum(p.shared) as shared, sum(p.mo) as mo, sum(p.mi) as mi, max(p.share) as share,
         max(p.seen) as seen
  from (
    select a, b, (kind = 'enemy')::integer as foe, (kind = 'ally')::integer as pal,
           1 as by_a, 0 as by_b, 0 as shared, 0 as mo, 0 as mi, 0::real as share, 0 as seen
    from (select distinct a, b, kind from pg_temp.named) q
    union all
    select b, a, (kind = 'enemy')::integer, (kind = 'ally')::integer, 0, 1, 0, 0, 0, 0, 0
    from (select distinct a, b, kind from pg_temp.named) q
    union all
    select a, b, 0, 0, 0, 0, 0, n, 0, 0, 0 from pg_temp.links
    union all
    select b, a, 0, 0, 0, 0, 0, 0, n, share, 0 from pg_temp.links
    union all
    -- Anybody sharing a team, from each team's thirty best known.
    select s.id, o.id, 0, 0, 0, 0, 1, 0, 0, 0, 0
    from (select distinct h.id, t.team from heroes h cross join lateral unnest(h.teams) as t(team)) s
    join (
      select team, id from (
        select t.team, h.id,
               row_number() over (partition by t.team
                                  order by h.fame_score desc nulls last, h.issue_count desc nulls last, h.id) as rn
        from heroes h cross join lateral unnest(h.teams) as t(team)
      ) r where rn <= 30
    ) o on o.team = s.team and o.id <> s.id
    union all
    -- In the same film, show or game, from the same world.
    select m1.hero_id, m2.hero_id, 0, 0, 0, 0, 0, 0, 0, 0, 1
    from hero_media_appearances m1
    join hero_media_appearances m2 on m2.title_id = m1.title_id and m2.hero_id <> m1.hero_id
    join pg_temp.who x on x.id = m1.hero_id
    join pg_temp.who y on y.id = m2.hero_id
     and (y.publisher = x.publisher or y.franchise = x.franchise)
    where x.fame >= 5 or y.fame >= 5
  ) p
  group by p.a, p.b;

  create temp table next_relationships (
    hero_id        text    not null,
    related_id     text    not null,
    kind           text    not null,
    source         text    not null,
    rank           integer,
    cross_universe boolean not null
  ) on commit drop;

  insert into pg_temp.next_relationships (hero_id, related_id, kind, source, rank, cross_universe)
  with scored as (
    select n.a, n.b, n.foe, n.pal, n.shared, n.mo, n.mi, n.share, n.seen, x.fame as fame,
           ((y.publisher is not distinct from x.publisher) or coalesce(y.franchise = x.franchise, false)) as own,
           -- Both sides at once is common, and one of them is truer. Good against bad is a fight;
           -- two heroes who once fell out are not enemies.
           n.foe + case when n.foe > 0 and (x.alignment, y.alignment) in (('good', 'bad'), ('bad', 'good'))
                        then 2.5 else 0 end as against,
           n.pal + case when x.alignment = 'good' and y.alignment = 'good' then 1 else 0 end
                 + least(n.shared, 2) * 0.5 as beside,
           case when n.sides = 2 then 2 else 0 end
             + 1.6 * ln(1 + n.mo) + 1.2 * ln(1 + n.mi) + 1.5 * least(1, n.share * 2.5)
             + least(n.shared, 4) * 0.35 + y.fame / 100.0 * 3 as score
    from pg_temp.near n
    join pg_temp.who x on x.id = n.a
    join pg_temp.who y on y.id = n.b
    where x.fame >= 5 or y.fame >= 5
  ),
  sided as (
    select *, case when foe > 0 and against > beside then 'enemy' when pal > 0 then 'ally' end as tie
    from scored
  ),
  kinds as (
    select a, b, own, fame, score, tie as kind from sided where tie is not null
    union all
    select a, b, own, fame, score, 'teammate' from sided where shared > 0 and tie is distinct from 'enemy'
    union all
    select a, b, own, fame, score, 'story' from sided s
    where tie is null and shared = 0
      and (foe > 0 or mo > 0 or seen > 0 or (mi > 0 and share >= 0.2))
      and not exists (select 1 from hero_relatives r where r.hero_id = s.a and r.related_hero_id = s.b)
      and not exists (select 1 from hero_relatives r where r.hero_id = s.b and r.related_hero_id = s.a)
  ),
  ranked as (
    select *, row_number() over (partition by a, kind order by score + own::integer * 3 desc, b) as rank
    from kinds
  )
  select a, b, kind, 'comicvine', rank, not own
  from ranked
  -- The people anybody looks up have room for everybody. The database has none to spare.
  where rank <= case when fame >= 5
                     then case kind when 'teammate' then 36 when 'story' then 24 else 64 end
                     else case kind when 'teammate' then 10 when 'story' then 8 else 16 end end;

  -- After the bulk of it, so the rows above go in without index upkeep.
  create unique index on pg_temp.next_relationships (hero_id, kind, related_id);

  -- Curated headline rivalries, both ways round, above anything worked out.
  insert into pg_temp.next_relationships (hero_id, related_id, kind, source, rank, cross_universe)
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
  pairs(src, dst) as (
    select a, b from curated
    union
    select b, a from curated
  ),
  resolved as (
    select distinct on (p.src, p.dst)
      ha.id as hero_id, hb.id as related_id,
      (hb.publisher is distinct from ha.publisher) as cross_universe
    from pairs p
    join lateral (
      select id, publisher from heroes where name = p.src
      order by issue_count desc nulls last, id limit 1
    ) ha on true
    join lateral (
      select id, publisher from heroes where name = p.dst
      order by issue_count desc nulls last, id limit 1
    ) hb on true
  )
  select hero_id, related_id, 'enemy', 'curated', 0, cross_universe
  from resolved
  where hero_id <> related_id
  on conflict (hero_id, kind, related_id)
    do update set source = 'curated', rank = 0;

  analyze pg_temp.next_relationships;

  -- Only what differs. A row that has not changed is not written, or even locked.
  merge into public.hero_relationships cur
  using pg_temp.next_relationships nxt
     on cur.hero_id = nxt.hero_id and cur.kind = nxt.kind and cur.related_id = nxt.related_id
  when matched and (cur.source, cur.rank, cur.cross_universe)
                     is distinct from (nxt.source, nxt.rank, nxt.cross_universe) then
    update set source = nxt.source, rank = nxt.rank, cross_universe = nxt.cross_universe
  when not matched then
    insert (hero_id, related_id, kind, source, rank, cross_universe)
    values (nxt.hero_id, nxt.related_id, nxt.kind, nxt.source, nxt.rank, nxt.cross_universe)
  when not matched by source then
    delete;
end;
$function$;

-- Somebody whose own world has hardly anybody in it is shown the others they have met.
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
  where not p_same_universe or not r.cross_universe or r.source = 'curated' or r.own < 8
  order by r.rank asc nulls last
  limit p_limit;
$$;

-- "In the same story" is not a friend, and the web draws everybody it does not know as one.
do $$
declare
  def text := pg_get_functiondef('public.get_hero_neighborhood'::regproc);
  was constant text := 'r.source is distinct from ''curated''';
begin
  if position('r.kind <> ''story''' in def) = 0 then
    execute replace(def, was, was || ' and r.kind <> ''story''');
  end if;
end;
$$;

-- 38 MB to sort sixty rows, which the key already finds.
drop index if exists public.hero_relationships_lookup;
