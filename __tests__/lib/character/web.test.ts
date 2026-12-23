import { knownOf, lineOf, orbitOf, pairOf, placeOf, rowOf } from '../../../src/lib/character/web';
import type { Neighborhood } from '../../../src/lib/db/heroes/neighborhood';

const node = (id: string, more = {}) => ({ id, name: id, avatar_url: 'a.png', portrait_url: 'p.jpg', image_url: null, image_md_url: null, is_subject: false, fame_score: 50, ...more }); // prettier-ignore
const web = (friends: number, kin: number, foes: number) => {
  const of = (kind: string, n: number) => Array.from({ length: n }, (_, i) => ({ id: `${kind}${i}`, kind })); // prettier-ignore
  const all = [...of('ally', friends), ...of('family', kin), ...of('enemy', foes)];
  return {
    nodes: [node('me', { is_subject: true }), ...all.map(({ id }) => node(id))],
    edges: all.map(({ id, kind }) => ({ from: 'me', to: id, kind })),
  } as unknown as Neighborhood;
};
const PHONE = { width: 390, top: 130, bottom: 750 };
const DESK = { width: 1440, top: 130, bottom: 800 };

describe('everybody somebody knows, going round them', () => {
  it('has nobody twice, and not them', () => {
    const known = knownOf(web(12, 6, 9), 'me');
    const { seats } = orbitOf(known, DESK);
    expect(new Set(seats.map((s) => s.id)).size).toBe(seats.length);
    expect(seats.some((s) => s.id === 'me')).toBe(false);
  });

  it('has room for some of each kind, however many there are of one of them', () => {
    const { seats } = orbitOf(knownOf(web(30, 1, 3), 'me'), PHONE);
    for (const kind of ['ally', 'family', 'enemy'])
      expect(seats.some((s) => s.id.startsWith(kind))).toBe(true);
  });

  it('has only the ones that are asked for, and more of them', () => {
    const known = knownOf(web(20, 5, 14), 'me');
    const foes = (seats: { id: string }[]) => seats.filter((s) => s.id.startsWith('enemy')).length;
    const some = orbitOf(known, PHONE).seats;
    const only = orbitOf(known, PHONE, 'foe').seats;
    expect(foes(only)).toBe(only.length);
    expect(foes(only)).toBeGreaterThan(foes(some));
  });

  it.each([
    ['phone', PHONE],
    ['short phone', { ...PHONE, bottom: 568 }],
    ['desk', DESK],
  ])('keeps all of them on a %s, all the way round', (_, room) => {
    const orbit = orbitOf(knownOf(web(20, 6, 14), 'me'), room);
    for (const seat of orbit.seats)
      for (let spin = 0; spin < 6.3; spin += 0.3) {
        const { x, y, scale } = placeOf(seat, orbit, spin);
        const half = (orbit.size * scale) / 2;
        expect(x - half).toBeGreaterThanOrEqual(0);
        expect(x + half).toBeLessThanOrEqual(room.width);
        expect(y - half).toBeGreaterThanOrEqual(room.top - 2);
        expect(y + half).toBeLessThanOrEqual(room.bottom + 2);
      }
  });

  it('is nearest and biggest at the front', () => {
    const orbit = orbitOf(knownOf(web(8, 2, 6), 'me'), PHONE);
    const front = placeOf({ angle: 0, ring: 1 }, orbit, 0);
    const back = placeOf({ angle: 0, ring: 1 }, orbit, Math.PI);
    expect(front.y).toBeGreaterThan(back.y);
    expect(front.scale).toBeGreaterThan(back.scale);
  });

  it('has nobody in it when they know nobody', () => {
    expect(orbitOf([], PHONE).seats).toEqual([]);
  });
});

describe('two of them', () => {
  const at = { x: 195, y: 260, size: 100 };

  it('face each other when they are enemies, and look the same way when they are not', () => {
    const [a, b] = pairOf('69', '370', true, at);
    expect([a.looks, b.looks]).toEqual(['right', 'left']);
    expect(a.x).toBeLessThan(b.x);
    expect(a.size).toBe(b.size);
    const [c, d] = pairOf('69', '644', false, at);
    expect(c.looks).toBe(d.looks);
  });
});

describe('everybody else, in a row, once somebody has been picked', () => {
  const orbit = orbitOf(knownOf(web(8, 3, 6), 'me'), PHONE);
  const row = { x: 195, y: 798, size: 44, gap: 58 };

  it('has all of them in the order they go round, and whoever has no seat first', () => {
    const line = lineOf(orbit, orbit.seats[2].id);
    expect(new Set(line).size).toBe(orbit.seats.length);
    expect(line).toEqual(lineOf(orbit, orbit.seats[5].id));
    expect(lineOf(orbit, 'somebody else')[0]).toBe('somebody else');
  });

  it('leaves the one who has been picked out of it, with the next either side of the middle', () => {
    const line = lineOf(orbit, orbit.seats[0].id);
    const at = rowOf(line, line[4], row);
    expect(at.has(line[4])).toBe(false);
    expect(at.get(line[5])).toBe(195 + 29);
    expect(at.get(line[3])).toBe(195 - 29);
    expect(at.size).toBe(line.length - 1);
  });

  it('goes round for ever, and nobody is on top of anybody', () => {
    const line = lineOf(orbit, orbit.seats[0].id);
    const at = rowOf(line, line[0], row);
    expect(at.get(line.at(-1)!)).toBe(195 - 29);
    const xs = [...at.values()].sort((a, b) => a - b);
    xs.slice(1).forEach((x, i) => expect(x - xs[i]).toBe(58));
  });
});
