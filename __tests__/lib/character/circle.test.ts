import { circleOf, closestFirst, together } from '../../../src/lib/character/circle';
import type { RelatedHeroCard } from '../../../src/lib/db/heroes';
import { famousPair } from '../../../src/lib/debate/famous';

const who = (id: string, name: string, alignment = 'good') =>
  ({ id, name, alignment, publisher: 'DC Comics' }) as RelatedHeroCard;
const [JOKER, SUPERMAN, HARLEY, NOBODY] = [who('370', 'Joker', 'bad'), who('644', 'Superman'), who('309', 'Harley Quinn', 'bad'), who('zz', 'Nobody', 'bad')]; // prettier-ignore
const none = { kin: new Set<string>(), against: new Set<string>() };

describe('everybody in their life', () => {
  it('leaves out what they have none of, and whoever has no page', () => {
    const known = new Map([['Joker', JOKER]]);
    const names = { enemy: ['Joker', 'Somebody Else'], ally: ['Nobody at all'], teammate: [] };
    expect(circleOf({ publisher: 'DC Comics', alignment: 'good' }, names, known)).toMatchObject([
      { key: 'enemy', people: [JOKER] },
    ]);
  });

  it('has the fight everybody knows first, and whoever cannot be stood there last', () => {
    const people = [NOBODY, SUPERMAN, HARLEY, JOKER];
    const order = closestFirst('69', { key: 'enemy', people }, none);
    expect(order[0]).toBe(JOKER);
    expect(order[3]).toBe(NOBODY);
    expect(famousPair('370', '69')).toBe(true);
    expect(famousPair('69', '644')).toBe(false);
  });

  it('has a friend who is also an enemy after the ones who are only friends', () => {
    const order = closestFirst('69', { key: 'ally', people: [SUPERMAN, NOBODY] }, { ...none, against: new Set(['644']) }); // prettier-ignore
    expect(order).toEqual([NOBODY, SUPERMAN]);
  });
});

describe('two of them on a stage', () => {
  const room = { width: 390, height: 310, head: 105 };

  it('has enemies facing each other, as big as each other and level', () => {
    const { hers, theirs, light } = together('69', '370', true, room)!;
    expect(hers.x + hers.w / 2).toBeLessThan(theirs!.x + theirs!.w / 2);
    expect(light).toBe(195);
  });

  it('has friends side by side, with the light off to where they are', () => {
    const { theirs, light } = together('69', '644', false, room)!;
    expect(theirs).not.toBeNull();
    expect(light).not.toBe(195);
  });

  it('puts somebody nobody has cut out in a window, and somebody with no stage on none', () => {
    const placed = together('69', 'zz', true, room)!;
    expect(placed.theirs).toBeNull();
    expect(placed.frame.x + placed.frame.w).toBeLessThanOrEqual(390);
    expect(together('zz', '69', true, room)).toBeNull();
  });
});
