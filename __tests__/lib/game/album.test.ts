import { addToAlbum, parseAlbum, stickersIn, type Album } from '../../../src/lib/game/album';
import { heroForDate, loadPackets, type PacketData } from '../../../src/lib/game/packets';

jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));
jest.mock('../../../src/hooks/useDailyPacket', () => ({}));
// eslint-disable-next-line import/first -- the mocks above have to be in place before it loads
import { albumMonths } from '../../../src/hooks/useStickerAlbum';

const won: Album[string] = { heroId: '1', finish: 'gold' };

describe('the album on the device', () => {
  it('keeps the first result for a day, so a replay cannot upgrade it', () => {
    const album = addToAlbum({}, '2026-12-01', { heroId: '1', finish: null });
    expect(addToAlbum(album, '2026-12-01', won)).toBe(album);
    expect(addToAlbum(album, '2026-12-02', won)['2026-12-02']).toEqual(won);
  });

  it('counts only packets that gave a sticker', () => {
    expect(stickersIn({ a: won, b: { heroId: '2', finish: null }, c: won })).toBe(2);
  });

  it('reads anything unreadable as an empty album', () => {
    for (const raw of [null, '', '{', 'null', '[]', '3']) expect(parseAlbum(raw)).toEqual({});
  });
});

describe('albumMonths', () => {
  let data: PacketData;
  beforeAll(async () => {
    data = await loadPackets();
  });

  it('runs from today back to the first packet with no day missing', () => {
    const days = albumMonths(data, {}, '2027-01-02').flatMap((m) => m.days);
    expect(days[0]).toMatchObject({ date: '2027-01-02', today: true });
    expect(days[days.length - 1].date).toBe(data.first);
    expect(days.filter((d) => d.today)).toHaveLength(1);
    days.slice(1).forEach((d, i) => expect(d.number).toBe(days[i].number - 1));
  });

  it('names the year only when it is not this one', () => {
    const names = albumMonths(data, {}, '2027-01-02').map((m) => m.name);
    expect(names.slice(0, 2)).toEqual(['January', 'December 2026']);
  });

  it('shows what each day holds and counts the stickers in a month', () => {
    const album = { '2026-12-03': won, '2026-12-04': { heroId: '2', finish: null } };
    const [december] = albumMonths(data, album, '2026-12-05');
    expect(december.stickers).toBe(1);
    expect(december.days.map((d) => d.entry?.finish)).toEqual([
      undefined,
      null,
      'gold',
      undefined,
      undefined,
    ]);
    expect(december.days[0].hero).toEqual(heroForDate(data, '2026-12-05'));
  });
});
