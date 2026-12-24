// Who was on the throne, from the first of them, and for how long.
import { nodeDates, parseYear, type LifeDates } from './lifespan';

export interface Reign {
  id: string;
  said: string;
  from: number;
  /** None for whoever nobody says the end of. */
  years: number | null;
}

export function reignsOf(people: (LifeDates & { id: string })[]): Reign[] {
  return people
    .flatMap((p): Reign[] => {
      const [from, to] = [parseYear(p.reign_start), parseYear(p.reign_end)];
      const said = nodeDates({ reign_start: p.reign_start, reign_end: p.reign_end });
      return from === null || !said ? [] : [{ id: p.id, said, from, years: to === null || to < from ? null : to - from }]; // prettier-ignore
    })
    .sort((a, b) => a.from - b.from || (a.years ?? 0) - (b.years ?? 0));
}

/** "55 years", and whoever had less than one had less than one. */
export const longFor = (years: number): string =>
  years === 0 ? 'Under a year' : `${years} ${years === 1 ? 'year' : 'years'}`;
