import { packetLayout, spotBox, type Box } from '../../../src/lib/game/packetLayout';
import { CLUE_KINDS } from '../../../src/lib/game/packets';

const SCREENS: [string, number, number, number, number][] = [
  // name, width, height, top, bottom
  ['small phone', 360, 640, 64, 0],
  ['iPhone SE', 375, 667, 64, 0],
  ['iPhone', 390, 844, 64, 0],
  ['iPhone native', 393, 852, 59, 34],
  ['big phone', 430, 932, 64, 0],
  ['tablet', 820, 1180, 64, 0],
  ['tablet landscape', 1180, 820, 64, 0],
  ['short laptop', 1280, 640, 64, 0],
  ['laptop', 1440, 900, 64, 0],
  ['desktop', 1920, 1080, 64, 0],
];
const right = (b: Box) => b.x + b.w;
const bottom = (b: Box) => b.y + b.h;

describe.each(SCREENS)('packet layout on a %s', (_name, width, height, top, safe) => {
  const layouts = [0, 1, 2, 3, 4, 5].map((gone) =>
    packetLayout({ width, height, top, bottom: safe, gone }),
  );

  it('puts the packet, the status and the field on the centre line', () => {
    for (const l of layouts) {
      for (const b of [l.packet, l.status, l.field]) {
        expect(b.x + b.w / 2).toBeCloseTo(width / 2, 3);
      }
    }
  });

  it('never moves the packet when a sticker comes off', () => {
    for (const l of layouts) expect(l.packet).toEqual(layouts[0].packet);
  });

  it('keeps everything on the screen', () => {
    for (const l of layouts) {
      const all = [
        l.tools,
        l.packet,
        l.status,
        l.field,
        l.end.name,
        l.end.prize,
        l.end.card,
        ...l.slots.map((s) => s.sticker),
        ...l.slots.flatMap((s) => (s.text ? [s.text] : [])),
      ];
      for (const b of all) {
        expect(b.w).toBeGreaterThan(0);
        expect(b.h).toBeGreaterThan(0);
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(right(b)).toBeLessThanOrEqual(width + 0.01);
        expect(b.y).toBeGreaterThanOrEqual(top - 0.01);
        expect(bottom(b)).toBeLessThanOrEqual(height + 0.01);
      }
    }
  });

  it('stacks without overlapping', () => {
    for (const l of layouts) {
      expect(bottom(l.packet)).toBeLessThanOrEqual(l.wide ? l.status.y : l.headline.y);
      expect(bottom(l.status)).toBeLessThanOrEqual(l.field.y);
      if (!l.wide) {
        expect(bottom(l.tools)).toBeLessThanOrEqual(l.packet.y);
        expect(bottom(l.headline)).toBeLessThanOrEqual(l.status.y);
        expect(bottom(l.end.name)).toBeLessThanOrEqual(l.end.prize.y);
        expect(bottom(l.end.prize)).toBeLessThanOrEqual(l.end.card.y);
      }
    }
  });

  it('leaves the packet big enough to be the subject', () => {
    expect(layouts[0].packet.h / height).toBeGreaterThan(0.42);
  });

  it('sets clue columns at the same distance either side', () => {
    const l = layouts[4];
    if (!l.wide) return;
    const [a, b] = l.slots;
    expect(l.packet.x - right(a.sticker)).toBeCloseTo(b.sticker.x - right(l.packet), 3);
    expect(a.sticker.y).toBeCloseTo(b.sticker.y, 3);
    for (const s of l.slots) if (s.text) expect(s.text.w).toBeGreaterThan(110);
  });

  it('keeps each sticker target on the packet', () => {
    const { packet } = layouts[0];
    for (const kind of CLUE_KINDS) {
      const spot = spotBox(packet, kind);
      expect(spot.x).toBeGreaterThanOrEqual(packet.x);
      expect(right(spot)).toBeLessThanOrEqual(right(packet));
      expect(spot.w).toBeGreaterThanOrEqual(44);
    }
  });
});
