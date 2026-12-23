// One true thing about a family, for under its name: how many of them there are and how far they
// go back, and then whatever there is about this one that there is not about every other.
import { isLineal } from './layoutFamily';
import { kindOf } from './tree';
import type { FamilyMember } from './types';

const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const said = (n: number) => WORDS[n] ?? String(n);
const Said = (n: number) => said(n).charAt(0).toUpperCase() + said(n).slice(1);

export function familyLine(members: FamilyMember[]): string {
  const tiers = new Set([0, ...members.map((m) => m.tier)]);
  const all = members.length + 1;
  const count =
    tiers.size > 2 ? `${all} people across ${said(tiers.size)} generations.` : `${all} people.`;

  const children = members.filter((m) => m.tier === -1 && isLineal(m.relation));
  const chosen = children.filter((m) => kindOf(m) === 'chosen').length;
  if (children.length > 1 && chosen === children.length)
    return `${count} ${children.length === 2 ? 'Both' : `All ${said(children.length)}`} children were chosen, not born.`; // prettier-ignore
  if (children.length > 2 && chosen > children.length / 2)
    return `${count} ${Said(chosen)} of the ${said(children.length)} children were chosen, not born.`; // prettier-ignore

  const known = members.filter((m) => m.heroId).length;
  if (known > 1) return `${count} ${Said(known)} of them have a story of their own.`;
  return count;
}
