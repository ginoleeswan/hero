-- Who is in whose story. A ComicVine biography links everybody it mentions by their exact id
-- (4005-<comicvine_id>), which is a surer sign of who matters to somebody than any list of names.
-- One small row for each biography, the most mentioned first. Only the nightly rebuild reads it.
create table if not exists public.hero_mentions (
  hero_id text primary key references public.heroes(id) on delete cascade,
  cv      integer[]  not null,
  n       smallint[] not null
);
alter table public.hero_mentions enable row level security;
revoke all on public.hero_mentions from anon, authenticated;

create or replace function public.hero_mentions_in(p_text text, out cv integer[], out n smallint[])
language sql immutable parallel safe
set search_path to ''
as $$
  select array_agg(x.cv order by x.n desc, x.cv), array_agg(x.n order by x.n desc, x.cv)
  from (
    select (m.g)[1]::integer as cv, least(count(*), 99)::smallint as n
    from regexp_matches(coalesce(p_text, ''), '4005-([0-9]{1,8})', 'g') as m(g)
    group by 1
    order by 2 desc, 1
    limit 160
  ) x
$$;
revoke all on function public.hero_mentions_in(text) from public, anon, authenticated;

create or replace function public.note_hero_mentions()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  m record;
begin
  if tg_op = 'UPDATE' and new.description is not distinct from old.description then
    return null;
  end if;
  select * into m from public.hero_mentions_in(new.description);
  if m.cv is null then
    delete from public.hero_mentions where hero_id = new.id;
  else
    insert into public.hero_mentions (hero_id, cv, n) values (new.id, m.cv, m.n)
    on conflict (hero_id) do update set cv = excluded.cv, n = excluded.n;
  end if;
  return null;
end;
$$;
revoke all on function public.note_hero_mentions() from public, anon, authenticated;

drop trigger if exists trg_note_hero_mentions on public.heroes;
create trigger trg_note_hero_mentions
after insert or update of description on public.heroes
for each row execute function public.note_hero_mentions();

-- Everybody who already had a biography. On the live database this was run by hand, a third of
-- them at a time.
insert into public.hero_mentions (hero_id, cv, n)
select h.id, m.cv, m.n
from public.heroes h
cross join lateral public.hero_mentions_in(h.description) m
where h.description is not null and m.cv is not null
on conflict (hero_id) do nothing;
