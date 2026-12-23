import { framesOf, poseAt, type Key } from '../../../src/lib/landing/scroll';
import { LEADS, type Lead } from '../../../src/lib/landing/leads';
import { EVERYONE, SCREENS, storyLayout, STOPS, WHEN } from '../../../src/lib/landing/story';

const SIZES: [number, number][] = [
  [320, 568],
  [375, 667],
  [402, 760],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
];
const EACH = LEADS.flatMap((lead) => SIZES.map(([w, h]) => [lead.name, w, h, lead] as const));
const lay = (width: number, height: number, lead: Lead = LEADS[0]) =>
  storyLayout({ lead, width, height, top: 64 })!;

describe('the story, by how far the page has been scrolled', () => {
  it.each(EACH)('never goes backwards with %s at %i by %i', (_name, w, h, lead) => {
    const { web } = lay(w, h, lead);
    const all: Key[][] = [
      web.camera,
      web.star,
      web.named,
      web.going,
      web.dark.over,
      web.dark.under,
      web.his.keys,
      ...web.knots.map((k) => k.keys),
      ...web.threads.map((t) => t.spark),
    ];
    for (const keys of all.filter((k) => k.length > 0)) {
      const at = framesOf(keys, SCREENS).move.map((f) => f.offset);
      expect(at).toEqual([...at].sort((a, b) => a - b));
      expect(at[0]).toBe(0);
      expect(at[at.length - 1]).toBe(1);
    }
  });

  it('stops where there is something to see, in order', () => {
    expect([...STOPS]).toEqual([...STOPS].sort((a, b) => a - b));
    for (const part of ['file', 'ties', 'films', 'family'] as const) {
      const [from, to] = WHEN[part];
      expect(STOPS.some((at) => at > from && at < to)).toBe(true);
    }
  });
});

describe('who he is connected to', () => {
  /** Where the middle of somebody's head is on the screen, and how big it is. */
  const seen = (web: ReturnType<typeof lay>['web'], id: string, at: number) => {
    const { x, y, s } = poseAt(web.camera, at);
    const knot = web.knots.find((k) => k.id === id);
    const [where, size] = knot ? [knot.at, knot.size] : [{ x: 0, y: 0 }, web.unit];
    return { x: web.heart.x + x + where.x * s, y: web.heart.y + y + where.y * s, size: size * s };
  };

  it.each(EACH)('has all %s knows on the screen at the end, at %i by %i', (_name, w, h, lead) => {
    const size = [w, h];
    const { web, head } = lay(w, h, lead);
    for (const { id } of web.knots) {
      const p = seen(web, id, STOPS[2]);
      expect(p.x - p.size).toBeGreaterThanOrEqual(-p.size * 0.1);
      expect(p.x + p.size).toBeLessThanOrEqual(size[0] + p.size * 0.1);
      expect(p.y - p.size).toBeGreaterThanOrEqual(head.y + head.h - 1);
      expect(p.y + p.size).toBeLessThanOrEqual(size[1]);
    }
  });

  it.each(EACH)('has both of them on the screen, with %s, at %i by %i', (_name, w, h, lead) => {
    const size = [w, h];
    const { web } = lay(w, h, lead);
    const chain = web.threads.filter((t) => t.drawn);
    expect(chain).toHaveLength(web.said.length);
    chain.forEach(({ key }, i) => {
      const { from, to } = web.said[i];
      const pair = key.split('>').map((id) => seen(web, id, (from + to) / 2));
      for (const p of pair) {
        expect(p.x - p.size * 0.75).toBeGreaterThanOrEqual(0);
        expect(p.x + p.size * 0.75).toBeLessThanOrEqual(size[0]);
      }
      // The two of them, together, are in the middle.
      expect(Math.abs((pair[0].x + pair[1].x) / 2 - size[0] / 2)).toBeLessThan(size[0] * 0.09);
    });
  });

  it('says who it has got to only once the light is there', () => {
    const { web } = lay(402, 760);
    web.threads
      .filter((t) => t.drawn)
      .forEach(({ drawn }, i) => expect(web.said[i].from).toBeGreaterThan(drawn![1] - 0.12));
  });
});

describe('into the eye, and back out', () => {
  it.each(EACH)('has %s’s painting over all of it at %i by %i', (_name, w, h, lead) => {
    const { crowd } = lay(w, h, lead);
    const { cover, figure, origin, middle, tile, close } = crowd;
    expect(cover.x).toBeLessThanOrEqual(0.5);
    expect(cover.y).toBeLessThanOrEqual(0.5);
    expect(cover.x + cover.w).toBeGreaterThanOrEqual(w - 0.5);
    expect(cover.y + cover.h).toBeGreaterThanOrEqual(h - 0.5);
    // Pulled all the way back, it is the tile in the middle.
    expect(origin.x + (cover.x - origin.x) / close).toBeCloseTo(middle.x - tile.w / 2, 3);
    expect(origin.y + (cover.y - origin.y) / close).toBeCloseTo(middle.y - tile.h / 2, 3);
    // And what comes up to it is the same shape as it was.
    const { star } = lay(w, h, lead);
    expect(figure.w / figure.h).toBeCloseTo(star.w / star.h, 1);
  });

  it.each(EACH)('starts the wall with %s, once, at %i by %i', (_name, w, h, lead) => {
    const { crowd } = lay(w, h, lead);
    const wall = crowd.spots.map((s) => EVERYONE[s.who][0]);
    expect(wall[0]).toBe(lead.id);
    expect(wall.slice(1, EVERYONE.length)).not.toContain(lead.id);
  });
});
