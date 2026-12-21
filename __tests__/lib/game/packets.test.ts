import data from '../../../src/lib/game/packets.json';
import {
  CLUE_KINDS,
  heroForDate,
  packetDate,
  packetNumber,
  packetToday,
  untilNextPacket,
  type PacketData,
} from '../../../src/lib/game/packets';
import { addToAlbum, parseAlbum, stickersIn } from '../../../src/lib/game/album';
import { buildShareGrid } from '../../../src/lib/game/shareGrid';

const packets = data as unknown as PacketData;

describe('packet calendar', () => {
  it('keeps the old daily numbering', () => {
    expect(packetNumber('2024-01-01')).toBe(1);
    expect(packetNumber('2026-12-22')).toBe(1087);
    expect(packetDate(1087)).toBe('2026-12-22');
  });

  it('runs on the UTC day', () => {
    const lateInUtc = Date.UTC(2026, 11, 22, 23, 59, 59);
    expect(packetToday(lateInUtc)).toBe('2026-12-22');
    expect(untilNextPacket(lateInUtc)).toBe(1000);
  });

  it('has nobody before the first packet and never runs out after the last', () => {
    expect(heroForDate(packets, '2020-01-01')).toBeNull();
    expect(heroForDate(packets, 'nonsense')).toBeNull();
    expect(heroForDate(packets, '2040-06-01')).not.toBeNull();
  });

  it('puts the Grinch in the Christmas packet', () => {
    expect(heroForDate(packets, '2026-12-25')?.name).toBe('The Grinch');
  });
});

describe('packet data', () => {
  it('gives every hero five different, short clues that do not name them', () => {
    for (const h of packets.heroes) {
      expect(h.clues).toHaveLength(CLUE_KINDS.length);
      expect(new Set(h.clues.map((c) => c[0])).size).toBe(CLUE_KINDS.length);
      for (const [sticker, text] of h.clues) {
        expect(sticker).toMatch(/^[a-z0-9-]+$/);
        expect(text.length).toBeGreaterThan(0);
        expect(text.length).toBeLessThanOrEqual(34);
        expect(text.toLowerCase()).not.toContain(h.name.toLowerCase());
      }
    }
  });

  it('has no name twice, or a right answer could be marked wrong', () => {
    const names = [...packets.heroes, ...packets.others].map((h) => h.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
  });

  it('schedules real heroes and does not repeat one', () => {
    expect(packets.order.every((i) => packets.heroes[i])).toBe(true);
    expect(new Set(packets.order).size).toBe(packets.order.length);
  });

  it('keeps every face box and margin inside the painting', () => {
    for (const h of packets.heroes) {
      const [x, y, w, height] = h.face;
      expect(x + w / 2).toBeGreaterThan(0);
      expect(x + w / 2).toBeLessThan(1);
      expect(y + height / 2).toBeGreaterThan(0);
      expect(y + height / 2).toBeLessThan(1);
      if (h.trim) {
        expect(h.trim[0] + h.trim[2]).toBeLessThanOrEqual(1);
        expect(h.trim[1] + h.trim[3]).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('album', () => {
  it('keeps the first result for a day', () => {
    const one = addToAlbum({}, '2026-12-22', { heroId: 'a', finish: 'plain' });
    expect(addToAlbum(one, '2026-12-22', { heroId: 'a', finish: 'gold' })).toBe(one);
  });

  it('counts stickers, not packets that got away', () => {
    const album = addToAlbum(
      addToAlbum({}, '2026-12-21', { heroId: 'a', finish: null }),
      '2026-12-22',
      { heroId: 'b', finish: 'foil' },
    );
    expect(stickersIn(album)).toBe(1);
  });

  it('survives a corrupt save', () => {
    expect(parseAlbum('{oops')).toEqual({});
    expect(parseAlbum('[]')).toEqual({});
    expect(parseAlbum(null)).toEqual({});
  });
});

describe('buildShareGrid', () => {
  it('shows the stickers kept and always carries the link', () => {
    const text = buildShareGrid({ number: 1087, left: 3, solved: true });
    expect(text).toContain('No. 1,087');
    expect(text).toContain('🟧🟧🟧⬛⬛  3 stickers left');
    expect(text).toMatch(/https:\/\/\S+\/play$/);
  });

  it('gives nothing away on a loss', () => {
    const text = buildShareGrid({ number: 1087, left: 2, solved: false });
    expect(text).toContain('⬛⬛⬛⬛⬛');
    expect(text).toContain('got away');
  });
});
