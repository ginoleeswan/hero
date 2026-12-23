// Somebody's family, as it looks from one of the others in it. Half of everybody who is in a
// family has none written down for themselves: Damian is in Batman's, and has no list of his
// own. What is known is worked out from the lists that he is in, and nothing is claimed that is
// not in one. His father's father is his grandfather, and where it is not certain what somebody
// is to him they are only ever "Batman’s cousin", which is what was written down.
import { isAside } from './buildFamilyGraph';
import type { FamilyMember, FamilyRelation } from './types';

/** Whose list it is. */
export interface Owner {
  id: string;
  name: string;
  /** What they are called when nobody is looking: Robin II is Jason Todd. */
  realName: string | null;
  gender: string | null;
  image: string | null;
  painted: boolean;
  avatar: string | null;
  power: number | null;
  alignment: string | null;
}

const BACK: Record<FamilyRelation, [FamilyRelation, him: string, her: string, them: string]> = {
  parent: ['child', 'son', 'daughter', 'child'],
  child: ['parent', 'father', 'mother', 'parent'],
  sibling: ['sibling', 'brother', 'sister', 'sibling'],
  spouse: ['spouse', 'husband', 'wife', 'spouse'],
  grandparent: ['grandchild', 'grandson', 'granddaughter', 'grandchild'],
  grandchild: ['grandparent', 'grandfather', 'grandmother', 'grandparent'],
  aunt_uncle: ['niece_nephew', 'nephew', 'niece', 'niece or nephew'],
  niece_nephew: ['aunt_uncle', 'uncle', 'aunt', 'aunt or uncle'],
  cousin: ['cousin', 'cousin', 'cousin', 'cousin'],
  in_law: ['in_law', 'in-law', 'in-law', 'in-law'],
  ancestor: ['descendant', 'descendant', 'descendant', 'descendant'],
  descendant: ['ancestor', 'ancestor', 'ancestor', 'ancestor'],
  clone: ['other', 'cloned from him', 'cloned from her', 'cloned from them'],
  other: ['other', 'family', 'family', 'family'],
};
const MADE = [
  [/adopt/, 'adoptive '],
  [/foster/, 'foster '],
  [/step/, 'step-'],
  [/half/, 'half-'],
] as const;

const how = (m: FamilyMember) => `${m.modifiers.join(' ')} ${m.role}`.toLowerCase();
/** Not of the same two parents, or not known to be. */
const partly = (m: FamilyMember) => MADE.some(([test]) => test.test(how(m)));

/** What whoever's list it is is to them. */
export function inverseOf(owner: Owner, them: FamilyMember): FamilyMember {
  const [relation, him, her, other] = BACK[them.relation];
  const word = /^m/i.test(owner.gender ?? '') ? him : /^f/i.test(owner.gender ?? '') ? her : other;
  const made = MADE.find(([test]) => test.test(how(them)))?.[1] ?? '';
  return {
    id: `list-${owner.id}`,
    name: owner.name,
    alias: null,
    role: made + word,
    relation,
    tier: isAside(them) ? 0 : 0 - them.tier,
    modifiers: them.modifiers,
    // It is them that it says anything about, and not whoever's list it is.
    status: null,
    position: -1,
    heroId: owner.id,
    pageName: owner.name,
    heroImage: owner.image,
    painted: owner.painted,
    heroAvatar: owner.avatar,
    heroPower: owner.power,
    heroAlignment: owner.alignment,
    treeParentId: null,
    branchSide: null,
  };
}

/** What somebody else on the list is to them. "Other" is for whatever cannot be known. */
function relationTo(them: FamilyMember, m: FamilyMember, all: FamilyMember[]): FamilyRelation {
  /** Whether this one comes down through them, or up through them. */
  const through = (one: FamilyMember): boolean => {
    for (let at: FamilyMember | undefined = one, n = 0; at && n < 20; n++) {
      if (at.treeParentId === them.id) return true;
      const next: string | null = at.treeParentId;
      at = next ? all.find((o) => o.id === next) : undefined;
    }
    return false;
  };
  switch (them.relation) {
    case 'child':
      if (m.relation === 'parent') return 'grandparent';
      if (m.relation === 'grandparent') return 'ancestor';
      if (m.relation === 'ancestor') return m.treeParentId ? 'ancestor' : 'other';
      if (m.relation === 'sibling') return 'aunt_uncle';
      if (m.relation === 'child') return 'sibling';
      if (m.relation === 'grandchild')
        return through(m) ? 'child' : m.treeParentId ? 'niece_nephew' : 'other';
      if (m.relation === 'descendant' && through(m))
        return m.tier - them.tier === -2 ? 'grandchild' : 'descendant';
      return 'other';
    case 'parent':
      if (m.relation === 'child') return 'grandchild';
      if (m.relation === 'grandchild') return 'descendant';
      if (m.relation === 'descendant') return m.treeParentId ? 'descendant' : 'other';
      if (m.relation === 'sibling') return partly(m) || partly(them) ? 'other' : 'child';
      if (m.relation === 'grandparent')
        return through(m) || (!!m.branchSide && m.branchSide === them.branchSide)
          ? 'parent'
          : 'other';
      if (m.relation === 'ancestor' && through(m))
        return m.tier - them.tier === 2 ? 'grandparent' : 'ancestor';
      return 'other';
    case 'sibling':
      if (partly(them)) return 'other';
      if (m.relation === 'child') return 'niece_nephew';
      if (m.relation === 'spouse') return 'in_law';
      if (m.relation === 'grandchild' || m.relation === 'descendant') return 'other';
      return m.relation;
    case 'grandparent':
    case 'ancestor':
      return them.treeParentId === m.id ? 'child' : 'other';
    default:
      return 'other';
  }
}

const CLOSE = new Set<FamilyRelation>(['parent', 'child', 'spouse', 'sibling']);
const LINE = new Set<FamilyRelation>(['ancestor', 'descendant']);

/** Everybody on this list, from where one of them is standing. */
export function seenFrom(owner: Owner, them: FamilyMember, list: FamilyMember[]): FamilyMember[] {
  const first = inverseOf(owner, them);
  if (isAside(them)) return [first];
  const near = CLOSE.has(them.relation);
  const rest = list
    .filter((m) => m.id !== them.id && (!m.heroId || m.heroId !== them.heroId))
    .filter((m) => !isAside(m))
    // "Wayne Family" is not somebody.
    .filter((m) => m.role || m.heroId)
    .filter((m) => near || CLOSE.has(m.relation) || them.treeParentId === m.id)
    .map((m): FamilyMember => {
      const relation = relationTo(them, m, list);
      return {
        ...m,
        relation,
        tier: m.tier - them.tier,
        role: `${owner.name}’s ${roleWords(m)}`,
        modifiers: them.relation === 'child' && relation === 'sibling' ? [...m.modifiers, ...them.modifiers] : m.modifiers, // prettier-ignore
        // Only so that it is known which of them there is a line to.
        treeParentId: LINE.has(relation) ? (m.treeParentId ?? first.id) : m.treeParentId,
      };
    });
  return [first, ...rest];
}

/** What somebody was written down as, without the rest of what was written with it. */
export function roleWords(m: Pick<FamilyMember, 'role' | 'relation'>): string {
  const said = m.role
    .replace(/^.*\)\s*\(/, '')
    // "father): Sui-San (mother" was two people in one line, and this is the first of them.
    .replace(/^([^(]*)\).*$/, '$1')
    .split(',')[0]
    .trim();
  return said || m.relation.replace(/_/g, ' or ');
}

/** The list that says the most about somebody: a parent's, then a child's, then the others. */
const BEST: FamilyRelation[] = ['child', 'parent', 'sibling', 'spouse', 'grandchild', 'grandparent', 'niece_nephew', 'aunt_uncle', 'cousin']; // prettier-ignore
export const bestList = <T extends { them: FamilyMember; fame: number }>(lists: T[]): T | null =>
  [...lists].sort((a, b) => {
    const at = ({ them }: T) => {
      const i = BEST.indexOf(them.relation);
      return (i < 0 ? BEST.length : i) + (partly(them) && them.relation === 'sibling' ? 3 : 0);
    };
    return at(a) - at(b) || b.fame - a.fame;
  })[0] ?? null;

const called = (name: string | null) =>
  (name ?? '')
    .toLowerCase()
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean);

/**
 * Their own list, and whoever has them on theirs and is not on it. Whoever anybody has just
 * come from is always there to go back to. Somebody who is on it as a name and nothing else is
 * given the page that says it is about them: "Jason Todd / Red Hood" is there as Robin II.
 */
export function withOwners(own: FamilyMember[], owners: { owner: Owner; them: FamilyMember }[]) {
  const close = owners.filter(({ them }) => CLOSE.has(them.relation));
  const used = new Set(own.map((m) => m.heroId));
  const list = own.map((m): FamilyMember => {
    if (m.heroId) return m;
    const names = called(m.name);
    const found = close.find(
      ({ owner }) =>
        !used.has(owner.id) &&
        [...called(owner.name), ...called(owner.realName)].some((name) => names.includes(name)),
    );
    if (!found) return m;
    used.add(found.owner.id);
    const { heroId, pageName, heroImage, painted, heroAvatar, heroPower, heroAlignment } = inverseOf(found.owner, found.them); // prettier-ignore
    return { ...m, heroId, pageName, heroImage, painted, heroAvatar, heroPower, heroAlignment };
  });
  const names = new Set(own.flatMap((m) => called(m.name)));
  for (const { owner, them } of close) {
    if (used.has(owner.id) || [...called(owner.name), ...called(owner.realName)].some((n) => names.has(n))) continue; // prettier-ignore
    used.add(owner.id);
    list.push({ ...inverseOf(owner, them), position: 99 });
  }
  return list;
}
