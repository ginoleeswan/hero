// What is written on a film: its name broken where you would break it, what it says under
// that, and everybody who made it, as they are at the foot of a poster.
import { titleExtras, type HeroTitle, type WatchKind, type WatchProvider } from '../db/titles';
import { fitLine, flameWidth } from '../game/fit';

/** How much smaller it has to be on this many lines. */
const SHARE = [1, 0.88, 0.76, 0.66];
/** Nobody ends a line on one of these. */
const SMALL = new Set(['a', 'an', 'and', 'at', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with', '&']); // prettier-ignore
const TURN = /[:–-]$/;
const DASH = /^[–-]/;

/** Every way of putting these words on this many lines. */
function* breaks(words: string[], lines: number): Generator<string[]> {
  if (lines === 1) {
    yield [words.join(' ')];
    return;
  }
  for (let i = 1; i <= words.length - lines + 1; i++)
    for (const rest of breaks(words.slice(i), lines - 1))
      yield [words.slice(0, i).join(' '), ...rest];
}

const widest = (lines: string[]): string =>
  lines.reduce((a, b) => (flameWidth(b) > flameWidth(a) ? b : a));

/** All of it, however long, as big as it goes. `most` is how big it may be on one line. */
export function nameOf(
  title: string,
  width: number,
  most: number,
): { lines: string[]; size: number } {
  const words = title.trim().split(/\s+/);
  const whole = words.join(' ');
  const one = fitLine(whole, width, most);
  let best = { lines: [whole], size: one, worth: one };
  const turns = words.slice(0, -1).some((w) => TURN.test(w));
  // Past this there is no end of ways to do it, and nothing in it.
  const upTo = Math.min(words.length > 18 ? 3 : 4, words.length);
  for (let n = 2; n <= upTo; n++) {
    for (const lines of breaks(words, n)) {
      const longest = widest(lines);
      const size = fitLine(longest, width, most * SHARE[n - 1]);
      const ends = lines.slice(0, -1).map((l) => l.split(' ').at(-1)!.toLowerCase());
      const uneven = 1 - Math.min(...lines.map(flameWidth)) / flameWidth(longest);
      const worth =
        size *
        (ends.some((w) => SMALL.has(w)) ? 0.86 : 1) *
        (lines.some((l) => DASH.test(l)) ? 0.8 : 1) *
        (turns && !ends.some((w) => TURN.test(w)) ? 0.88 : 1) *
        (1 - uneven * 0.1);
      if (worth > best.worth) best = { lines, size, worth };
    }
  }
  // A new line says what the dash was there to say.
  const lines = best.lines.map((l, i, all) => (i < all.length - 1 ? l.replace(/\s+[–-]$/, '') : l));
  return { lines, size: Math.floor(best.size) };
}

export const lengthOf = (minutes: number): string => {
  const [h, m] = [Math.floor(minutes / 60), minutes % 60];
  return [h ? `${h}h` : '', m ? `${m}m` : ''].filter(Boolean).join(' ');
};

export function moneyOf(n: number | null | undefined): string | null {
  if (!n || n <= 0) return null;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${Math.round(n / 1e6)}M`;
  return `$${n.toLocaleString('en-US')}`;
}

/** One line of it, under the name. */
export function factsOf(film: HeroTitle): string[] {
  const { certification } = titleExtras(film);
  return [
    film.mediaType === 'tv' ? 'Series' : film.mediaType === 'game' ? 'Game' : null,
    film.year ? String(film.year) : null,
    film.runtime ? lengthOf(film.runtime) : null,
    certification || null,
    film.voteAverage ? `★ ${film.voteAverage.toFixed(1)}` : null,
  ].filter((v): v is string => v !== null);
}

const kindOf = (genres: string[] | null | undefined): string | null =>
  genres?.slice(0, 3).join(', ') || null;

/** What it says on the poster, or what kind of thing it is when it does not say anything. */
export function lineOf(film: HeroTitle): { line: string | null; kind: string | null } {
  const { tagline, genres } = titleExtras(film);
  const said = tagline?.trim();
  const kind = kindOf(genres);
  return said && said.length <= 110 ? { line: said, kind } : { line: kind, kind: null };
}

export interface Credit {
  label: string;
  names: string[];
}
interface Run {
  seasons?: number | null;
  episodes?: number | null;
  episode_runtime?: number | null;
  networks?: string[] | null;
}

const LANGUAGES: Record<string, string> = { cn: 'Cantonese', da: 'Danish', de: 'German', en: 'English', es: 'Spanish', fr: 'French', hi: 'Hindi', it: 'Italian', ja: 'Japanese', ko: 'Korean', no: 'Norwegian', pl: 'Polish', pt: 'Portuguese', ru: 'Russian', sv: 'Swedish', ta: 'Tamil', te: 'Telugu', th: 'Thai', tr: 'Turkish', zh: 'Mandarin' }; // prettier-ignore
const languageOf = (code: string | null | undefined): string | null =>
  code ? (LANGUAGES[code.toLowerCase()] ?? code.toUpperCase()) : null;

const count = (n: number | null | undefined, one: string): string | null =>
  n ? `${n} ${one}${n === 1 ? '' : 's'}` : null;

/** The small print at the foot of a poster. */
export function creditsOf(film: HeroTitle): Credit[] {
  const x = titleExtras(film);
  const run: Run = film.mediaType === 'tv' ? ((film.details ?? {}) as Run) : {};
  const all: [string, (string | null | undefined)[]][] = [
    ['Starring', (film.cast ?? []).slice(0, 5).map((c) => c.name)],
    ['Directed by', [x.director]],
    ['Written by', (x.writers ?? []).slice(0, 3)],
    ['From', (x.productionCompanies ?? []).slice(0, 2)],
    ['On', run.networks ?? []],
    ['Running for', [count(run.seasons, 'season'), count(run.episodes, 'episode')]],
    ['Each', [run.episode_runtime ? lengthOf(run.episode_runtime) : null]],
    ['Cost', [moneyOf(x.budget)]],
    ['Made', [moneyOf(film.revenue)]],
    ['In', [languageOf(x.originalLanguage)]],
    ['Status', [x.status && x.status !== 'Released' ? x.status : null]],
  ];
  return all
    .map(([label, names]) => ({ label, names: names.filter((n): n is string => !!n) }))
    .filter((c) => c.names.length > 0);
}

export interface WatchGroup {
  label: string;
  providers: WatchProvider[];
}

/** Most places that rent a film sell it too, and are in the list twice. */
export function placesOf(providers: WatchProvider[]): WatchGroup[] {
  const on = (kind: WatchKind) => providers.filter((p) => p.kind === kind);
  const [rent, buy] = [on('rent'), on('buy')];
  const among = (list: WatchProvider[], p: WatchProvider) => list.some((q) => q.name === p.name);
  return [
    { label: 'Stream', providers: on('flatrate') },
    { label: 'Rent or buy', providers: rent.filter((p) => among(buy, p)) },
    { label: 'Rent', providers: rent.filter((p) => !among(buy, p)) },
    { label: 'Buy', providers: buy.filter((p) => !among(rent, p)) },
  ].filter((g) => g.providers.length > 0);
}

/** Whichever of these it is on is the one to say. */
const KNOWN = [/^netflix/i, /^disney/i, /^(hbo )?max|^hbo/i, /^amazon prime|^prime/i, /^hulu/i, /^apple tv/i, /^paramount/i, /^peacock/i]; // prettier-ignore
const knownAs = (name: string): number => {
  const at = KNOWN.findIndex((k) => k.test(name));
  return at < 0 ? KNOWN.length : at;
};

/** Where it is, in as few words as go on a button. */
export function answerOf(providers: WatchProvider[]): string | null {
  const [first] = placesOf(providers);
  if (!first) return null;
  const { name } = first.providers.reduce((a, b) => (knownAs(b.name) < knownAs(a.name) ? b : a));
  // "Netflix Standard with Ads" and "Paramount+ Amazon Channel" are how it is sold.
  const short = name.replace(/\s+(standard|basic|premium|amazon|apple tv|roku|with ads).*$/i, '');
  return first.label === 'Stream' ? `On ${short.replace(/ Plus$/, '+')}` : 'Rent or buy it';
}

/** The first thing they say, which is what they think, and then why. */
export function saidOf(review: string): { said: string; rest: string } {
  const all = review
    .replace(/<[^>]+>|https?:\/\/\S+|[*_#>]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const end = all.slice(24, 170).search(/[.!?](\s|$)/);
  if (end >= 0) return { said: all.slice(0, 25 + end), rest: all.slice(25 + end).trim() };
  if (all.length <= 170) return { said: all, rest: '' };
  const cut = all.lastIndexOf(' ', 120);
  return { said: `${all.slice(0, cut)}…`, rest: `…${all.slice(cut)}` };
}

/** "The Dark Knight Collection" is what a shop calls it. */
export const seriesName = (name: string): string =>
  name.replace(/\s*\(?\bcollection\b\)?\s*$/i, '').trim() || name;
