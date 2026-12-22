import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React, { type ReactNode } from 'react';
import { useHeroPickerSearch } from '../../src/hooks/useHeroPickerSearch';
import { searchHeroes } from '../../src/lib/db/heroes';

jest.mock('../../src/lib/db/heroes', () => ({ searchHeroes: jest.fn() }));
const mockSearch = searchHeroes as jest.MockedFunction<typeof searchHeroes>;

function setup(initial: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(({ text }: { text: string }) => useHeroPickerSearch(text), {
    wrapper,
    initialProps: { text: initial },
  });
}

beforeEach(() => mockSearch.mockReset());

describe('useHeroPickerSearch', () => {
  it('says so when nothing matches', async () => {
    mockSearch.mockResolvedValue([]);
    const { result } = await setup('zzz');
    await waitFor(() => expect(result.current.noMatch).toBe(true));
    expect(result.current.searching).toBe(false);
  });

  it('stops searching as soon as the box is cleared', async () => {
    mockSearch.mockReturnValue(new Promise(() => {}));
    const { result, rerender } = await setup('hulk');
    expect(result.current.searching).toBe(true);
    await act(async () => rerender({ text: '' }));
    expect(result.current).toMatchObject({ searching: false, results: [], noMatch: false });
  });

  it('does not search on one letter', async () => {
    const { result } = await setup('h');
    expect(result.current.searching).toBe(false);
    expect(mockSearch).not.toHaveBeenCalled();
  });
});
