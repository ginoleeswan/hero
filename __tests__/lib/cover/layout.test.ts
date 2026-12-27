import data from '../../../src/lib/cover/covers.json';
import { BUTTON, coverLayout, STRIP } from '../../../src/lib/cover/layout';
import { crownOf } from '../../../src/lib/debate/stand';

const everybody = Object.entries(data.people as unknown as Record<string, [string, string, number]>)
  .map(([id, [name, line]]) => ({ name, line, crown: crownOf(id) })); // prettier-ignore
const PHONES = [[320, 546], [360, 618], [390, 642], [390, 822], [430, 910]] as const; // prettier-ignore
const WIDER = [[768, 1002], [844, 368], [1024, 678], [1280, 698], [1440, 878], [2560, 1300]] as const; // prettier-ignore

describe.each(PHONES)('on a phone %i by %i', (width, height) => {
  const all = everybody.flatMap((who) =>
    ['1', '11', '28', '30'].map((number) => coverLayout({ number, ...who }, { width, height, top: 64 })),
  ); // prettier-ignore

  it('has the whole of the number on the screen, under the menu', () => {
    for (const { number } of all) {
      expect(number.x).toBeGreaterThanOrEqual(16);
      expect(number.x + number.w).toBeLessThanOrEqual(width - 16);
      expect(number.y + number.size * 0.186).toBeGreaterThanOrEqual(63.9);
    }
  });

  it('covers no more of the number than hair does', () => {
    for (const { number, eyes, head } of all) {
      const under = number.y + number.size * 0.186 + number.tall;
      expect(eyes - head * 0.3).toBeGreaterThan(under - number.tall * 0.37);
    }
  });

  it('keeps their eyes well clear of their name, and nothing on anything else', () => {
    for (const { at, eyes, head } of all) {
      expect((at.long ?? at.name) - eyes).toBeGreaterThan(head * 0.55);
      expect(at.name).toBeLessThan(at.line);
      expect(at.line + 44).toBeLessThanOrEqual(at.button);
      expect(at.button + BUTTON.phone).toBeLessThan(at.strip);
    }
  });
});

describe.each(WIDER)('with room to stand beside it, %i by %i', (width, height) => {
  const all = everybody.map((who) => coverLayout({ number: '28', ...who }, { width, height, top: 64 })); // prettier-ignore

  it('is tall enough for all of it, however low the window is', () => {
    for (const { at, height: tall } of all) {
      expect(at.button + BUTTON.wide).toBeLessThanOrEqual(at.strip);
      expect(at.strip + STRIP).toBeLessThanOrEqual(tall);
      expect(tall).toBeGreaterThanOrEqual(height);
    }
  });

  it('has nobody’s name running into their face', () => {
    for (const { name, edge, room, nose } of all) {
      expect(name.size).toBeGreaterThan(20);
      expect(edge + room).toBeLessThan(nose);
    }
  });
});
