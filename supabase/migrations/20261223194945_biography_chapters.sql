-- What the chapters of somebody's biography are called, and how many words are in each.
--
-- The biography itself is up to 400 KB of HTML and is only ever sent to the screen that shows
-- it. The character page wants its contents, which is about 600 bytes. Read-only.
create or replace function public.biography_chapters(p_hero_id text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('title', title, 'words', words) order by n), '[]'::jsonb)
  from (
    select
      n,
      -- Whatever comes before the first heading has no title.
      case when n > 1 then
        btrim(regexp_replace(substr(split_part(part, '</h2>', 1), strpos(part, '>') + 1), '<[^>]+>', '', 'g'))
      end as title,
      regexp_count(
        regexp_replace(
          case when n > 1 then substr(part, strpos(part, '</h2>') + 5) else part end,
          '<[^>]+>', ' ', 'g'
        ),
        '\S+'
      ) as words
    from public.heroes h,
      unnest(string_to_array(h.description, '<h2')) with ordinality as parts(part, n)
    where h.id = p_hero_id
  ) chapters;
$$;

revoke all on function public.biography_chapters(text) from public;
grant execute on function public.biography_chapters(text) to anon, authenticated, service_role;

comment on function public.biography_chapters(text) is
  'Titles and word counts of the chapters of a character''s biography, in order. For the character page, which shows them without fetching the biography.';
