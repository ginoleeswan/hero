-- Rebuild hero_relationships without anybody noticing.
--
-- rebuild_hero_relationships() used to TRUNCATE the live table and refill it in
-- one transaction. TRUNCATE takes an ACCESS EXCLUSIVE lock and holds it until
-- commit, and nightly_maintenance() goes on to do four more jobs in the same
-- transaction, so for two to three minutes from 03:40 UTC every reader queued
-- behind it and hit anon's 3s statement_timeout: get_relationship,
-- get_top_rivalries and get_most_feared all returned 500 and the villains
-- section and "Classic rivalry" line went missing.
--
-- Now the new edges are built in a temp table and MERGEd in, touching only the
-- rows that differ. That needs no more than a ROW EXCLUSIVE lock, which does not
-- block reads: everybody sees the old edges until the commit, then the new ones.
--
-- The queries that work the edges out are as they were, but for one thing: ties
-- on issue_count are now broken by id. Left to chance they came out in a
-- different order every night, which did not matter to a TRUNCATE and would have
-- been thousands of pointless updates to a MERGE.
--
-- Reversible: re-run the function body from 20260714075907.
create or replace function public.rebuild_hero_relationships()
 returns void
 language plpgsql
 set search_path to 'public'
as $function$
begin
  -- TRUNCATE's lock used to keep two rebuilds apart (an enrichment run or a merge
  -- can call this too). Nothing else does now.
  perform pg_advisory_xact_lock(hashtext('rebuild_hero_relationships'));

  -- Twice in one transaction is allowed, so clear up after the first.
  drop table if exists pg_temp.next_relationships;
  create temp table next_relationships (
    hero_id        text    not null,
    related_id     text    not null,
    kind           text    not null,
    source         text    not null,
    rank           integer,
    cross_universe boolean not null
  ) on commit drop;

  -- Enemies / allies — resolved by name; keep the edge if either side is fame >= 5.
  insert into pg_temp.next_relationships (hero_id, related_id, kind, source, rank, cross_universe)
  select hero_id, related_id, kind, 'comicvine', rank, cross_universe
  from (
    select hero_id, related_id, kind, cross_universe,
           row_number() over (partition by hero_id, kind
                              order by issue_count desc nulls last, related_id) as rank
    from (
      select distinct on (h.id, k.kind, nm.nm_name)
        h.id as hero_id, m.id as related_id, k.kind, m.issue_count,
        (m.publisher is distinct from h.publisher) as cross_universe
      from public.heroes h
      cross join (values ('enemy'), ('ally')) as k(kind)
      cross join lateral unnest(
        case when k.kind = 'ally' then h.friends else h.enemies end
      ) as nm(nm_name)
      join public.heroes m on m.name = nm.nm_name and m.id <> h.id
      where h.fame_score >= 5 or m.fame_score >= 5
      order by h.id, k.kind, nm.nm_name, m.issue_count desc nulls last, m.id
    ) resolved
  ) ranked
  where rank <= 60;

  -- Teammates — anybody sharing a team, from each team's thirty best known.
  insert into pg_temp.next_relationships (hero_id, related_id, kind, source, rank, cross_universe)
  with team_obj as (
    select team, hero_id, issue_count, publisher, fame
    from (
      select t.team, h.id as hero_id, h.issue_count, h.publisher, h.fame_score as fame,
             row_number() over (partition by t.team
                                order by h.issue_count desc nulls last, h.id) as rn
      from public.heroes h
      cross join lateral unnest(h.teams) as t(team)
      where h.teams is not null and array_length(h.teams, 1) > 0
    ) r
    where rn <= 30
  ),
  subj as (
    select h.id as hero_id, h.publisher, h.fame_score as fame, t.team
    from public.heroes h
    cross join lateral unnest(h.teams) as t(team)
    where h.teams is not null and array_length(h.teams, 1) > 0
  ),
  ranked as (
    select hero_id, related_id, cross_universe,
           row_number() over (partition by hero_id
                              order by issue_count desc nulls last, related_id) as rank
    from (
      select distinct on (s.hero_id, o.hero_id)
        s.hero_id, o.hero_id as related_id, o.issue_count,
        (o.publisher is distinct from s.publisher) as cross_universe
      from subj s
      join team_obj o on o.team = s.team and o.hero_id <> s.hero_id
                     and (s.fame >= 5 or o.fame >= 5)
      order by s.hero_id, o.hero_id, o.issue_count desc nulls last
    ) resolved
  )
  select hero_id, related_id, 'teammate', 'comicvine', rank, cross_universe
  from ranked
  where rank <= 30;

  -- After the bulk of it, so the rows above go in without index upkeep.
  create unique index on pg_temp.next_relationships (hero_id, kind, related_id);

  -- Curated headline rivalries, both ways round, above anything resolved by name.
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
      select id, publisher from public.heroes where name = p.src
      order by issue_count desc nulls last, id limit 1
    ) ha on true
    join lateral (
      select id, publisher from public.heroes where name = p.dst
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
