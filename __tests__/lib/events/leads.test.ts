import type {
  AnnouncementGroup,
  EventSurge,
  EventTrailer,
} from '../../../src/lib/db/events.dossier';
import { fightsOf, leading, others } from '../../../src/lib/events/leads';

const group = (titleId: string, over: Partial<AnnouncementGroup> = {}): AnnouncementGroup => ({
  titleId,
  titleName: titleId,
  caption: '',
  channel: 'A studio',
  official: true,
  thumbnailUrl: null,
  posterUrl: null,
  publishedAt: null,
  clips: 1,
  castCount: 0,
  cast: [],
  ...over,
});

describe('which of the things announced comes first', () => {
  it('is not whatever there were the most clips of', () => {
    const list = [group('The Dog Stars', { clips: 10 }), group('Doomsday', { clips: 2, castCount: 9, caption: 'Special Look' })]; // prettier-ignore
    expect(leading(list, []).map((g) => g.titleId)).toEqual(['Doomsday', 'The Dog Stars']);
  });

  it('is a trailer before a band playing the music from it', () => {
    const list = [group('Mario Kart', { clips: 2, castCount: 17, caption: 'Crown City in the studio' }), group('The Witcher', { clips: 2, castCount: 3, caption: 'Official Teaser Trailer' })]; // prettier-ignore
    expect(leading(list, [])[0].titleId).toBe('The Witcher');
  });

  it('leaves the order alone where there is nothing to tell them apart by', () => {
    expect(leading([group('a'), group('b'), group('c')], []).map((g) => g.titleId)).toEqual(['a', 'b', 'c']); // prettier-ignore
  });

  it('prefers the one with somebody in it that everybody was looking up', () => {
    const cast = [{ heroId: 'thor', name: 'Thor', portraitUrl: 'x' }] as AnnouncementGroup['cast'];
    const list = [group('a', { castCount: 1 }), group('b', { castCount: 1, cast })];
    expect(leading(list, [{ heroId: 'thor' } as EventSurge])[0].titleId).toBe('b');
  });
});

it('does not show the trailer for something twice', () => {
  const t = (titleId: string, posterUrl: string | null = 'p') => ({ titleId, posterUrl }) as EventTrailer; // prettier-ignore
  expect(others([t('a'), t('b'), t('c', null)], [group('a')]).map((x) => x.titleId)).toEqual(['b']);
});

describe('the fights there could be', () => {
  const who = ['a', 'b', 'c', 'd'].map((id, i) => ({ id, fame: 10 - i }));
  const ids = (list: { id: string }[][]) => list.map((p) => p.map((x) => x.id).join(''));

  it('gives everybody a turn before anybody has another', () => {
    expect(ids(fightsOf(who))).toEqual(['ab', 'cd', 'ac']);
  });

  it('is only between two there is a picture of together', () => {
    expect(ids(fightsOf(who, (a, b) => a.id !== 'a' && b.id !== 'a'))).toEqual(['bc', 'bd', 'cd']);
  });

  it('is none where there is nobody to fight', () => {
    expect(fightsOf(who.slice(0, 1))).toEqual([]);
  });
});
