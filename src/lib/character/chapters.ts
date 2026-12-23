// The chapters of somebody's whole story, as books on a shelf: which there are, how long each
// one takes, and so how thick it is.

export interface Chapter {
  title: string;
  words: number;
}

/** How many of somebody's words anybody gets through in a minute. */
const PACE = 230;
export const minutesOf = (words: number): number => Math.round(words / PACE);
/** A heading with a line or two under it is not worth going to. */
const LEAST = 12;
/** Fewer than this is not a shelf. */
export const SHELF = 3;

const ENTITIES: Record<string, string> = { amp: '&', quot: '"', apos: "'", '#39': "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ndash: '–', mdash: '—', eacute: 'é' }; // prettier-ignore

/** As a heading is written in a page, to how anybody reads it. */
export const plainTitle = (raw: string): string =>
  raw
    .replace(/&([a-z]+|#39);/gi, (all, name: string) => ENTITIES[name.toLowerCase()] ?? all)
    .replace(/\s+/g, ' ')
    .trim();

/** What a chapter is called in an address. */
export const slugOf = (title: string): string =>
  plainTitle(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** On the back of a book there is only room for what it is about. */
export const spineOf = (title: string): string =>
  title
    .replace(/\s*\([^)]*\)\s*$/, '')
    .replace(/ and | ?\/ ?/gi, ' & ')
    .replace(/[:.]$/, '');

export interface Contents {
  chapters: Chapter[];
  /** For all of it. */
  minutes: number;
}

export function contentsOf(rows: { title: string | null; words: number }[]): Contents {
  const words = rows.reduce((sum, r) => sum + r.words, 0);
  const seen = new Set<string>();
  const chapters = rows.flatMap(({ title, words: long }) => {
    const said = plainTitle(title ?? '');
    const slug = slugOf(said);
    if (!slug || long < LEAST || seen.has(slug)) return [];
    seen.add(slug);
    return [{ title: said, words: long }];
  });
  return { chapters, minutes: minutesOf(words) };
}

/** "About 2 hours", or nothing for what takes no time at all. */
export function takes(minutes: number): string | null {
  if (minutes < 2) return null;
  if (minutes < 55) return `${minutes < 10 ? minutes : Math.round(minutes / 5) * 5} minutes`;
  const halves = Math.max(2, Math.round(minutes / 30));
  const hours = `${Math.floor(halves / 2)}${halves % 2 ? '½' : ''}`;
  return `About ${hours === '1' ? 'an hour' : `${hours} hours`}`;
}

/** A shelf that is nearly full looks half empty, so they are all a little thicker. But not a lot. */
const STRETCH = 1.95;

/** The thinnest and the thickest there are, with room for a finger on any of them. */
export const THICK = { wide: [56, 150], phone: [54, 104] } as const;

/** How wide the back of each one is. The longest is so much thicker that it has to be tamed. */
export function thickness(
  chapters: Chapter[],
  [thin, thick]: readonly [number, number],
  /** From one end of the shelf to the other, and what is left between two of them. */
  { room, gap }: { room: number; gap: number },
): number[] {
  const most = Math.max(1, ...chapters.map((c) => c.words));
  const all = chapters.map((c) => thin + (thick - thin) * Math.sqrt(c.words / most));
  const k = (room - gap * (all.length - 1)) / all.reduce((a, b) => a + b, 0);
  // Any that do not fit are further along, for whoever goes on.
  return all.map((w) => w * (k >= 1 && k <= STRETCH ? k : 1));
}

/** The end of a book right where the screen ends looks like the end of all of them. */
export function peeking(widths: number[], shows: number): number[] {
  const total = widths.reduce((a, b) => a + b, 0);
  let at = 0;
  const flush = total > shows + 1 && widths.some((w) => Math.abs((at += w) - shows) < 14);
  return flush ? widths.map((w) => w * 0.94) : widths;
}

/**
 * How wide a set of them is that would leave half of the shelf with nothing on it, so that it
 * goes next to the words and not under them. Nothing, for one that does not.
 */
export function shortSet(chapters: Chapter[], column: number): number | null {
  const all = thickness(chapters, THICK.wide, { room: 0, gap: 0 }).reduce((a, b) => a + b, 0);
  return all * STRETCH < column ? Math.round(all) : null;
}
