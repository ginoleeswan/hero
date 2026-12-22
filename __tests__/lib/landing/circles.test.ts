import { circleData as data } from '../../../src/lib/landing/circleData';
import type { NeighborEdge, NeighborNode } from '../../../src/lib/db/heroes';
import {
  circleFrom,
  circleOf,
  findPeople,
  MOST,
  noteOn,
  shortened,
} from '../../../src/lib/landing/circles';

jest.mock('../../../src/lib/supabase', () => ({ supabase: {} }));

const names = (id: string) =>
  circleOf(data, id)!.groups.map((g) => [g.side, g.ties.map((t) => t.who.name)]);

describe('the circles that come with the page', () => {
  const ids = [...data.people.keys()];

  it('has somebody around everybody in it, and never themselves', () => {
    for (const id of ids) {
      const circle = circleOf(data, id);
      expect(circle).not.toBeNull();
      const around = circle!.groups.flatMap((g) => g.ties.map((t) => t.who.id));
      expect({ id, n: around.length }).not.toEqual({ id, n: 0 });
      expect(around).not.toContain(id);
      expect(new Set(around).size).toBe(around.length);
    }
  });

  it('is never more than one row of people', () => {
    for (const id of ids) {
      const { groups } = circleOf(data, id)!;
      expect(groups.length).toBeLessThanOrEqual(2);
      expect(groups.reduce((n, g) => n + g.ties.length, 0)).toBeLessThanOrEqual(MOST * 2);
    }
  });

  it('knows who a fan would name', () => {
    expect(names('69')).toEqual([
      ['with', ['Alfred Pennyworth', 'Robin', 'Catwoman']],
      ['against', ['Joker', 'Bane', "Ra's Al Ghul"]],
    ]);
  });

  it('has a note about the two of them from either end', () => {
    const [[pair]] = Object.entries(data.lines);
    const [a, b] = pair.split('|');
    expect(noteOn(data, a, b)).toBe(data.lines[pair]);
    expect(noteOn(data, b, a)).toBe(data.lines[pair]);
    expect(noteOn(data, a, 'nobody')).toBeNull();
  });

  it('keeps the address of a painting we have no copy of, and only those', () => {
    expect(data.people.get('69')!.art).toBeNull();
    expect([...data.people.values()].find((p) => p.art)!.art).toMatch(
      /^https:\/\/.+\/image\/upload\/v\d+\//,
    );
  });
});

describe('findPeople', () => {
  const first = (q: string) => findPeople(data, q, 5)[0]?.name;

  it('finds them however it is typed', () => {
    expect(first('spiderman')).toBe('Spider-Man');
    expect(first('SPIDER MAN')).toBe('Spider-Man');
    expect(first('bruce w')).toBe('Batman');
  });

  it('puts the best known first', () => {
    expect(first('bat')).toBe('Batman');
    expect(first('wo')).toMatch(/^Wo/);
  });

  it('finds nobody for nothing', () => {
    expect(findPeople(data, '', 5)).toEqual([]);
    expect(findPeople(data, ' - ', 5)).toEqual([]);
    expect(findPeople(data, 'zzzz', 5)).toEqual([]);
  });
});

describe('shortened', () => {
  it('stops at the end of a sentence', () => {
    const one = 'The theft is never really the point of any of it, and both of them know that.';
    expect(shortened(`${one} There is more.`)).toBe(one);
  });
  it('goes on when the first one says nothing', () => {
    expect(
      shortened('They met. He never got over it, whatever it is that he says about it now. No.'),
    ).toBe('They met. He never got over it, whatever it is that he says about it now.');
  });
  it('leaves alone what has no end', () => {
    expect(shortened('Two of a kind')).toBe('Two of a kind');
  });
});

describe('circleFrom', () => {
  const node = (id: string, fame: number) =>
    ({ id, name: id, publisher: 'Marvel', portrait_url: `${id}.jpg`, fame_score: fame }) as NeighborNode; // prettier-ignore
  const edge = (to: string, kind: NeighborEdge['kind'], relation?: string): NeighborEdge => ({ from: 'me', to, kind, relation }); // prettier-ignore

  it('puts family first, then whoever is best known', () => {
    const circle = circleFrom('me', {
      nodes: [node('me', 5), node('pal', 9), node('mum', 1), node('foe', 3), node('other', 90)],
      edges: [edge('pal', 'ally'), edge('mum', 'family', 'parent'), edge('foe', 'enemy')],
    })!;
    expect(circle.who.name).toBe('me');
    expect(circle.groups).toEqual([
      {
        side: 'with',
        ties: [
          expect.objectContaining({ word: 'Parent', who: expect.objectContaining({ id: 'mum' }) }),
          expect.objectContaining({ word: null, who: expect.objectContaining({ id: 'pal' }) }),
        ],
      },
      { side: 'against', ties: [expect.objectContaining({ who: expect.objectContaining({ id: 'foe' }) })] }, // prettier-ignore
    ]);
  });

  it('has nobody to show for somebody who is not there', () => {
    expect(circleFrom('me', { nodes: [], edges: [] })).toBeNull();
  });
});
