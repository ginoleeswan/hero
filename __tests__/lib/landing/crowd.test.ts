import { crownOf } from '../../../src/lib/debate/stand';
import type { Box } from '../../../src/lib/game/packetLayout';
import { crowdLayout } from '../../../src/lib/landing/crowd';
import { LANDING_FIGHTS } from '../../../src/lib/landing/fights';
import { LEADS } from '../../../src/lib/landing/leads';

const SCREENS: [string, number, number][] = [
  ['small phone', 320, 568],
  ['phone in Safari', 390, 664],
  ['phone', 390, 844],
  ['large phone', 430, 932],
  ['tablet', 820, 1180],
  ['tablet on its side', 1024, 768],
  ['laptop', 1280, 680],
  ['desktop', 1440, 900],
  ['big desktop', 1920, 1080],
];
const middle = (b: Box) => b.x + b.w / 2;

const EACH = LEADS.flatMap((lead) =>
  SCREENS.map(([name, w, h]) => [lead.name, name, w, h, lead.crowd] as const),
);
describe.each(EACH)('two sides, with %s, on a %s', (_lead, _name, width, height, crowd) => {
  const l = crowdLayout({ width, height, top: 64, crowd });
  const [left, right] = (['left', 'right'] as const).map((s) =>
    l.heads.filter((h) => h.side === s),
  );

  it('has as many on one side as the other, each opposite somebody', () => {
    expect(left.length).toBeGreaterThanOrEqual(2);
    expect(right.length).toBe(left.length);
    left.forEach((a, i) => expect(middle(a.touch) + middle(right[i].touch)).toBeCloseTo(width, 5));
  });

  it('has the light, the words and the buttons on the middle', () => {
    for (const b of [l.title, l.line, l.buttons]) expect(middle(b)).toBeCloseTo(width / 2, 5);
    expect(l.light.x).toBeCloseTo(width / 2, 5);
  });

  it('says it before it shows it, one thing under another', () => {
    expect(l.line.y).toBeGreaterThanOrEqual(l.title.y + l.title.h);
    expect(l.buttons.y).toBeGreaterThanOrEqual(l.line.y + l.line.h);
    // Theirs is the space below, bar the odd crest.
    for (const h of l.heads) expect(h.touch.y).toBeGreaterThan(l.buttons.y);
    // Nobody's hair is in the way of whoever is about to tap.
    const near = l.heads.filter((h) => h.place === 0);
    for (const h of near) expect(h.spot.y).toBeGreaterThan(l.buttons.y + l.buttons.h * 0.5);
  });

  // Most of them were painted with the back of the head cut off in a straight line.
  it('has the last of each side go off the screen', () => {
    for (const h of l.heads.filter((h) => h.last && h.spot.cut)) {
      if (h.side === 'left') expect(h.spot.x).toBeLessThanOrEqual(1);
      else expect(h.spot.x + h.spot.w).toBeGreaterThanOrEqual(width - 1);
    }
  });

  it('never has two noses touch', () => {
    expect(right[0].touch.x - (left[0].touch.x + left[0].touch.w)).toBeGreaterThan(
      l.light.head * 0.3,
    );
  });
});

describe('the fights on it', () => {
  it('are all ones the site can show properly', () => {
    expect(LANDING_FIGHTS).toHaveLength(6);
    for (const hero of LANDING_FIGHTS.flat()) {
      expect(hero.portrait_url).toBeTruthy();
      expect(Number(hero.strength)).toBeGreaterThan(0);
      expect(crownOf(hero.id)).toBeLessThan(2.5);
    }
    expect(new Set(LANDING_FIGHTS.flat().map((h) => h.id)).size).toBe(12);
  });
});
