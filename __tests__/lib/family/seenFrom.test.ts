import { bestList, inverseOf, roleWords, seenFrom, withOwners, type Owner } from '../../../src/lib/family/seenFrom'; // prettier-ignore
import type { FamilyMember, FamilyRelation } from '../../../src/lib/family/types';

const kin = (id: string, name: string, relation: FamilyRelation, tier: number, role: string, more: Partial<FamilyMember> = {}) => ({ id, name, alias: null, role, relation, tier, modifiers: [], status: null, position: 0, heroId: null, heroImage: null, heroAvatar: null, treeParentId: null, branchSide: null, ...more }) as unknown as FamilyMember; // prettier-ignore
const BATMAN: Owner = { id: '69', name: 'Batman', realName: 'Bruce Wayne', gender: 'Male', image: null, painted: true, avatar: null, power: 60, alignment: 'good' }; // prettier-ignore
const THOMAS = kin('t', 'Thomas Wayne', 'parent', 1, 'father');
const PATRICK = kin('p', 'Patrick Wayne', 'grandparent', 2, 'grandfather');
const DAMIAN = kin('d', 'Damian Wayne', 'child', -1, 'son', { heroId: '564' });
const DICK = kin('g', 'Dick Grayson', 'child', -1, 'adopted son', { heroId: 'cv-1691' });
const ALFRED = kin('a', 'Alfred Pennyworth', 'other', 9, 'butler');
const LIST = [THOMAS, PATRICK, DAMIAN, DICK, ALFRED];
const seen = (them: FamilyMember) => Object.fromEntries(seenFrom(BATMAN, them, LIST).map((m) => [m.name, [m.relation, m.tier]])); // prettier-ignore

describe('a family from where one of them stands', () => {
  it('has whoever’s list it is as what they are to them', () => {
    expect(inverseOf(BATMAN, DAMIAN)).toMatchObject({ role: 'father', relation: 'parent', tier: 1, heroId: '69' }); // prettier-ignore
    expect(inverseOf(BATMAN, DICK).role).toBe('adoptive father');
    expect(inverseOf({ ...BATMAN, gender: null }, DAMIAN).role).toBe('parent');
  });

  it('works out his son’s grandfather and brother, and leaves out who it cannot', () => {
    expect(seen(DAMIAN)).toEqual({
      Batman: ['parent', 1],
      'Thomas Wayne': ['grandparent', 2],
      'Patrick Wayne': ['ancestor', 3],
      'Dick Grayson': ['sibling', 0],
    });
  });

  it('says whose they are and not what they might be', () => {
    const [, thomas] = seenFrom(BATMAN, DAMIAN, LIST);
    expect(thomas.role).toBe('Batman’s father');
  });

  it('takes the first of two who were written down as one', () => {
    expect(roleWords({ role: 'father): Sui-San (mother', relation: 'parent' })).toBe('father');
    expect(roleWords({ role: 'mother (deceased)', relation: 'parent' })).toBe('mother (deceased)');
  });

  it('does not make a parent of somebody’s of a grandfather on the other side', () => {
    expect(seen(THOMAS)['Patrick Wayne']).toEqual(['other', 1]);
    const known = LIST.map((m) => (m === THOMAS ? { ...THOMAS, branchSide: 'paternal' } : m === PATRICK ? { ...PATRICK, branchSide: 'paternal' } : m)) as FamilyMember[]; // prettier-ignore
    const patrick = seenFrom(BATMAN, known[0], known).find((m) => m.name === 'Patrick Wayne');
    expect(patrick).toMatchObject({ relation: 'parent', tier: 1 });
  });

  it('goes by a parent’s list before a cousin’s, and the better known of two', () => {
    const lists = [
      { them: kin('1', 'x', 'cousin', 0, 'cousin'), fame: 99, whose: 'cousin' },
      { them: kin('2', 'x', 'child', -1, 'son'), fame: 10, whose: 'father' },
      { them: kin('3', 'x', 'child', -1, 'son'), fame: 40, whose: 'mother' },
    ];
    expect(bestList(lists)?.whose).toBe('mother');
    expect(bestList([])).toBeNull();
  });
});

describe('somebody’s own list', () => {
  const RED: Owner = { ...BATMAN, id: '562', name: 'Robin II', realName: 'Jason Todd' };

  it('always has the way back to whoever has them on theirs', () => {
    const list = withOwners([kin('m', 'Mary Grayson', 'parent', 1, 'mother')], [{ owner: BATMAN, them: DICK }]); // prettier-ignore
    expect(list.map((m) => m.name)).toEqual(['Mary Grayson', 'Batman']);
  });

  it('does not have them twice, by either of their names', () => {
    const owners = [{ owner: BATMAN, them: DICK }];
    expect(withOwners([kin('b', 'Bruce Wayne', 'parent', 1, 'adoptive father')], owners)).toEqual([expect.objectContaining({ name: 'Bruce Wayne', heroId: '69' })]); // prettier-ignore
    expect(withOwners([kin('b', 'Bruce', 'parent', 1, 'father', { heroId: '69' })], owners)).toHaveLength(1); // prettier-ignore
  });

  it('gives a name on it the page that is about them', () => {
    const jason = kin('j', 'Jason Todd / Red Hood', 'sibling', 0, 'adopted brother');
    const [found] = withOwners([jason], [{ owner: RED, them: kin('x', 'Dick Grayson', 'sibling', 0, 'brother') }]); // prettier-ignore
    expect(found).toMatchObject({ name: 'Jason Todd / Red Hood', heroId: '562', role: 'adopted brother' }); // prettier-ignore
  });
});
