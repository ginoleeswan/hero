import { act, renderHook, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNotificationInbox } from '../../src/hooks/useNotificationInbox';

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
  setItem: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../src/hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }));
jest.mock('../../src/lib/db/takes', () => ({ getMyTakes: jest.fn().mockResolvedValue([]) }));
jest.mock('../../src/lib/db/dailyDebate', () => ({
  getYesterdayResult: jest.fn().mockResolvedValue(null),
  yesterdayIso: () => '2026-01-01',
  todayIso: () => '2026-01-02',
}));
jest.mock('../../src/lib/db/heroes', () => ({ getHeroesByIds: jest.fn().mockResolvedValue([]) }));
jest.mock('../../src/lib/db/favourites', () => ({
  getUserFavouriteHeroes: jest.fn().mockResolvedValue([]),
}));
jest.mock('../../src/lib/db/trending', () => ({
  getTrendingTitles: jest.fn().mockResolvedValue([]),
}));

// The screen acknowledges in an effect that depends on `acknowledge`. If doing it made a
// new one, the page would redraw for ever, which it did.
it('is the same function after it has been called', async () => {
  const { result } = await renderHook(() => useNotificationInbox());
  await waitFor(() => expect(result.current.loading).toBe(false));
  const before = result.current.acknowledge;
  await act(async () => before());
  expect(AsyncStorage.setItem).toHaveBeenCalledWith('inbox_seen_v1', expect.any(String));
  expect(result.current.acknowledge).toBe(before);
});
