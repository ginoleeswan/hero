// What is written under somebody on a house's tree: the one thing that says the most about where
// they come in it, and never anything that has only been worked out.
import type { Ties } from './houseTree';
import { lifeLine, reignLine, type LifeDates } from './lifespan';

export interface Named extends LifeDates {
  id: string;
  gender: string | null;
}

const WORDS = {
  parent: ['son', 'daughter', 'child'],
  child: ['father', 'mother', 'parent'],
  sibling: ['brother', 'sister', 'sibling'],
  spouse: ['husband', 'wife', 'spouse'],
};
/** What somebody is, to whoever is their parent, their child, and so on. */
export const wordFor = (tie: keyof typeof WORDS, gender: string | null) =>
  WORDS[tie][/^m/i.test(gender ?? '') ? 0 : /^f/i.test(gender ?? '') ? 1 : 2];

/** "Thomas’s son", and "Aegon III’s daughter". */
const whose = (name: string) => `${name}’s`;

/** Whose child, husband or mother they are. */
export function placeOf(
  { id, gender }: Named,
  ties: Ties,
  nameOf: (id: string) => string | undefined,
  /** Room to say both of their parents. */
  both = false,
): string {
  const near = (m: Map<string, string[]>) => (m.get(id) ?? []).find((to) => nameOf(to));
  const parent = (ties.parents.get(id) ?? []).find((p) => nameOf(p) && !ties.chosen.has(`${id}|${p}`)) ?? near(ties.parents); // prettier-ignore
  // Whoever's brother they are is what is written down, and not who that makes their mother.
  if (parent && !ties.shared.has(id)) {
    const other = both && (ties.parents.get(id) ?? []).find((p) => p !== parent && nameOf(p) && ties.chosen.has(`${id}|${p}`) === ties.chosen.has(`${id}|${parent}`)); // prettier-ignore
    const taken = ties.chosen.has(`${id}|${parent}`) ? 'adopted ' : '';
    const from = other ? `${nameOf(parent)} and ${nameOf(other)}` : nameOf(parent)!;
    return `${whose(from)} ${taken}${wordFor('parent', gender)}`;
  }
  for (const [tie, m] of [
    ['spouse', ties.partners],
    ['child', ties.children],
    ['sibling', ties.siblings],
  ] as const) {
    const to = near(m);
    if (!to) continue;
    // They had a child together, and nobody says that they were ever married.
    const known = tie === 'spouse' ? (ties.children.get(id) ?? []).find((c) => nameOf(c)) : null;
    if (known) return `${whose(nameOf(known)!)} ${wordFor('child', gender)}`;
    return `${whose(nameOf(to)!)} ${wordFor(tie, gender)}`;
  }
  const loose = ties.loose.get(id);
  const to = loose && nameOf(loose.to);
  if (!to) return '';
  const role = loose.role.replace(/\(.*?\)/g, '').split(',').filter((w) => !/deceased|^\s*$/i.test(w)).join(','); // prettier-ignore
  return role.trim() ? `${whose(to)} ${role.trim().toLowerCase()}` : `${whose(to)} family`;
}

/** When they were on the throne, or else when they lived. */
export const whenOf = (who: Named): string | null =>
  reignLine(who)?.split(' · ')[0] ?? lifeLine(who);
