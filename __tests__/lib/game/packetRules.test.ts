import {
  START,
  castOf,
  compareLine,
  endingLine,
  factsFrom,
  finishFor,
  knownLine,
  leftLine,
  play,
  replay,
  resultScore,
  stickersLeft,
  stillPossible,
  suggest,
  type Move,
} from '../../../src/lib/game/packetRules';
import type { CastMember } from '../../../src/lib/game/packets';

const who = (name: string, world: string, side: 'g' | 'b' | 'n', power: number, also?: string) =>
  ({ name, world, side, power, also }) satisfies CastMember;
const catwoman = who('Catwoman', 'DC', 'g', 37, 'Selina Kyle');
const batman = who('Batman', 'DC', 'g', 58, 'Bruce Wayne');
const joker = who('Joker', 'DC', 'b', 45);
const spidey = who('Spider-Man', 'Marvel', 'g', 72, 'Peter Parker');
const alfred = who('Alfred Pennyworth', 'DC', 'g', 20);
const none = { notWorlds: [], notSides: [] };

const guess = (name: string): Move => ({ type: 'guess', name });
const peel = (kind: 'era' | 'home' | 'origin' | 'weakness' | 'signature'): Move => ({
  type: 'peel',
  kind,
});

describe('playing a packet', () => {
  it('starts sealed, with five stickers', () => {
    expect(stickersLeft(START)).toBe(5);
    expect(START.status).toBe('playing');
  });

  it('wins on the right name without costing a sticker', () => {
    const end = replay([guess('Catwoman')], 'Catwoman');
    expect(end.status).toBe('won');
    expect(stickersLeft(end)).toBe(5);
    expect(resultScore(end)).toBe(1);
  });

  it('a wrong name costs the least telling sticker that is left', () => {
    const state = replay([peel('era'), guess('Batman')], 'Catwoman');
    expect(state.off).toEqual(['era', 'home']);
    expect(state.tried).toEqual(['Batman']);
  });

  it('gives one last guess once every sticker is gone', () => {
    const bare = replay(
      [peel('signature'), guess('Batman'), guess('Joker'), peel('origin'), peel('weakness')],
      'Catwoman',
    );
    expect(stickersLeft(bare)).toBe(0);
    expect(bare.status).toBe('playing');
    expect(play(bare, guess('Catwoman'), 'Catwoman').status).toBe('won');
    expect(play(bare, guess('Spider-Man'), 'Catwoman').status).toBe('lost');
    expect(resultScore(bare)).toBe(6);
  });

  it('never charges twice for the same name or the same sticker', () => {
    const once = replay([guess('Batman')], 'Catwoman');
    expect(play(once, guess('Batman'), 'Catwoman')).toBe(once);
    expect(play(once, peel('era'), 'Catwoman')).toBe(once);
  });

  it('ignores moves after the end', () => {
    const end = replay([{ type: 'open' }], 'Catwoman');
    expect(end.status).toBe('lost');
    expect(play(end, guess('Catwoman'), 'Catwoman')).toBe(end);
  });
});

describe('what a wrong guess proves', () => {
  it('says how the guess compares with the answer', () => {
    expect(compareLine(batman, catwoman)).toBe('DC too, also a hero, less powerful.');
    expect(compareLine(who('Thanos', 'Marvel', 'b', 89), catwoman)).toBe(
      'Not Marvel, not a villain, less powerful.',
    );
    expect(compareLine(who('Alfred', 'DC', 'g', 37), catwoman)).toContain('just as powerful');
  });

  it('never rules out the answer', () => {
    const tried = [batman, joker, spidey, alfred];
    const facts = factsFrom(tried, catwoman);
    expect(
      stillPossible(
        catwoman,
        facts,
        tried.map((t) => t.name),
      ),
    ).toBe(true);
  });

  it('rules out what it should', () => {
    const facts = factsFrom([batman, alfred], catwoman);
    expect(stillPossible(spidey, facts, [])).toBe(false);
    expect(stillPossible(joker, facts, [])).toBe(false);
    expect(stillPossible(who('Superman', 'DC', 'g', 97), facts, [])).toBe(false);
    expect(stillPossible(who('Robin', 'DC', 'g', 43), facts, [])).toBe(true);
  });

  it('sums up what is known', () => {
    expect(knownLine(factsFrom([], catwoman))).toBeNull();
    expect(knownLine(factsFrom([batman], catwoman))).toBe('DC hero, weaker than Batman');
    expect(knownLine(factsFrom([who('Thanos', 'Marvel', 'b', 89)], catwoman))).toBe(
      'Someone weaker than Thanos',
    );
  });
});

describe('finding a name', () => {
  const cast = castOf({ heroes: [], others: [batman, catwoman, joker, spidey, alfred] });
  const names = (q: string) => suggest(q, cast, none, []).map((s) => s.who.name);

  it('forgives punctuation, spacing and case', () => {
    expect(names('spiderman')).toEqual(['Spider-Man']);
    expect(names('SPIDER man')).toEqual(['Spider-Man']);
  });

  it('finds an alias by a real name', () => {
    expect(names('peter')).toEqual(['Spider-Man']);
    expect(names('kyle')).toEqual(['Catwoman']);
  });

  it('matches the start of a word, not the middle', () => {
    expect(names('man')).toEqual(['Spider-Man']);
    expect(names('')).toEqual([]);
  });

  it('lists people who are ruled out, but last', () => {
    const facts = factsFrom([spidey], catwoman);
    const out = suggest('a', [alfred, who('Ant-Man', 'Marvel', 'g', 30)], facts, []);
    expect(out.map((s) => s.possible)).toEqual([true, false]);
  });
});

describe('the ending', () => {
  it('rewards stickers kept', () => {
    expect([5, 4, 3, 2, 1, 0].map(finishFor)).toEqual([
      'gold',
      'foil',
      'foil',
      'plain',
      'plain',
      'plain',
    ]);
    expect(endingLine(replay([guess('Catwoman')], 'Catwoman'))).toBe(
      'All five left. That one is gold.',
    );
    expect(endingLine(replay([{ type: 'open' }], 'Catwoman'))).toBe('This one got away.');
  });

  it('counts what is left', () => {
    expect(leftLine(1)).toBe('One sticker left');
    expect(leftLine(3)).toBe('Three stickers left');
    expect(leftLine(0)).toBe('No stickers left. Last guess.');
  });
});
