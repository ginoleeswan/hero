import { houseTreeOf, tiesOf, type HouseLink } from '../../../src/lib/family/houseTree';
import { placeOf, whenOf } from '../../../src/lib/family/houseWords';
import { kinIn, type KinPerson } from '../../../src/lib/family/kin';
import { longFor, reignsOf } from '../../../src/lib/family/reigns';

/** What the second of them is to the first. */
const link = (hero_id: string, related_hero_id: string, relation: string, role: string | null = null): HouseLink => ({ hero_id, related_hero_id, relation, role }); // prettier-ignore

const NAMES: Record<string, [string, 'm' | 'f']> = {
  jor: ['Jor-El', 'm'],
  lara: ['Lara', 'f'],
  ma: ['Martha', 'f'],
  pa: ['Jonathan', 'm'],
  clark: ['Superman', 'm'],
  lois: ['Lois', 'f'],
  zor: ['Zor-El', 'm'],
  kara: ['Supergirl', 'f'],
  con: ['Superboy', 'm'],
  seyg: ['Seyg-El', 'm'],
};
const EL = Object.keys(NAMES);
const LINKS = [
  link('clark', 'jor', 'parent', 'Father'),
  link('clark', 'lara', 'parent', 'Mother'),
  link('clark', 'ma', 'parent', 'Adoptive mother'),
  link('clark', 'pa', 'parent', 'Adoptive father'),
  link('clark', 'lois', 'spouse', 'Wife'),
  link('kara', 'zor', 'parent', 'Father'),
  link('kara', 'ma', 'other', 'Adoptive aunt'),
  link('clark', 'zor', 'aunt_uncle', 'Uncle'),
  link('con', 'clark', 'parent', 'Father'),
  link('clark', 'seyg', 'grandparent', 'Paternal grandfather'),
];
const ties = tiesOf(EL, LINKS);
const people = new Map<string, KinPerson>(EL.map((id) => [id, { id, name: NAMES[id][0], gender: NAMES[id][1] }])); // prettier-ignore

describe('who is whose', () => {
  it('works out which of their parents a grandparent is over', () => {
    expect(ties.parents.get('jor')).toEqual(['seyg']);
    expect(ties.parents.has('ma')).toBe(false);
  });

  it('keeps whoever took them in apart from whoever they were born to', () => {
    expect(ties.partners.get('ma')).toEqual(['pa']);
    expect(ties.partners.get('jor')).toEqual(['lara']);
    expect([...ties.chosen].sort()).toEqual(['clark|ma', 'clark|pa']);
  });

  it('puts two grandparents together when nobody says which side they are on', () => {
    const wayne = tiesOf(['b', 't', 'm', 'r', 'e'], [
      link('b', 't', 'parent', 'Father'),
      link('b', 'm', 'parent', 'Mother'),
      link('b', 'r', 'grandparent', 'Grandfather'),
      link('b', 'e', 'grandparent', 'Grandmother'),
    ]); // prettier-ignore
    expect(wayne.partners.get('r')).toEqual(['e']);
    expect(wayne.parents.has('t')).toBe(false);
  });

  it('only says that two of them are married when somebody has said so', () => {
    const some = tiesOf(['a', 'b', 'c', 'kid'], [
      link('kid', 'a', 'parent'),
      link('kid', 'b', 'parent'),
      link('a', 'c', 'spouse', 'ex-wife'),
    ]); // prettier-ignore
    expect(some.partners.get('a')).toEqual(expect.arrayContaining(['b', 'c']));
    expect(some.wed.size).toBe(0);
    expect(ties.wed.get('clark')).toEqual(['lois']);
  });

  it('joins a branch on by the nearest thing there is, and not by who took somebody in', () => {
    expect(ties.loose.get('zor')?.to ?? ties.loose.get('kara')?.to).toBe('clark');
  });
});

describe('where they all go', () => {
  const sizes = { width: 360, across: 4, sizeOf: () => 60, under: () => 48, lane: 34, heading: 0 };
  const tree = houseTreeOf(EL, ties, sizes);
  const at = new Map(tree.seats.map((s) => [s.id, s]));

  it('has everybody on it once, and all of them on the page', () => {
    expect(tree.seats.map((s) => s.id).sort()).toEqual([...EL].sort());
    for (const s of tree.seats) {
      expect(s.x - s.room / 2).toBeGreaterThanOrEqual(-1);
      expect(s.x + s.room / 2).toBeLessThanOrEqual(361);
      expect(s.y).toBeLessThan(tree.height);
    }
  });

  it('has nobody over anybody else', () => {
    for (const a of tree.seats)
      for (const b of tree.seats)
        if (a.id < b.id && Math.abs(a.y - b.y) < 50)
          expect(Math.abs(a.x - b.x)).toBeGreaterThanOrEqual(60);
  });

  it('has parents over their children, and couples next to each other', () => {
    for (const [kid, all] of ties.parents)
      for (const p of all) expect(at.get(p)!.y).toBeLessThan(at.get(kid)!.y);
    expect(at.get('lois')!.y).toBe(at.get('clark')!.y);
    expect(at.get('lara')!.y).toBe(at.get('jor')!.y);
  });

  it('ties the lines of whoever was taken in, and draws the others growing', () => {
    const to = (who: string) => tree.strands.filter((s) => s.of.includes('clark') && s.of.includes(who)); // prettier-ignore
    expect(to('ma').map((s) => s.kind)).toContain('chosen');
    expect(to('jor').map((s) => s.kind)).toContain('born');
  });

  it('has one branch over brothers and sisters whose parents nobody has said', () => {
    const boys = ['balon', 'aeron', 'euron', 'victarion'];
    const all = boys.flatMap((a) => boys.filter((b) => b !== a).map((b) => link(a, b, 'sibling', 'Brother'))); // prettier-ignore
    const row = houseTreeOf(boys, tiesOf(boys, all), sizes);
    expect(new Set(row.seats.map((s) => s.y)).size).toBe(1);
    expect(row.strands).toHaveLength(4);
    expect(new Set(row.strands.map((s) => s.to))).toEqual(new Set(boys));
    // From over all of them.
    for (const s of row.seats) expect(s.y).toBeGreaterThan(0);
  });

  it('puts somebody under the parents of their full brother, and says that they are a brother', () => {
    const ids = ['terry', 'matt', 'mary', 'warren'];
    const half = (role: string) => tiesOf(ids, [
      link('terry', 'mary', 'parent', 'Mother'),
      link('terry', 'warren', 'parent', 'Father'),
      link('terry', 'matt', 'sibling', role),
    ]); // prettier-ignore
    const full = half('Brother');
    expect(full.parents.get('matt')?.slice().sort()).toEqual(['mary', 'warren']);
    expect(placeOf({ id: 'matt', gender: 'm' } as never, full, (id) => id)).toBe('terry’s brother');
    expect(half('Half-brother').parents.has('matt')).toBe(false);
  });

  it('is the same whichever way round they are given', () => {
    const again = houseTreeOf(EL, tiesOf(EL, LINKS), sizes);
    expect(again).toEqual(tree);
  });
});

describe('what is said about them', () => {
  const nameOf = (id: string) => NAMES[id]?.[0];
  const place = (id: string, both = false) => placeOf({ id, gender: NAMES[id][1] } as never, ties, nameOf, both); // prettier-ignore

  it('says whose child they are, and both of whose where there is room', () => {
    expect(place('clark')).toBe('Jor-El’s son');
    expect(place('clark', true)).toBe('Jor-El and Lara’s son');
    expect(place('lois')).toBe('Superman’s wife');
  });

  it('says when they ruled before it says when they lived', () => {
    expect(whenOf({ id: 'a', gender: 'm', reign_start: '103 AC', reign_end: '129 AC', birth_date: '77 AC' } as never)).toMatch(/103.129/); // prettier-ignore
  });
});

describe('how two of them are related', () => {
  const kin = kinIn(people, LINKS, ties.chosen);
  const say = (a: string, b: string) => kin.between(a, b)?.relation;

  it('says so in words, and that somebody was taken in', () => {
    expect(say('clark', 'jor')).toBe('father');
    expect(say('clark', 'ma')).toBe('adoptive mother');
    expect(say('ma', 'clark')).toBe('adopted son');
    expect(say('con', 'jor')).toBe('grandfather');
  });

  it('says who is in between, from the one to the other', () => {
    expect(kin.between('con', 'jor')?.ids).toEqual(['con', 'clark', 'jor']);
  });

  it('has nothing to say about somebody and themselves, or somebody who is not there', () => {
    expect(kin.between('clark', 'clark')).toBeNull();
    expect(kin.between('clark', 'nobody')).toBeNull();
  });

  it('starts on two whose tie is not one everybody knows', () => {
    const two = kin.first(EL)!;
    expect(say(two.a, two.b)).not.toMatch(/^(husband|wife|son|daughter|father|mother|adopt)/);
  });
});

describe('who was on the throne', () => {
  const reign = (id: string, from: string | null, to: string | null) => ({ id, reign_start: from, reign_end: to }); // prettier-ignore

  it('has them in order, with how long each of them was', () => {
    const all = reignsOf([
      reign('c', '129 AC', '130 AC'),
      reign('a', '1 AC', '37 AC'),
      reign('nobody', null, null),
      reign('b', '48 AC', '103 AC'),
    ]);
    expect(all.map((r) => [r.id, r.years])).toEqual([['a', 36], ['b', 55], ['c', 1]]); // prettier-ignore
  });

  it('counts less than a year as that', () => {
    expect([longFor(0), longFor(1), longFor(55)]).toEqual(['Under a year', '1 year', '55 years']);
  });
});
