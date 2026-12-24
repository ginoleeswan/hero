import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { along, vineOf } from '../../../src/lib/family/vine';
import { BEND, kindOf, relationOf, treeOf } from '../../../src/lib/family/tree';
import { familyLine } from '../../../src/lib/family/line';
import HEADS from '../../../src/lib/family/heads.json';
import type { FamilyMember, FamilyRelation } from '../../../src/lib/family/types';

let n = 0;
const kin = (relation: FamilyRelation, tier: number, more: Partial<FamilyMember> = {}) => ({ id: `m${n++}`, name: `Somebody ${n}`, alias: null, role: relation, relation, tier, modifiers: [], status: null, position: n, heroId: null, heroImage: null, heroAvatar: null, treeParentId: null, branchSide: null, ...more }) as unknown as FamilyMember; // prettier-ignore
const all = (relation: FamilyRelation, tier: number, many: number) =>
  Array.from({ length: many }, () => kin(relation, tier));
const PHONE = { width: 350, wide: false };
const DESK = { width: 1184, wide: true };
const BOTH = [
  ['phone', PHONE],
  ['desk', DESK],
  ['phone, on their own page', { ...PHONE, grand: true }],
  ['desk, on their own page', { ...DESK, grand: true }],
] as const;
const big = () => [...all('grandparent', 2, 4), ...all('parent', 1, 3), ...all('sibling', 0, 5), kin('spouse', 0), ...all('child', -1, 6), ...all('grandchild', -2, 4)]; // prettier-ignore

describe('a family tree', () => {
  it.each(BOTH)(
    'has whoever came before above them and whoever came after below, on a %s',
    (_, sizes) => {
      const [mother, son, gran] = [kin('parent', 1), kin('child', -1), kin('grandparent', 2)];
      const { seats, height } = treeOf([son, mother, gran], sizes);
      const at = (m: FamilyMember | null) => seats.find((s) => s.member === m)!.y;
      expect(at(gran)).toBeLessThan(at(mother));
      expect(at(mother)).toBeLessThan(at(null));
      expect(at(null)).toBeLessThan(at(son));
      expect(height).toBeGreaterThan(at(son));
    },
  );

  it.each(BOTH)(
    'forgets nobody in a big family on a %s, and has nobody on top of anybody',
    (_, sizes) => {
      const family = big();
      const { seats, listed } = treeOf(family, sizes);
      expect(seats.filter((s) => s.member).length + listed.length).toBe(family.length);
      expect(new Set(seats.map((s) => s.member?.id)).size).toBe(seats.length);
      for (const s of seats) {
        expect(s.x - s.w / 2).toBeGreaterThanOrEqual(-8);
        expect(s.x + s.w / 2).toBeLessThanOrEqual(sizes.width + 8);
        for (const o of seats)
          if (o !== s && Math.abs(o.y - s.y) < (o.w + s.w) / 2)
            expect(Math.abs(o.x - s.x)).toBeGreaterThanOrEqual((o.w + s.w) / 2 - 1);
      }
    },
  );

  it('goes as far back as they do, and says how much of it is not here', () => {
    const line = Array.from({ length: 12 }, (_, i) =>
      kin(i === 0 ? 'parent' : i === 1 ? 'grandparent' : 'ancestor', i + 1),
    );
    // Each of them hangs from whoever is nearer, and the ninth is as real as the others.
    line.forEach((one, i) => (one.treeParentId = line[i - 1]?.id ?? null));
    const whole = treeOf(line, PHONE);
    expect(whole.seats).toHaveLength(13);
    expect(whole.listed).toHaveLength(0);
    expect(whole.rows.filter((r) => r.label)).toHaveLength(12);
    expect(whole.deeper).toBe(0);
    const near = treeOf(line, { ...PHONE, near: 2 });
    expect(near.seats.filter((s) => s.member)).toHaveLength(2);
    expect(near.deeper).toBe(10);
  });

  it('has somebody who is in no generation beside it, and not nine of them up', () => {
    const [clone, butler] = [kin('clone', 9), kin('other', 9)];
    expect(treeOf([kin('parent', 1), clone, butler], PHONE).listed).toEqual([clone, butler]);
  });

  it('does not have a sister-in-law down as belonging to the husband', () => {
    const vision = kin('spouse', 0);
    const crystal = kin('in_law', 0, { treeParentId: vision.id });
    const { seats, strands } = treeOf([vision, crystal, kin('parent', 1)], PHONE);
    const hers = seats.find((s) => s.member === crystal)!;
    expect(hers).toBeDefined();
    const ends = strands.map((s) => s.path[s.path.length - 1]);
    expect(ends.some(([x, y]) => x === hers.x && y === hers.y)).toBe(false);
  });

  it('knows who was chosen, and says what somebody is in as few words as it can', () => {
    expect(kindOf(kin('child', -1, { role: 'adopted son' }))).toBe('chosen');
    expect(kindOf(kin('child', -1, { role: 'son' }))).toBe('born');
    expect(relationOf(kin('child', -1, { role: 'adopted son' })).toLowerCase()).toContain('son');
  });
});

describe('what a family is, in a line', () => {
  it('says so when all of the children were chosen, or most of them', () => {
    const son = (role: string) => kin('child', -1, { role });
    expect(familyLine([kin('parent', 1), son('adopted son'), son('adopted daughter')])).toBe('4 people across three generations. Both children were chosen, not born.'); // prettier-ignore
    expect(familyLine([kin('parent', 1), son('son'), son('adopted son'), son('ward')])).toBe('5 people across three generations. Two of the three children were chosen, not born.'); // prettier-ignore
  });

  it('says how many of them there is more to read about, and nothing it does not know', () => {
    expect(familyLine([kin('parent', 1, { heroId: 'a' }), kin('child', -1, { heroId: 'b' })])).toBe('3 people across three generations. Two of them have a story of their own.'); // prettier-ignore
    expect(familyLine([kin('sibling', 0)])).toBe('2 people.');
  });
});

describe('how it is drawn', () => {
  const wordsOf = (): [number, number] => [60, 36];
  const drawn = (family: FamilyMember[], sizes: typeof PHONE) => {
    const tree = treeOf(family, sizes);
    const bend = sizes.wide ? BEND.wide : BEND.narrow;
    return { tree, vine: vineOf(tree, { width: sizes.width, bend, leaf: 15, wordsOf }) };
  };

  it('is the same every time, with a branch to everybody who is on the line', () => {
    const family = big();
    const { tree, vine } = drawn(family, PHONE);
    expect(drawn(family, PHONE).vine).toEqual(vine);
    const reached = new Set(vine.limbs.map((l) => l.to?.member?.id).filter(Boolean));
    for (const s of tree.seats)
      if (s.member && ['parent', 'child'].includes(s.member.relation))
        // Of three on a phone the one in the middle is on the line itself.
        expect(reached.has(s.member.id) || s.x === PHONE.width / 2).toBe(true);
    expect(vine.leaves.length).toBeGreaterThan(8);
  });

  it.each([
    ['phone', PHONE],
    ['desk', DESK],
  ])('has no leaf over a face or a name on a %s', (_, sizes) => {
    const { tree, vine } = drawn(big(), sizes);
    for (const leaf of vine.leaves)
      for (const s of tree.seats) {
        const a = (leaf.turn * Math.PI) / 180;
        const [x, y] = [leaf.x + Math.cos(a) * leaf.size, leaf.y + Math.sin(a) * leaf.size];
        expect(Math.hypot((x - s.x) / (s.w * 0.5), (y - s.y) / (s.w * 0.5))).toBeGreaterThan(1);
        const under = Math.abs(x - s.x) < 30 && y > s.y + s.w / 2 && y < s.y + s.w / 2 + 36;
        expect(under).toBe(false);
      }
  });

  it('ties on whoever was taken in, once each, and nobody else', () => {
    const family = [kin('child', -1, { role: 'son' }), kin('child', -1, { role: 'adopted son' }), kin('child', -1, { role: 'ward' })]; // prettier-ignore
    expect(drawn(family, PHONE).vine.ties).toHaveLength(2);
    expect(drawn(all('child', -1, 3), PHONE).vine.ties).toHaveLength(0);
  });

  it('starts and ends where it was told to, however many corners there are', () => {
    const line = along([[0, 0], [0, 60], [90, 60], [90, 140]], 25); // prettier-ignore
    expect(line[0]).toEqual([0, 0]);
    const [x, y] = line[line.length - 1];
    expect(Math.hypot(x - 90, y - 140)).toBeLessThan(6);
  });

  it('has a head for everybody it says it has one for', () => {
    expect(new Set(HEADS).size).toBe(HEADS.length);
    for (const id of HEADS)
      expect([id, existsSync(join(__dirname, '../../../public/backup/kin', `${id}.avif`))]).toEqual([id, true]); // prettier-ignore
  });
});
