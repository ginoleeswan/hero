// One debounced "find a hero" lookup for the admin pickers (Debate, OG cards,
// ad links). Each had its own copy: one could leave its spinner running after
// the box was cleared, one could show the previous word's results, and neither
// said when nothing matched.
import { useQuery } from '@tanstack/react-query';
import { searchHeroes } from '../lib/db/heroes';
import { flushWhenBlank, useDebouncedValue } from './useDebouncedValue';

export const HERO_PICKER_MIN = 2;

export function useHeroPickerSearch(text: string, limit = 6) {
  const typed = text.trim();
  const query = useDebouncedValue(typed, 300, flushWhenBlank);
  const ready = typed.length >= HERO_PICKER_MIN;
  const q = useQuery({
    queryKey: ['heroPicker', query, limit],
    queryFn: () => searchHeroes(query, 'All', limit),
    enabled: ready && query.length >= HERO_PICKER_MIN,
    staleTime: 60_000,
    retry: 1,
  });
  const settled = ready && query === typed && !q.isFetching;
  return {
    results: settled ? (q.data ?? []) : [],
    searching: ready && !settled,
    failed: settled && q.isError,
    noMatch: settled && q.isSuccess && q.data.length === 0,
    retry: () => void q.refetch(),
  };
}
