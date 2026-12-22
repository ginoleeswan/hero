// Who plays whom. The credits say "Bruce Wayne", "Commissioner Gordon", "Selina" or
// "Dr. Otto Octavius / Doc Ock", and we have Batman, James Gordon, Catwoman and Doctor
// Octopus. Everybody in the film is known, so it is only ever a choice between a few of them.
import type { HeroTitleCastMember, TitleHero } from '../db/titles';

const wordsOf = (s: string): string[] =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’](?=s\b)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);

/** What somebody is called to their face, which is not part of their name. */
// One string, because any of these in quotes of its own can pass for the name of an icon.
const TITLES = new Set(
  'agent captain commissioner detective doctor dr general king lady lord miss mr mrs ms officer prince princess professor queen sergeant sir the'.split(
    ' ',
  ),
);

/** Every way one line of the credits can be read. */
export function readings(character: string): string[][] {
  const all: string[][] = [];
  for (const part of character.replace(/\([^)]*\)/g, ' ').split('/')) {
    // Hugh 'Hughie' Campbell is Hugh Campbell and Hughie Campbell.
    const nickname = part.match(/(^|\s)['"“‘](.+?)['"”’](?=\s|$)/);
    const ways = nickname
      ? [part.replace(nickname[0], ' '), part.replace(/^\s*\S+\s+(?=['"“‘])/, ' '), nickname[2]]
      : [part];
    for (const way of ways) {
      const words = wordsOf(way);
      if (words.length > 0) all.push(words);
      const name = words.filter((w) => !TITLES.has(w));
      if (name.length > 0 && name.length < words.length) all.push(name);
    }
  }
  return all;
}

const same = (a: string[], b: string[]) => a.length === b.length && a.every((w, i) => w === b[i]);
const has = (all: string[], some: string[]) => ` ${all.join(' ')} `.includes(` ${some.join(' ')} `);

/** How sure this is, out of about a hundred, or 0. */
function sure(read: string[], hero: TitleHero): number {
  const name = wordsOf(hero.name);
  const real = wordsOf(hero.full_name ?? '');
  if (same(read, name)) return 100;
  if (real.length > 1 && read.length > 1) {
    // James Gordon is James Worthington Gordon.
    if (read[0] === real[0] && read.at(-1) === real.at(-1)) return 96;
  }
  if (name.join('').length >= 3 && has(read, name)) return 80;
  if (read.join('').length < 3) return 0;
  // Only the one name of somebody who has two.
  return has(name, read) || has(real, read) ? 60 : 0;
}

/**
 * Whoever each of them plays, by where they are in the credits. When it could be either of two
 * people it is the one anybody has heard of, and nobody is played by two of them.
 */
export function castingOf(cast: HeroTitleCastMember[], heroes: TitleHero[]): (TitleHero | null)[] {
  const pairs = cast.flatMap(({ character }, at) => {
    const read = character ? readings(character) : [];
    return heroes.flatMap((hero) => {
      const best = Math.max(0, ...read.map((r) => sure(r, hero)));
      return best > 0 ? [{ at, hero, worth: best + (hero.fame_score ?? 0) * 0.6 }] : [];
    });
  });
  const found: (TitleHero | null)[] = cast.map(() => null);
  const taken = new Set<string>();
  for (const { at, hero } of pairs.sort((a, b) => b.worth - a.worth || a.at - b.at)) {
    if (found[at] || taken.has(hero.id)) continue;
    found[at] = hero;
    taken.add(hero.id);
  }
  return found;
}
