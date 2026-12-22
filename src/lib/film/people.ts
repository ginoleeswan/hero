// Everybody in a film, in the order they are billed, with whoever plays them, and which side
// of the poster they stand on: the good to the left of it and the bad to the right.
import crowns from '../debate/crowns.json';
import cutouts from '../debate/cutouts.json';
import faces from '../debate/faces.json';
import type { HeroTitleCastMember, TitleHero } from '../db/titles';
import { figureOf } from '../game/figures';
import held from '../landing/held.json';
import { castingOf } from './casting';

export interface Part {
  /** Somebody with a page of their own. */
  hero: TitleHero | null;
  actor: HeroTitleCastMember | null;
}

const fame = (h: TitleHero): number => h.fame_score ?? 0;

/** Whoever is played by somebody first, in the order of the credits, then the best known. */
export function partsOf(
  heroes: TitleHero[],
  cast: HeroTitleCastMember[],
): { known: Part[]; others: Part[] } {
  const plays = castingOf(cast, heroes);
  const all = cast.map((actor, i): Part => ({ hero: plays[i], actor }));
  const played = new Set(plays.map((h) => h?.id));
  const rest = heroes.filter((h) => !played.has(h.id)).sort((a, b) => fame(b) - fame(a));
  return {
    known: [...all.filter((p) => p.hero), ...rest.map((hero): Part => ({ hero, actor: null }))],
    others: all.filter((p) => !p.hero),
  };
}

export interface Face {
  id: string;
  name: string;
}
export type Sides = [good: Face[], bad: Face[]];

/** His painting is much closer than everybody else's, so he is never the one in front. */
const LAST = new Set(['149']);

/** Cut out of their painting, so they can stand on a stage. */
const stands = (id: string): boolean =>
  id in faces && id in cutouts && figureOf(id) !== null && !(id in held);

const face = ({ id, name }: TitleHero): Face => ({ id, name });

/** Whoever is really in it before whoever is only said to be, and then the best known. */
const standing = (known: Part[]): TitleHero[] =>
  known
    .filter((p): p is Part & { hero: TitleHero } => p.hero !== null && stands(p.hero.id))
    .sort(
      (a, b) =>
        Number(LAST.has(a.hero.id)) - Number(LAST.has(b.hero.id)) ||
        Number(b.actor !== null) - Number(a.actor !== null) ||
        fame(b.hero) - fame(a.hero),
    )
    .map((p) => p.hero);

/**
 * As many on the one side as on the other, whoever is best known nearest the middle. When
 * there are not enough of either kind somebody crosses over. One on their own is on the right.
 */
export function sidesOf(known: Part[], most: number): Sides {
  const all = standing(known);
  if (all.length === 1) return [[], all.map(face)];
  const each = Math.min(most, Math.floor(all.length / 2));
  const bad = all.filter((h) => h.alignment === 'bad').slice(0, each);
  const good = all.filter((h) => h.alignment !== 'bad').slice(0, each);
  const spare = all.filter((h) => !bad.includes(h) && !good.includes(h));
  while (good.length < each) good.push(spare.shift()!);
  while (bad.length < each) bad.push(spare.shift()!);
  return [good.map(face), bad.map(face)];
}

/** Whoever you would want more of, for as many as there is room for. */
export function leadsOf(known: Part[], most: number): TitleHero[] {
  const first = standing(known);
  const rest = known
    .flatMap(({ hero }) => (hero && !first.includes(hero) ? [hero] : []))
    .filter((h) => h.portrait_url || h.image_url)
    .sort((a, b) => fame(b) - fame(a));
  return [...first, ...rest].slice(0, most);
}

/** Whoever it is about, and the best known of whoever is against them, when there is both. */
export function rivalsIn(known: Part[]): [good: Face, bad: Face] | null {
  const bad = standing(known).find((h) => h.alignment === 'bad');
  // They are in the order of the credits, so the first of them is who it is about.
  const good = known.find(
    ({ hero: h }) => h && stands(h.id) && h.alignment === 'good' && !LAST.has(h.id),
  )?.hero;
  return good && bad ? [face(good), face(bad)] : null;
}

/** Room for the tallest hair, horns or hat of any of them, over their eyes, in heads. */
export const tallestOf = (sides: Sides): number =>
  Math.max(1.1, ...sides.flat().map(({ id }) => (crowns as Record<string, number>)[id] ?? 1.2));
