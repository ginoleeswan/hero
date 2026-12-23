// A film, a series or a game, and everybody in it, as its page needs it. The name and the
// poster can be there before the rest, when it was opened from somewhere that had them.
import { useMemo } from 'react';
import { extractProviders, titleExtras } from '../lib/db/titles';
import { MOST_A_SIDE } from '../lib/film/opening';
import { leadsOf, partsOf, rivalsIn, sidesOf } from '../lib/film/people';
import { answerOf, creditsOf, factsOf, lineOf, seriesName } from '../lib/film/words';
import {
  useCollectionTitles,
  useRecommendedTitles,
  useTitle,
  useTitleHeroes,
} from '../lib/query/titleQueries';

export function useTitlePage(id: string | undefined) {
  const query = useTitle(id);
  const film = id ? query.data : null;
  const real = film && !query.isPlaceholderData ? film : undefined;
  const heroesQuery = useTitleHeroes(id);
  const more = useRecommendedTitles(real);
  const series = useCollectionTitles(real);
  // Whatever could not be found out is left off, rather than waited for.
  const heroes = heroesQuery.isError ? NONE : heroesQuery.data;

  const people = useMemo(() => {
    if (!real || !heroes) return null;
    const parts = partsOf(heroes, real.cast ?? []);
    return {
      ...parts,
      sides: sidesOf(parts.known, MOST_A_SIDE),
      rivals: rivalsIn(parts.known),
      leads: leadsOf(parts.known, 8),
    };
  }, [real, heroes]);

  const words = useMemo(() => {
    if (!film) return null;
    const watch = extractProviders(film.watchProviders);
    const extras = titleExtras(film);
    return {
      ...lineOf(film),
      facts: factsOf(film),
      credits: creditsOf(film),
      watch,
      answer: answerOf(watch.providers),
      reviews: extras.reviews ?? [],
      votes: extras.voteCount ?? null,
      ids: extras.externalIds ?? null,
      series: extras.collection ? seriesName(extras.collection.name) : null,
      // Games are not on TMDB.
      tmdb:
        film.mediaType === 'game'
          ? null
          : `https://www.themoviedb.org/${film.mediaType === 'tv' ? 'tv' : 'movie'}/${film.externalId}`,
    };
  }, [film]);

  return {
    /** Undefined while there is nothing to show at all, and null when there is no such film. */
    film,
    /** All of it, and not only what it was opened from. */
    whole: real !== undefined,
    failed: query.isError,
    retry: query.refetch,
    people,
    words,
    more: more.data ?? NOTHING,
    series: series.data ?? NOTHING,
  };
}

const NONE: never[] = [];
const NOTHING: never[] = [];
export type TitlePage = ReturnType<typeof useTitlePage>;
