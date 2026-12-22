import { matchesPostFilter, postFilterOptions } from '../../../src/lib/social/postFilters';

type Post = Parameters<typeof matchesPostFilter>[0];
const post = (over: Partial<Post>): Post => ({
  media_type: 'image',
  slide_urls: ['a'],
  angle: null,
  ...over,
});

describe('matchesPostFilter', () => {
  it('keeps single images out of Carousels', () => {
    expect(matchesPostFilter(post({ slide_urls: ['a'] }), 'carousel')).toBe(false);
    expect(matchesPostFilter(post({ slide_urls: ['a', 'b'] }), 'carousel')).toBe(true);
    expect(matchesPostFilter(post({ slide_urls: ['a'] }), 'single')).toBe(true);
    expect(matchesPostFilter(post({ media_type: 'video' }), 'single')).toBe(false);
  });

  it('counts "did you know" posts as facts', () => {
    expect(matchesPostFilter(post({ angle: 'didyouknow' }), 'fact')).toBe(true);
  });

  it('puts every topic without its own chip under Other', () => {
    expect(matchesPostFilter(post({ angle: 'countdown' }), 'other')).toBe(true);
    expect(matchesPostFilter(post({ angle: null }), 'other')).toBe(true);
    expect(matchesPostFilter(post({ angle: 'lore' }), 'other')).toBe(false);
  });
});

describe('postFilterOptions', () => {
  it('counts what each chip would show and drops the empty ones', () => {
    const options = postFilterOptions([post({ angle: 'lore' }), post({ media_type: 'video' })]);
    expect(options.map((o) => [o.value, o.count])).toEqual([
      ['all', 2],
      ['lore', 1],
      ['other', 1],
      ['reel', 1],
      ['single', 1],
    ]);
  });

  it('keeps All even with nothing to show', () => {
    expect(postFilterOptions([]).map((o) => o.value)).toEqual(['all']);
  });
});
