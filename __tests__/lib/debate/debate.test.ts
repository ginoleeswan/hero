import { stands } from '../../../src/lib/debate/stands';
import { SQUADS } from '../../../src/lib/clash/clash';
import {
  dealFight,
  debateWords,
  fighterOf,
  contender,
  judge,
  leader,
  leadAfter,
  winsFor,
  type Round,
} from '../../../src/lib/debate/debate';
import type { MatchupHero } from '../../../src/lib/matchup';
import type { HeroStats } from '../../../src/types';

const hero = (id: string, name: string, stats: (number | null)[]): MatchupHero => ({
  id,
  name,
  image_url: 'image',
  portrait_url: 'portrait',
  publisher: null,
  strength: stats[0],
  speed: stats[1],
  intelligence: stats[2],
  durability: stats[3],
  power: stats[4],
  combat: stats[5],
});
const cap = hero('149', 'Captain America', [19, 38, 69, 55, 60, 100]);
const magneto = hero('423', 'Magneto', [80, 27, 88, 84, 91, 80]);
const names = { a: cap.name, b: magneto.name };
const nobody = { pctA: 50, pctB: 50, usingVotes: false, votes: 1 };

it('gives each test to whoever has the bigger number', () => {
  const rounds = judge(cap, magneto);
  expect(rounds.map((r) => r.to)).toEqual(['b', 'a', 'b', 'b', 'b', 'a']);
  expect([winsFor(rounds, 'a'), winsFor(rounds, 'b')]).toEqual([2, 4]);
});

it('leaves out a test one of them has no number for, and calls level ones level', () => {
  const rounds = judge(
    hero('x', 'X', [null, 50, 10, 10, 10, 10]),
    hero('y', 'Y', [9, 50, 5, 5, 5, 5]),
  );
  expect(rounds).toHaveLength(5);
  expect(rounds[0]).toEqual({ test: 'speed', a: 50, b: 50, to: null });
  expect(judge(hero('x', 'X', Array(6).fill(null)), magneto)).toEqual([]);
});

describe('what it says back', () => {
  const rounds = judge(cap, magneto);

  it('says who won, and whether you called it', () => {
    expect(debateWords('b', names, rounds, nobody)).toEqual({
      title: 'Magneto wins',
      line: '4 rounds to 2. You called it.',
    });
    expect(debateWords('a', names, rounds, nobody)).toEqual({
      title: 'Magneto wins',
      line: '4 rounds to 2. You backed Captain America.',
    });
  });

  it('says how many were with you once there is a crowd', () => {
    const crowd = { pctA: 36, pctB: 64, usingVotes: true, votes: 40 };
    expect(debateWords('b', names, rounds, crowd).line).toBe(
      '4 rounds to 2. You called it, like 64% of voters.',
    );
    expect(debateWords('a', names, rounds, crowd).line).toBe(
      '4 rounds to 2. You backed Captain America, like 36% of voters.',
    );
  });

  it('copes with a tie, and with no numbers at all', () => {
    const level: Round[] = [
      { test: 'speed', a: 9, b: 1, to: 'a' },
      { test: 'power', a: 1, b: 9, to: 'b' },
    ];
    expect(leader(level)).toBeNull();
    expect(debateWords('a', names, level, nobody)).toEqual({
      title: 'Captain America, on your vote',
      line: 'The numbers can’t split them, so you did.',
    });
    expect(debateWords('a', names, [], nobody)).toEqual({
      title: 'You’re with Captain America',
      line: '',
    });
  });

  it('pushes the edge away from whoever is ahead, and never far', () => {
    expect(leadAfter(rounds, 0)).toBe(0);
    expect(leadAfter(rounds, 1)).toBeLessThan(0);
    expect(leadAfter(rounds, 2)).toBeCloseTo(0);
    expect(leadAfter([], 0)).toBe(0);
    for (let i = 0; i <= 6; i++) expect(Math.abs(leadAfter(rounds, i))).toBeLessThanOrEqual(1);
  });
});

it('takes somebody from the catalogue, and does not mistake unrated for nought', () => {
  const powerstats = {
    intelligence: '69',
    strength: '0',
    speed: 'null',
    durability: '55',
    power: '60',
    combat: '100',
  };
  const stats = {
    id: '149',
    name: 'Captain America',
    image: { url: '', portraitUrl: 'portrait' },
    biography: { publisher: 'Marvel Comics' },
    powerstats,
  } as HeroStats;
  expect(contender(stats)).toMatchObject({
    image_url: null,
    portrait_url: 'portrait',
    intelligence: 69,
    strength: null,
    speed: null,
    combat: 100,
  });
  expect(judge(contender(stats), magneto).map((r) => r.test)).toEqual([
    'brains',
    'toughness',
    'power',
    'skill',
  ]);
});

it('has a picture of everybody, and their own light when it is known', () => {
  const nobody = fighterOf(hero('nobody', 'Nobody', [1, 1, 1, 1, 1, 1]));
  expect(nobody).toMatchObject({ art: 'portrait', ar: null });
  expect(fighterOf(cap).tint).not.toBe(nobody.tint);
});

describe('dealing a fight', () => {
  // A small repeatable generator, so a failure can be looked at again.
  let seed = 7;
  const rng = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  it('never deals team mates, the same person twice, or a mismatch', () => {
    let last = dealFight([], rng);
    for (let i = 0; i < 400; i++) {
      const [a, b] = dealFight(last, rng);
      expect(a.id).not.toBe(b.id);
      // Or there would be nobody there.
      expect([a, b].every((f) => stands(f.id))).toBe(true);
      expect(last.some((l) => l.id === a.id || l.id === b.id)).toBe(false);
      expect(SQUADS.some((s) => [a, b].every((f) => s.fighters.some((m) => m.id === f.id)))).toBe(
        false,
      );
      const [x, y] = [a, b].map((f) => f.stats.reduce((n, v) => n + v, 0));
      expect(Math.abs(x - y)).toBeLessThanOrEqual(70);
      last = [a, b];
    }
  });
});
