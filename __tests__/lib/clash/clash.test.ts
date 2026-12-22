import {
  SQUADS,
  TESTS,
  clashFor,
  clashSlug,
  findSquad,
  handAfter,
  lineups,
  obvious,
  outcome,
  parseClash,
  planClash,
  scoreOf,
  standouts,
  type Fighter,
  type Squad,
} from '../../../src/lib/clash/clash';
import data from '../../../src/lib/clash/squads.json';

const DAY = 86_400_000;
const START = Date.UTC(2026, 11, 22);
const dates = Array.from({ length: data.pairs.length + 1 }, (_, i) =>
  new Date(START + i * DAY).toISOString().slice(0, 10),
);
const made = (id: string, rows: number[][]): Squad => ({
  id,
  name: id,
  fighters: rows.map((stats, i): Fighter => ({
    id: `${id}${i}`,
    name: `${id}${i}`,
    stats,
    tint: '#000',
    ar: 1,
    art: null,
  })),
});

describe('the squads', () => {
  it('are five different people each, with every number present', () => {
    for (const s of SQUADS) {
      expect(new Set(s.fighters.map((f) => f.id)).size).toBe(5);
      for (const f of s.fighters) {
        expect(f.stats).toHaveLength(TESTS.length);
        expect(f.stats.every((n) => n > 0 && n <= 100)).toBe(true);
        expect(f.tint).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it('never put the same person on both sides, or leave fewer than five tests', () => {
    for (const [a, b] of data.pairs) {
      const [x, y] = [findSquad(a), findSquad(b)] as [Squad, Squad];
      expect(x.fighters.some((f) => y.fighters.some((g) => g.id === f.id))).toBe(false);
      expect(new Set([x.skip, y.skip].filter(Boolean)).size).toBeLessThan(2);
    }
  });
});

describe('the day', () => {
  it('gives everybody the same pairing, and moves on overnight', () => {
    expect(clashSlug(clashFor('2026-12-22'))).toBe('avengers-vs-justice-league');
    expect(clashFor('2026-12-23')).not.toEqual(clashFor('2026-12-22'));
    expect(clashFor(dates[data.pairs.length])).toEqual(clashFor(dates[0]));
    expect(clashFor('2026-12-01')[0].fighters).toHaveLength(5);
  });

  it('reads its own links, the old ones, and nothing else', () => {
    const today = clashFor('2026-12-25');
    expect(parseClash(clashSlug(today))).toEqual(today);
    expect(parseClash('avengers-vs-justice-league-of-america')?.[1].name).toBe('Justice League');
    expect(parseClash('avengers-vs-avengers')).toBeNull();
    expect(parseClash('avengers-vs-nobody')).toBeNull();
    expect(parseClash('avengers')).toBeNull();
  });
});

describe('the plan', () => {
  it('can be won by thinking and not by luck, from either side, every day', () => {
    const lost: string[] = [];
    const solved: string[] = [];
    for (const date of dates.slice(0, data.pairs.length)) {
      const [a, b] = clashFor(date);
      for (const [mine, theirs] of [
        [a, b],
        [b, a],
      ]) {
        const plan = planClash(mine, theirs, clashSlug([a, b]));
        expect(new Set(plan.tests).size).toBe(5);
        expect(new Set(plan.foes).size).toBe(5);
        expect(plan.tests).not.toContain(mine.skip);
        expect(plan.tests).not.toContain(theirs.skip);
        const { best, mean } = lineups(mine.fighters, theirs.fighters, plan);
        if (best < 3 || mean > 3.4) lost.push(`${date} ${mine.id}: ${best}, ${mean.toFixed(1)}`);
        if (obvious(mine.fighters, theirs.fighters, plan) > 3) solved.push(`${date} ${mine.id}`);
      }
    }
    expect(lost).toEqual([]);
    // Matching badges to tests should rarely be all there is to it.
    expect(solved.length).toBeLessThan(data.pairs.length / 5);
  });

  it('is the same battle for everybody', () => {
    const [a, b] = clashFor('2026-12-22');
    expect(planClash(a, b, 'x')).toEqual(planClash(a, b, 'x'));
    expect(planClash(a, b, 'x')).not.toEqual(planClash(a, b, 'y'));
  });

  it('copes with drafted sides of different sizes', () => {
    const two = made('a', [
      [90, 10, 10, 10, 10, 10],
      [10, 90, 10, 10, 10, 10],
    ]);
    const one = made('b', [[50, 50, 50, 50, 50, 50]]);
    expect(planClash(two, one, 'x').foes).toEqual([0, 0, 0]);
    expect(planClash(one, two, 'x').tests).toHaveLength(3);
  });
});

describe('the rules', () => {
  const [strong, quick] = made('s', [
    [90, 10, 50, 50, 50, 50],
    [10, 90, 50, 50, 50, 50],
  ]).fighters;

  it('decides a round on the one number', () => {
    expect(outcome(strong, quick, 'strength')).toBe('win');
    expect(outcome(strong, quick, 'speed')).toBe('loss');
    expect(outcome(strong, quick, 'brains')).toBe('draw');
    expect(scoreOf(['win', 'draw', 'loss', 'win'])).toEqual({ mine: 2, theirs: 1 });
  });

  it('spends each fighter once, then deals a small squad back in', () => {
    expect(handAfter(5, [2, 0])).toEqual([1, 3, 4]);
    expect(handAfter(2, [1])).toEqual([0]);
    expect(handAfter(2, [1, 0])).toEqual([0, 1]);
  });

  it('gives each member a badge of their own', () => {
    const avengers = findSquad('avengers') as Squad;
    const badges = standouts(avengers.fighters, [
      'strength',
      'speed',
      'brains',
      'toughness',
      'skill',
    ]);
    expect(new Set(badges).size).toBe(5);
    expect(badges[avengers.fighters.findIndex((f) => f.name === 'Captain America')]).toBe('skill');
  });
});
