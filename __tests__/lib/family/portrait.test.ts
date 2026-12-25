import houseFaces from '../../../src/lib/family/houseFaces.json';
import { familiesNear, layOut, worldsOf } from '../../../src/lib/family/houses';
import { crownOver, inRow, inRows, sits } from '../../../src/lib/family/portrait';

const FACES = houseFaces as Record<string, string[]>;
const asked = (ids: string[]) => ids.map((id) => ({ id, name: '' }));
const HOUSES = Object.entries(FACES);

describe('a family standing together', () => {
  it('is only of people there is a picture of that may be used', () => {
    for (const [slug, ids] of HOUSES)
      expect([slug, ids.filter((id) => !sits(id))]).toEqual([slug, []]);
    expect(sits('321')).toBe(false); // Hela's has somebody else's name on it
    expect(sits('cv-42413')).toBe(false); // Damian's hood stops dead at the side
  });

  it('has the best known of them in front, and draws them last', () => {
    const who = FACES.targaryen;
    const at = { w: 578, h: 594, top: 2, most: 200, tall: true };
    expect(inRows(asked(who.slice(0, 7)), at).at(-1)!.id).toBe(who[0]);
    expect(inRow(asked(who.slice(0, 5)), { w: 1100, h: 380, over: 60, looks: 'right' })[0].id).toBe(who[0]); // prettier-ignore
  });

  it.each(HOUSES)('has nothing of what is on their heads cut off: %s', (_, ids) => {
    const [w, h, over] = [167, 130, 22];
    const some = asked(ids.slice(0, 3));
    const placed = some.length < 3 ? inRow(some, { w, h, over, looks: 'right' }) : inRows(some, { w, h: h + over, top: 2, most: 200 }); // prettier-ignore
    expect(placed).toHaveLength(some.length);
    for (const p of placed) {
      // Their face is a known part of the picture, so how far up they go is known too.
      const size = Math.min(h * 0.4, w);
      expect(p.eyes).toBeGreaterThan(0);
      expect(p.eyes - crownOver(p.id) * size * 0.5).toBeGreaterThan(-over);
    }
  });

  it('looks the other way when it is asked to, from the same place', () => {
    const at = { w: 300, h: 290, over: 40 };
    const [r] = inRow(asked(['69']), { ...at, looks: 'right' });
    const [l] = inRow(asked(['69']), { ...at, looks: 'left' });
    expect(l.spot.x + l.spot.w / 2).toBeCloseTo(300 - (r.spot.x + r.spot.w / 2), 0);
  });
});

describe('all of the families', () => {
  const house = (slug: string, universe: string, memberCount: number) => ({ slug, universe, memberCount }); // prettier-ignore
  const all = [
    house('arryn', 'Thrones', 3),
    house('stark', 'Thrones', 15),
    house('targaryen', 'Thrones', 55),
    house('wayne', 'DC', 15),
    house('parr', 'Incredibles', 5),
  ];
  const seen = (slug: string) => FACES[slug]?.length ?? 0;

  it('puts the world with the most of them first, and names whoever nobody has painted', () => {
    const [thrones, ...rest] = worldsOf(all, seen);
    expect(thrones.lead.slug).toBe('targaryen');
    expect(thrones.rest.map((h) => h.slug)).toEqual(['stark']);
    expect(thrones.named.map((h) => h.slug)).toEqual(['arryn']);
    expect(rest.map((w) => w.universe).sort()).toEqual(['DC', 'Incredibles']);
  });

  it('goes on to one from the same world, and never to the one it is on', () => {
    const next = familiesNear(all[2], all, seen).map((h) => h.slug);
    expect(next[0]).toBe('stark');
    expect(next).not.toContain('targaryen');
    expect(next).not.toContain('arryn');
  });

  it('has every one of them on the page once, with nobody alone in a row', () => {
    for (let n = 1; n <= 20; n++)
      for (const names of [false, true])
        for (const wide of [false, true]) {
          const some = Array.from({ length: n }, (_, i) => i);
          const { bigs, beside, cells, last } = layOut(some, names, wide);
          expect([...bigs, ...beside, ...cells, ...(last === null ? [] : [last])]).toEqual(some);
          const across = wide ? 4 : 2;
          if (n > 2 && !(wide && names && n < 5)) expect((cells.length + +names) % across).not.toBe(1); // prettier-ignore
        }
  });
});
