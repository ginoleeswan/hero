// The Social library's filter chips, as pure rules so they can be tested.
//
// Two of them used to lie. "Carousels" meant "anything that isn't a video", so
// it also listed every single-image post; and "Fact" missed the posts the
// generator files under `didyouknow`.
import type { SocialPost } from '../db/socialPosts';

export type PostFilter =
  | 'all'
  | 'matchup'
  | 'ranking'
  | 'guess'
  | 'fact'
  | 'lore'
  | 'brand'
  | 'other'
  | 'reel'
  | 'carousel'
  | 'single';

type Filterable = Pick<SocialPost, 'media_type' | 'slide_urls' | 'angle'>;

const TOPIC_ANGLES: Partial<Record<PostFilter, readonly string[]>> = {
  matchup: ['matchup'],
  ranking: ['ranking'],
  guess: ['guess'],
  fact: ['fact', 'didyouknow'],
  lore: ['lore'],
  brand: ['brand'],
};
const NAMED_ANGLES = new Set(Object.values(TOPIC_ANGLES).flat());

export const POST_FILTERS: { label: string; value: PostFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Matchup', value: 'matchup' },
  { label: 'Ranking', value: 'ranking' },
  { label: 'Guess', value: 'guess' },
  { label: 'Fact', value: 'fact' },
  { label: 'Lore', value: 'lore' },
  { label: 'Brand', value: 'brand' },
  { label: 'Other', value: 'other' },
  { label: 'Reels', value: 'reel' },
  { label: 'Carousels', value: 'carousel' },
  { label: 'Single images', value: 'single' },
];

export function matchesPostFilter(post: Filterable, filter: PostFilter): boolean {
  const isVideo = post.media_type === 'video';
  if (filter === 'all') return true;
  if (filter === 'reel') return isVideo;
  if (filter === 'carousel') return !isVideo && post.slide_urls.length > 1;
  if (filter === 'single') return !isVideo && post.slide_urls.length <= 1;
  if (filter === 'other') return !NAMED_ANGLES.has(post.angle ?? '');
  return TOPIC_ANGLES[filter]?.includes(post.angle ?? '') ?? false;
}

/** Chips with how many posts each would show; ones that would show none are left out. */
export function postFilterOptions(posts: readonly Filterable[]) {
  return POST_FILTERS.map((f) => ({
    ...f,
    count: posts.filter((p) => matchesPostFilter(p, f.value)).length,
  })).filter((f) => f.value === 'all' || f.count > 0);
}
