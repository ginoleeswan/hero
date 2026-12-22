import { act, renderHook, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import React, { type ReactNode } from 'react';
import { useCoverStar } from '../../src/hooks/useCoverStar';
import { saveStar } from '../../src/lib/db/coverStar';
import { getHeroesByIds } from '../../src/lib/db/heroes';
import { FAMOUS_STARS, type Star } from '../../src/lib/profile/star';

jest.mock('../../src/lib/db/coverStar', () => ({
  savedStar: (user: User | null) => user?.user_metadata?.cover_star ?? null,
  saveStar: jest.fn(() => Promise.resolve()),
}));
jest.mock('../../src/lib/db/heroes', () => ({ getHeroesByIds: jest.fn() }));
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn(() => Promise.resolve()) },
}));

const kept = AsyncStorage.getItem as jest.Mock;
const lookup = getHeroesByIds as jest.Mock;
const save = saveStar as jest.Mock;
const [one, two] = FAMOUS_STARS;
const mine: Star = { id: 'mine', name: 'Mine' };
const NONE: Star[] = [];
const MINE = [mine];
const account = (star?: string) =>
  ({ id: 'u', user_metadata: { cover_star: star } }) as unknown as User;

const show = (user: User | null, saved: Star[] = NONE) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useCoverStar(user, saved, false), { wrapper });
};

beforeEach(() => {
  jest.clearAllMocks();
  kept.mockResolvedValue(null);
  lookup.mockResolvedValue([]);
});

it('is nobody until somebody is picked', async () => {
  const { result } = show(null);
  await waitFor(() => expect(result.current.ready).toBe(true));
  expect(result.current.star).toBeNull();
});

it('is the account’s before the device’s', async () => {
  kept.mockResolvedValue(two.id);
  const { result } = show(account(one.id));
  await waitFor(() => expect(result.current.ready).toBe(true));
  expect(result.current.star?.id).toBe(one.id);
});

it('keeps a pick made before signing up', async () => {
  kept.mockResolvedValue(two.id);
  const { result } = show(account());
  await waitFor(() => expect(result.current.star?.id).toBe(two.id));
});

it('is the latest saved for somebody who never picked', async () => {
  const { result } = show(account(), MINE);
  await waitFor(() => expect(result.current.star?.id).toBe('mine'));
});

it('looks up somebody it does not have, and copes when they are gone', async () => {
  lookup.mockResolvedValue([{ id: 'far', name: 'Far' }]);
  const found = show(account('far'));
  await waitFor(() => expect(found.result.current.star?.name).toBe('Far'));
  expect(found.result.current.bench.some((s) => s.id === 'far')).toBe(true);
  lookup.mockResolvedValue([]);
  const gone = show(account('gone'), MINE);
  await waitFor(() => expect(gone.result.current.star?.id).toBe('mine'));
});

it('saves the last of several tried on, and only to an account', async () => {
  const signedIn = show(account());
  await waitFor(() => expect(signedIn.result.current.ready).toBe(true));
  await act(async () => signedIn.result.current.choose(one));
  await act(async () => signedIn.result.current.choose(two));
  expect(signedIn.result.current.star?.id).toBe(two.id);
  expect(save).not.toHaveBeenCalled();
  // Leaving before the wait is over still counts.
  await act(async () => signedIn.unmount());
  expect(save.mock.calls).toEqual([[two.id]]);

  save.mockClear();
  const guest = show(null);
  await waitFor(() => expect(guest.result.current.ready).toBe(true));
  await act(async () => guest.result.current.choose(one));
  await act(async () => guest.unmount());
  expect(save).not.toHaveBeenCalled();
  expect(AsyncStorage.setItem).toHaveBeenLastCalledWith('cover_star_v1', one.id);
});
