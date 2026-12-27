// Who is on the cover today. Everybody who opens the site on the same date sees the same
// person in front of it, and there is somebody else tomorrow. The order is worked out ahead
// of time by scripts/cover/build-covers.mjs, so there is nothing to ask the server for.
import data from './covers.json';

export interface Cover {
  id: string;
  name: string;
  /** One true thing about them that most people do not know. */
  line: string;
  /** Their front-facing icon, when somebody has drawn one. */
  icon: string | null;
}

/** A date with somebody of its own: who, and what everybody calls it. */
interface Special {
  id: string;
  why: string;
}

const { first, icons, people, order, days } = data as unknown as {
  first: string;
  /** Where the icons are, up to the version. */
  icons: string;
  people: Record<string, [name: string, line: string, iconVersion: number]>;
  order: string[];
  days: Record<string, Special>;
};

const DAY = 86_400_000;
const utc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const two = (n: number) => String(n).padStart(2, '0');

/** The number on the cover is the date where you are, which is not always the date in London. */
export const coverToday = (now: Date): string =>
  `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;

export const addDays = (date: string, n: number): string =>
  new Date(utc(date) + n * DAY).toISOString().slice(0, 10);

function personOf(id: string): Cover {
  const [name, line, version] = people[id];
  return { id, name, line, icon: version ? `${icons}v${version}/hero-avatars/${id}.png` : null };
}

/** The front-facing icon of anybody who gets a cover. */
export const iconFor = (id: string): string | null => (people[id] ? personOf(id).icon : null);

export function coverFor(date: string): Cover {
  const special = days[date.slice(5)];
  if (special) return personOf(special.id);
  const n = Math.round((utc(date) - utc(first)) / DAY);
  return personOf(order[((n % order.length) + order.length) % order.length]);
}

/** What today is, on the few days that are something. */
export const whyOf = (date: string): string | null => days[date.slice(5)]?.why ?? null;

export interface CoverDay {
  date: string;
  cover: Cover;
  /** What it says on the front: no nought before it. */
  number: string;
  /** "Mon", "Today" or "Next". */
  label: string;
  /** "Sunday, December". */
  long: string;
  when: 'before' | 'today' | 'next';
}

const word = (date: string, how: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { ...how, timeZone: 'UTC' }).format(utc(date));

/** The last few of them, today's, and whoever is next. */
export function weekOf(today: string, back = 5): CoverDay[] {
  return Array.from({ length: back + 2 }, (_, i) => {
    const date = addDays(today, i - back);
    const when = i < back ? 'before' : i === back ? 'today' : 'next';
    return {
      date,
      cover: coverFor(date),
      number: String(Number(date.slice(8))),
      label: when === 'today' ? 'Today' : when === 'next' ? 'Next' : word(date, { weekday: 'short' }), // prettier-ignore
      long: `${word(date, { weekday: 'long' })}, ${word(date, { month: 'long' })}`,
      when,
    } as const;
  });
}
