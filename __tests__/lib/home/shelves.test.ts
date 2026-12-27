import type { NewComic } from '../../../src/lib/db/comics';
import type { TrendingTitle } from '../../../src/lib/db/trending';
import { outNow } from '../../../src/lib/home/shelves';

const NOW = Date.parse('2026-12-27T12:00:00Z');
let n = 0;
const film = (title: string, release_date: string | null, over: Partial<TrendingTitle> = {}) =>
  ({ id: `t${(n += 1)}`, title, media_type: 'film', release_date, provider: null, poster_url: null, ...over }) as unknown as TrendingTitle; // prettier-ignore
const comic = (id: string) =>
  ({ id, volumeName: 'Batman', issueNumber: '9', coverUrl: null, storeDate: '2026-12-23' }) as NewComic; // prettier-ignore
const none = { onScreen: [], streaming: [], comingSoon: [], trending: [], comics: [] };

describe('outNow', () => {
  it('puts a film on the shelf for where it is, whichever list it came in', () => {
    const shelves = outNow(
      {
        ...none,
        onScreen: [film('A', '2026-12-16'), film('B', '2026-12-02')],
        trending: [
          film('Later', '2027-05-01'),
          film('Sooner', '2027-02-01'),
          film('C', '2026-10-01', { provider: 'Netflix' }),
          film('D', '2026-11-01', { provider: 'Netflix' }),
        ],
      },
      NOW,
    );
    expect(shelves.map((s) => [s.key, s.tiles.map((t) => t.title)])).toEqual([
      ['cinema', ['A', 'B']],
      ['home', ['C', 'D']],
      ['soon', ['Sooner', 'Later']],
    ]);
    expect(shelves[0].tiles[0].note).toBe('Since 16 December');
  });

  it('does not say that something from the summer is still in cinemas', () => {
    const onScreen = [film('Old', '2026-07-29'), film('New', '2026-12-16'), film('Newer', '2026-12-18')]; // prettier-ignore
    expect(outNow({ ...none, onScreen }, NOW)[0].tiles.map((t) => t.title)).toEqual(['New', 'Newer']);
  });

  it('has no shelf with one thing on it', () => {
    expect(outNow({ ...none, onScreen: [film('A', '2026-12-16')], comics: [comic('1')] }, NOW)).toEqual([]);
    expect(outNow({ ...none, comics: [comic('1'), comic('2')] }, NOW)[0].tiles[0]).toMatchObject({
      title: 'Batman #9',
      note: '23 December',
    });
  });
}); // prettier-ignore
