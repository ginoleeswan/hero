// What there is to say about an event, in as few words as it takes.

/** "Thor", "Thor and Loki", "Thor, Loki and Sif". */
export function andAll(names: readonly string[]): string {
  if (names.length < 2) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Of what happened, or else of who it was that week. Never that the one was because of the other. */
export function saidOf({
  recap,
  faces,
  announcements,
}: {
  recap: string | null;
  faces: readonly { name: string }[];
  announcements: number;
}): string | null {
  if (recap) return recap;
  if (faces.length > 0) return `${andAll(faces.map((f) => f.name))} had everybody looking them up that week.`; // prettier-ignore
  if (announcements > 0) return `${announcements} announcements from the studios.`;
  return null;
}

/** How much more than usual, without a decimal nobody needs. */
export const timesOf = (n: number): string =>
  `${n >= 10 ? Math.round(n).toLocaleString('en-GB') : (Math.round(n * 10) / 10).toString()}×`;

const TH: Record<string, string> = { one: 'st', two: 'nd', few: 'rd', other: 'th' };
const rules = new Intl.PluralRules('en-GB', { type: 'ordinal' });
export const nth = (n: number): string => `${n}${TH[rules.select(n)]}`;

/** Where this one comes among all of the ones there have been. */
export function rankWords(rank: number | null, of: number | null): string | null {
  if (!rank || !of || of < 3) return null;
  if (rank === 1) return `The biggest of all ${of}`;
  if (rank === of) return `The quietest of all ${of}`;
  return `${nth(rank)} biggest of ${of}`;
}
