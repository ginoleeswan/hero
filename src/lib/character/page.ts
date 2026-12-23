// What a character's page has to say, sorted out from the row it came from. Most characters
// have very little, so everything here is allowed to come back with nothing, and whatever does
// is left off the page rather than drawn empty.
import type { Test } from '../clash/clash';
import { cleanFact, isPresentableFact } from '../characterFacts';
import { alignmentLabel, originLabel } from '../characterTaxonomy';
import type { HeroTitleCard, MediaType } from '../db/titles';
import { rankCircle } from '../matchmaker/deck';
import type { HeroDetails, HeroStats } from '../../types';

export interface Stat {
  key: string;
  label: string;
  /** Null for one that nobody has filled in. */
  value: number | null;
  /** The middle of everybody who has one (2026-07-02). */
  middle: number;
  /** Whose sticker it has. */
  test: Test;
}

const STATS: Omit<Stat, 'value'>[] = [
  { key: 'intelligence', label: 'Brains', middle: 50, test: 'brains' },
  { key: 'strength', label: 'Strength', middle: 24, test: 'strength' },
  { key: 'speed', label: 'Speed', middle: 30, test: 'speed' },
  { key: 'durability', label: 'Toughness', middle: 36, test: 'toughness' },
  { key: 'power', label: 'Power', middle: 30, test: 'power' },
  { key: 'combat', label: 'Fighting', middle: 40, test: 'skill' },
];

/**
 * All six, or null for the seven in ten characters who have none of them. Nought out of a
 * hundred for everything is not something anybody said about them.
 */
export function statsOf(powerstats: object): Stat[] | null {
  const all = STATS.map((s) => {
    const v = parseInt(String((powerstats as Record<string, unknown>)[s.key] ?? ''), 10);
    return { ...s, value: Number.isNaN(v) ? null : Math.min(100, Math.max(0, v)) };
  });
  return all.some((s) => (s.value ?? 0) > 0) ? all : null;
}

/** Whatever they are best at. */
export const bestOf = (stats: Stat[]): Stat =>
  stats.reduce((a, b) => ((b.value ?? 0) > (a.value ?? 0) ? b : a));

export interface Fact {
  label: string;
  value: string;
  /** Too long to be next to another one. */
  long: boolean;
}

/** What people ask about them next, after who they are. */
export const ASKED = ['Born in', 'Works as', 'Based in', 'Created by'];

/** More of a list of names than this is only a list of names. */
const SHORT = 110;

export const shorten = (v: string): string =>
  v.length > SHORT ? `${v.slice(0, SHORT).replace(/[,;]?\s+\S*$/, '')}…` : v;

const LONG = 34;

/** Everything there is to look up about them, in the order people ask. */
/** ACTION COMICS #1 is how the cover says it. JLA is what it is called. */
const quietly = (title?: string | null) =>
  title && title === title.toUpperCase()
    ? title.replace(/[A-Z]{4,}/g, (w) => w[0] + w.slice(1).toLowerCase())
    : title;

export function factsOf(stats: HeroStats, details: HeroDetails): Fact[] {
  const { biography: bio, appearance: app, work } = stats;
  const both = (list: string[] | undefined) => (list ?? []).filter(isPresentableFact).join(' / ');
  const origin = originLabel(details.origin) ?? details.origin;
  const said = (s?: string | null) => (s ?? '').trim().toLowerCase();
  const rows: [string, string | null | undefined][] = [
    ['Real name', bio['full-name']],
    ['Side', alignmentLabel(bio.alignment)],
    // It is a list with an "Other" on it, which is no answer, and for some it is what they are.
    ['Origin', origin === 'Other' || said(app.race).includes(said(origin)) ? null : origin],
    ['Race', app.race],
    ['Gender', app.gender],
    ['Height', both(app.height)],
    ['Weight', both(app.weight)],
    ['Eyes', app['eye-color']],
    ['Hair', app['hair-color']],
    ['Born in', bio['place-of-birth']],
    ['Works as', work.occupation],
    ['Based in', work.base],
    ['First seen in', quietly(bio['first-appearance'])],
    ['Created by', details.creators?.join(' and ')],
    ['Also known as', (bio.aliases ?? []).filter(isPresentableFact).join(', ')],
    ['Other selves', bio['alter-egos']],
  ];
  return rows.flatMap(([label, raw]) => {
    const value = cleanFact(raw);
    return value ? [{ label, value, long: value.length > LONG }] : [];
  });
}

/** What they look like, which goes on a picture of them if there is one. */
const LOOKS = ['Weight', 'Eyes', 'Hair'];
/** And what they are, each of which is a word. */
const TRAITS = ['Side', 'Origin', 'Race', 'Gender', 'Height', ...LOOKS];
/** More than this does not fit next to two others. */
const WORD = 16;
/** And more than this is not something to put next to anything else. */
const PHRASE = 24;

export interface SortedFacts {
  /** Along the bottom of the picture. */
  looks: Fact[];
  /** One next to another. */
  traits: Fact[];
  /** A line to each. */
  lines: Fact[];
  names: string[];
}

/** Every fact there is, each of them in the one place it is easiest to find. */
export function sortFacts(facts: Fact[], pictured: boolean): SortedFacts {
  const fits = (f: Fact) => f.value.length <= WORD;
  const looks = pictured ? facts.filter((f) => LOOKS.includes(f.label) && fits(f)) : [];
  const names = facts.find((f) => f.label === 'Also known as');
  const left = facts.filter((f) => f !== names && !looks.includes(f) && !(pictured && f.label === 'Height')); // prettier-ignore
  const short = (f: Fact) => TRAITS.includes(f.label) && f.value.length <= PHRASE;
  return {
    looks,
    traits: left.filter(short),
    lines: left.filter((f) => !short(f)),
    names: names?.value.split(', ') ?? [],
  };
}

export interface Shelf {
  kind: MediaType;
  label: string;
  /** Newest first, and whatever has no year is last. */
  titles: HeroTitleCard[];
}

const SHELVES: [MediaType, string][] = [
  ['film', 'Films'],
  ['tv', 'Series'],
  ['game', 'Games'],
];

export function shelvesOf(titles: HeroTitleCard[] | null): Shelf[] {
  const newest = [...(titles ?? [])].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  return SHELVES.map(([kind, label]) => ({
    kind,
    label,
    titles: newest.filter((t) => t.mediaType === kind),
  })).filter((s) => s.titles.length > 0);
}

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[^a-z0-9 ]/gi, '')
    .toLowerCase();

/** As many people as it takes before a rating is worth more than a guess. */
const ENOUGH = 2000;
const MIDDLING = 5.5;
/** Anything shorter than this is a short. */
const FEATURE = 40;

/**
 * The one to put at the top: well liked by a lot of people, and theirs before anybody else's.
 * On the rating alone it was a Batman film that ten people had seen.
 */
export function leadTitle(titles: HeroTitleCard[] | null, name: string): HeroTitleCard | null {
  const worth = (t: HeroTitleCard) => {
    const votes = t.voteCount ?? 0;
    const liked = ((t.voteAverage ?? 0) * votes + MIDDLING * ENOUGH) / (votes + ENOUGH);
    const theirs = ` ${plain(t.title)} `.includes(` ${plain(name)} `);
    return liked + (theirs ? 1 : 0) - (t.runtime && t.runtime < FEATURE ? 2 : 0);
  };
  const seen = (titles ?? []).filter((t) => t.backdropUrl);
  return seen.reduce<HeroTitleCard | null>((a, b) => (a && worth(a) >= worth(b) ? a : b), null);
}

/** The ones people have heard of first, and after that as they were. */
export const bestKnown = (titles: HeroTitleCard[]): HeroTitleCard[] =>
  [...titles].sort((a, b) => (b.voteCount ?? 0) - (a.voteCount ?? 0));

/** By decade, for going through all of them. */
export function decadesOf(titles: HeroTitleCard[]): { label: string; titles: HeroTitleCard[] }[] {
  const out: { label: string; titles: HeroTitleCard[] }[] = [];
  for (const t of titles) {
    const label = t.year ? `${Math.floor(t.year / 10) * 10}s` : 'No date';
    const last = out.find((d) => d.label === label);
    if (last) last.titles.push(t);
    else out.push({ label, titles: [t] });
  }
  return out;
}

export interface Tally {
  label: string;
  value: string;
}

/** The numbers under their name. How long they have been around is the one that needs no label. */
export function talliesOf({
  year,
  issues,
  screen,
}: {
  year: number | null;
  issues: number | null | undefined;
  /** Null until it is known. */
  screen: number | null;
}): Tally[] {
  return [
    ...(year ? [{ label: 'First seen', value: String(year) }] : []),
    ...(issues ? [{ label: issues === 1 ? 'Comic' : 'Comics', value: issues.toLocaleString('en-US') }] : []),
    ...(screen ? [{ label: 'On screen', value: screen.toLocaleString('en-US') }] : []),
  ]; // prettier-ignore
}

/** Where their powers came from is not what they are, so those are said another way. */
const SAID: Record<string, string> = {
  Radiation: 'powers from radiation',
  Trained: 'highly trained',
};

/** "Bruce Wayne. Hero, human." with whatever of that there is. */
export function introOf(
  alias: string | null,
  alignment: string | null,
  origin: string | null,
): string {
  const what = [alignment, origin && (SAID[origin] ?? origin)].filter(Boolean).join(', ');
  const said = what ? what[0].toUpperCase() + what.slice(1).toLowerCase() : '';
  return [alias, said].filter(Boolean).join('. ') + (alias || said ? '.' : '');
}

interface Known {
  id: string;
  publisher?: string | null;
  alignment?: string | null;
}

/**
 * The people in their life, the ones anybody would name first. The records are every comic
 * there has ever been, so Superman is one of Batman's enemies, and he is still here, but not
 * before the Joker.
 */
export function likeliest<T extends Known>(
  kind: 'enemy' | 'ally',
  about: Omit<Known, 'id'>,
  people: T[],
): T[] {
  const ranked = rankCircle(
    kind === 'enemy' ? 'enemy' : 'teammate',
    about as Parameters<typeof rankCircle>[1],
    people as never[],
  ) as T[];
  const in_ = new Set(ranked.map((p) => p.id));
  return [...ranked, ...people.filter((p) => !in_.has(p.id))];
}
