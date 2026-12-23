import { bestFirst, fightsFor, fightsOf, KINDS, PEOPLE } from '../../../src/lib/arena/board';
import { stands } from '../../../src/lib/debate/stands';
import type { HeroLite, Matchup } from '../../../src/lib/discovery';

const who = (id: string): HeroLite => ({ id, name: id, portrait_url: null });
const fight = (a: string, b: string): Matchup => ({ a: who(a), b: who(b) });
const NOBODY = 'not-a-hero';

describe('the board', () => {
  it('only has people on it who can be drawn', () => {
    expect(PEOPLE.length).toBeGreaterThanOrEqual(12);
    expect(PEOPLE.filter((p) => !stands(p.id))).toEqual([]);
    expect(KINDS.flatMap((k) => k.who).filter((id) => !stands(id))).toEqual([]);
  });

  it('has everybody once', () => {
    expect(new Set(PEOPLE.map((p) => p.id)).size).toBe(PEOPLE.length);
  });

  it('puts the ones that can be drawn first, and leaves the rest in their order', () => {
    const list = [
      fight(NOBODY, '69'),
      fight('149', '423'),
      fight('644', '69'),
      fight('332', '659'),
    ];
    expect(bestFirst(list).map((m) => m.a.id)).toEqual(['644', '332', '149', NOBODY]);
    expect(list[0].a.id).toBe(NOBODY);
  });

  it('shows no more than there is room for', () => {
    expect(
      fightsOf([fight('644', '69'), fight('332', '659'), fight('620', '687')], 2),
    ).toHaveLength(2);
  });

  it('is always them against somebody else', () => {
    const fights = fightsFor(who('69'), [who('69'), who(NOBODY), who('370')], 8);
    expect(fights.map((m) => [m.a.id, m.b.id])).toEqual([
      ['69', '370'],
      ['69', NOBODY],
    ]);
  });
});
