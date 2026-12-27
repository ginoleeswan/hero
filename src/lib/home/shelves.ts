// What there is to watch and to read at the moment, as one set of shelves to pick from. There
// were four rows of it, one under another.
import type { NewComic } from '../db/comics';
import { mergeTrendingTitles, trendingBadge, type TrendingTitle } from '../db/trending';

export type ShelfKey = 'cinema' | 'home' | 'soon' | 'comics';

export interface Tile {
  id: string;
  title: string;
  picture: string | null;
  /** Where it is, or when it will be. */
  note: string | null;
}

export interface Shelf {
  key: ShelfKey;
  label: string;
  tiles: Tile[];
}

/** How long anything stays in cinemas for, when nobody has said that it is anywhere else. */
const RUN = 75 * 86_400_000;
/** One film on its own is not a shelf. */
const LEAST = 2;

const day = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }); // prettier-ignore

const film = (t: TrendingTitle, now: number): Tile => ({
  id: t.id,
  title: t.title,
  picture: t.poster_url,
  note: trendingBadge(t, now)?.label ?? null,
});

const ahead = (t: TrendingTitle, now: number) =>
  !!t.release_date && Date.parse(`${t.release_date}T00:00:00Z`) > now;

export function outNow(
  from: {
    onScreen: TrendingTitle[];
    streaming: TrendingTitle[];
    comingSoon: TrendingTitle[];
    trending: TrendingTitle[];
    comics: NewComic[];
  },
  now = Date.now(),
): Shelf[] {
  const most = 14;
  // A film is on the shelf for where it is, and not for which list it came to us in.
  const all = mergeTrendingTitles(
    [...from.onScreen, ...from.trending],
    from.comingSoon,
    from.streaming,
    99,
  );
  const soon = all.filter((t) => ahead(t, now));
  const home = all.filter((t) => !ahead(t, now) && t.provider);
  const cinema = all.filter(
    (t) =>
      t.media_type === 'film' &&
      !/podcast/i.test(t.title) &&
      !t.provider &&
      !!t.release_date &&
      !ahead(t, now) &&
      now - Date.parse(`${t.release_date}T00:00:00Z`) < RUN,
  );
  const byDate = (a: TrendingTitle, b: TrendingTitle) =>
    (a.release_date ?? '').localeCompare(b.release_date ?? '');
  const shelves: Shelf[] = [
    {
      key: 'cinema',
      label: 'In cinemas',
      tiles: cinema.map((t) => ({ ...film(t, now), note: `Since ${day(t.release_date!)}` })),
    },
    { key: 'home', label: 'Streaming', tiles: home.map((t) => film(t, now)) },
    { key: 'soon', label: 'Coming soon', tiles: [...soon].sort(byDate).map((t) => film(t, now)) },
    {
      key: 'comics',
      label: 'New comics',
      tiles: from.comics.map((c) => ({
        id: c.id,
        title: [c.volumeName, c.issueNumber && `#${c.issueNumber}`].filter(Boolean).join(' '),
        picture: c.coverUrl,
        note: c.storeDate ? day(c.storeDate) : null,
      })),
    },
  ];
  return shelves
    .filter((s) => s.tiles.length >= LEAST)
    .map((s) => ({ ...s, tiles: s.tiles.slice(0, most) }));
}
