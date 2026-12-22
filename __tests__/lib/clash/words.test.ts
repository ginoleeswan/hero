import { headlineFor, stampFor, verdictFor } from '../../../src/lib/clash/words';
import { draftSquad, statsOf, type RosterHero } from '../../../src/lib/clash/draft';
import {
  SQUADS,
  clashDay,
  clashFor,
  clashesAfter,
  type Fighter,
} from '../../../src/lib/clash/clash';
import { buildClashShare } from '../../../src/lib/game/shareGrid';

const fighter = (n: number): Fighter => ({
  id: `${n}`,
  name: `${n}`,
  stats: [n, n, n, n, n, n],
  tint: '#000000',
  ar: 0.7,
  art: null,
});
const hero = (over: Partial<RosterHero>): RosterHero => ({
  id: '1',
  name: 'One',
  portrait_url: 'p.jpg',
  image_url: 'i.jpg',
  intelligence: 10,
  strength: 20,
  speed: 30,
  durability: 40,
  power: 50,
  combat: 60,
  ...over,
});

describe('what the ending says', () => {
  it('names the winner and the score, whoever it was', () => {
    expect(headlineFor({ mine: 3, theirs: 2 }, 'X-Men')).toBe('You won 3–2');
    expect(headlineFor({ mine: 1, theirs: 3 }, 'X-Men')).toBe('X-Men won 3–1');
    expect(headlineFor({ mine: 2, theirs: 2 }, 'X-Men')).toBe('All square, 2–2');
  });

  it('only says a battle could have been won when it could', () => {
    expect(verdictFor({ mine: 5, theirs: 0 }, 5, 5)).toMatch(/Flawless/);
    expect(verdictFor({ mine: 1, theirs: 4 }, 1, 5)).toBe('That squad can’t do any better.');
    expect(verdictFor({ mine: 1, theirs: 4 }, 4, 5)).toBe('It can be won. Best possible: 4.');
  });

  it('keeps its stickers for wins worth one', () => {
    const even: [Fighter[], Fighter[]] = [[fighter(50)], [fighter(50)]];
    const under: [Fighter[], Fighter[]] = [[fighter(40)], [fighter(70)]];
    expect(stampFor({ mine: 5, theirs: 0 }, 5, under)).toBe('flawless');
    expect(stampFor({ mine: 3, theirs: 2 }, 5, under)).toBe('upset');
    expect(stampFor({ mine: 4, theirs: 1 }, 5, even)).toBe('ko');
    expect(stampFor({ mine: 3, theirs: 2 }, 5, even)).toBeNull();
    expect(stampFor({ mine: 1, theirs: 4 }, 5, under)).toBeNull();
  });

  it('shares the result without saying who was sent where', () => {
    const text = buildClashShare({
      mine: 'Avengers',
      theirs: 'Justice League',
      outcomes: ['win', 'loss', 'draw'],
      link: 'https://mythique.app/versus/team/x',
    });
    expect(text).toContain('Avengers');
    expect(text).toContain('https://mythique.app/versus/team/x');
  });
});

describe('teams somebody built', () => {
  it('stores the numbers in the order the rounds read them', () => {
    expect(statsOf(hero({}))).toEqual([20, 30, 10, 40, 50, 60]);
  });

  it('fills a missing number with the middle of the others', () => {
    expect(statsOf(hero({ speed: null, power: null }))[1]).toBe(33);
    const blank = { intelligence: null, strength: null, speed: null };
    const none = hero({ ...blank, durability: null, power: null, combat: null });
    expect(statsOf(none)).toEqual([50, 50, 50, 50, 50, 50]);
  });

  it('knows who has been cut out, and has a picture of everybody', () => {
    const squad = draftSquad([hero({ id: '149' }), hero({ id: 'nobody', name: 'Two' })]);
    expect(squad.name).toBe('Team One');
    expect(squad.fighters[0].ar).toBeGreaterThan(0.4);
    expect(squad.fighters[1].ar).toBeNull();
    expect(squad.fighters.map((f) => f.art)).toEqual(['p.jpg', 'p.jpg']);
    expect(draftSquad([hero({})]).name).toBe('One');
  });

  it('has a figure and a painting for everybody in a ready-made squad', () => {
    const all = SQUADS.flatMap((s) => s.fighters);
    expect(all.filter((f) => f.ar === null || !f.art).map((f) => f.name)).toEqual([]);
  });

  it('calls a squad by its own name when all five are in it', () => {
    const [avengers] = SQUADS;
    const five = [...avengers.fighters].reverse().map((f) => hero({ id: f.id, name: f.name }));
    expect(draftSquad(five).name).toBe('Avengers');
    expect(draftSquad(five.slice(1)).name).toMatch(/^Team /);
  });
});

it('lists the battles after today, in order', () => {
  const after = clashesAfter('2026-12-22', 3);
  expect(after[0]).toEqual(clashFor('2026-12-23'));
  expect(after[2]).toEqual(clashFor('2026-12-25'));
  expect(clashDay(Date.UTC(2026, 11, 22, 23, 59))).toBe('2026-12-22');
});
