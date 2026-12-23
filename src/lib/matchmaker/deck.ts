// Who is in the deck, in what order, and how they are laid out in rows.
import { hasRealArt } from '../../constants/heroImages';
import type { Hint } from './builder';
import type { DeckFilter, DeckSection, PickedHero } from './types';

/** What the list on screen is a list of. */
export interface Shown {
  query: string;
  filter: DeckFilter;
}

/** What the catalogue knows about somebody besides who they are. */
export interface Known extends PickedHero {
  alignment?: string | null;
}

export const worldOf = ({ publisher }: Pick<Known, 'publisher'>): string => {
  const name = (publisher ?? '').toLowerCase();
  return name.includes('marvel') ? 'marvel' : name.includes('dc') ? 'dc' : name;
};

/**
 * Somebody's enemies or allies, the ones anybody would name first. The records
 * are every comic there has ever been, in which the Joker has been on Batman's
 * team and Superman has been his enemy, so what comes first is whoever is on the
 * right side of good and evil and out of the same stories. The most famous lead,
 * as they came. Nobody is an ally from the other side of it.
 */
export function rankCircle<T extends Known>(
  kind: Hint['kind'],
  about: Known | undefined,
  people: T[],
): T[] {
  const opposite = { good: 'bad', bad: 'good' }[about?.alignment ?? ''];
  const against = (h: T) => opposite !== undefined && h.alignment === opposite;
  const likely = (h: T) =>
    about !== undefined &&
    worldOf(h) === worldOf(about) &&
    (kind === 'enemy' ? against(h) : h.alignment === about.alignment);
  const possible = kind === 'enemy' ? people : people.filter((h) => !against(h));
  return [...possible.filter(likely), ...possible.filter((h) => !likely(h))];
}

/** Friends or enemies at the top of the deck. Fewer than this is not a crowd. */
const FEWEST = 3;
const MOST = 8;

export function deckSections({
  shown,
  everybody,
  hint,
  circle,
}: {
  shown: Shown;
  everybody: PickedHero[];
  hint: Hint | null;
  /** The people around whoever the hint is about. */
  circle: PickedHero[];
}): DeckSection[] {
  const seen = new Set<string>();
  const fresh = (h: PickedHero) => !seen.has(h.id) && seen.add(h.id);
  const plain = !shown.query && (shown.filter === 'all' || shown.filter === 'teams');
  const near =
    plain && hint
      ? circle
          .filter((h) => h.id !== hint.hero.id && hasRealArt(h.portrait_url ?? h.image_url))
          .filter(fresh)
      : [];
  const sections: DeckSection[] = [];
  if (hint && near.length >= FEWEST) {
    sections.push({
      key: `${hint.kind}:${hint.hero.id}`,
      label: `${hint.hero.name}’s ${hint.kind === 'enemy' ? 'enemies' : 'allies'}`,
      heroes: near.slice(0, MOST),
    });
  }
  // Only the ones on show are spoken for: the rest of them are in the crowd below.
  seen.clear();
  sections.forEach((s) => s.heroes.forEach((h) => seen.add(h.id)));
  sections.push({
    key: shown.query ? `search:${shown.query}` : plain ? 'all' : `filter:${shown.filter}`,
    label: sections.length > 0 ? 'Everybody else' : null,
    heroes: everybody.filter(fresh),
  });
  return sections.filter((s) => s.heroes.length > 0);
}

export type DeckRow =
  | { kind: 'title'; key: string; label: string }
  | { kind: 'row'; key: string; heroes: PickedHero[]; at: number };

/**
 * The deck in rows. A section with another one under it ends on a full row, and
 * whoever is over leads the next: half a row in the middle of a deck is a hole.
 * `at` is how many people come before a row, for dealing them out in order.
 */
export function deckRows(sections: DeckSection[], columns: number): DeckRow[] {
  const rows: DeckRow[] = [];
  let spare: PickedHero[] = [];
  let at = 0;
  sections.forEach((section, i) => {
    const heroes = [...spare, ...section.heroes];
    const last = i === sections.length - 1;
    const whole = Math.floor(heroes.length / columns) * columns;
    const keep = last || whole === 0 ? heroes.length : whole;
    spare = heroes.slice(keep);
    if (section.label)
      rows.push({ kind: 'title', key: `${section.key}:title`, label: section.label });
    for (let n = 0; n < keep; n += columns) {
      const line = heroes.slice(n, Math.min(keep, n + columns));
      rows.push({ kind: 'row', key: `${section.key}:${n}`, heroes: line, at });
      at += line.length;
    }
  });
  return rows;
}
