import { figureOf } from '../../../src/lib/game/figures';
import { fightOf, LANDING_FIGHTS } from '../../../src/lib/landing/fights';

const names = (pair: ReturnType<typeof fightOf>) => pair?.map((who) => who.name);

describe('the fights on the landing page', () => {
  it('has the numbers and a cut-out for everybody in them', () => {
    expect(LANDING_FIGHTS).toHaveLength(6);
    for (const who of LANDING_FIGHTS.flat()) expect(figureOf(who.id)).toBeTruthy();
  });

  it('puts your favourite against one of their enemies', () => {
    expect(names(fightOf('69', ['370']))).toEqual(['Batman', 'Joker']);
  });

  it('finds somebody near them when none of their enemies can stand there', () => {
    const pair = fightOf('69', ['nobody']);
    expect(pair?.[0].name).toBe('Batman');
    expect(pair?.[1].id).not.toBe('69');
    expect(figureOf(pair![1].id)).toBeTruthy();
  });

  it('has none for somebody whose numbers are not here', () => {
    expect(fightOf('nobody', ['370'])).toBeNull();
  });
});
