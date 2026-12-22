import { act, renderHook } from '@testing-library/react-native';
import { useState } from 'react';
import { useProfilePage } from '../../src/hooks/useProfilePage';
import { addFavourite, removeFavourite, type FavouriteHero } from '../../src/lib/db/favourites';

const mockShowToast = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('../../src/components/ui/Toast', () => ({
  useToast: () => ({ toast: null, showToast: mockShowToast }),
}));
jest.mock('../../src/lib/db/favourites', () => ({
  addFavourite: jest.fn(),
  removeFavourite: jest.fn(),
}));
jest.mock('../../src/lib/db/takes', () => ({ deleteTake: jest.fn() }));
jest.mock('../../src/lib/db/taste', () => ({
  dominantAlignment: () => null,
  shortPublisher: (n: string) => n,
}));
jest.mock('../../src/lib/query/queryClient', () => ({
  queryClient: { invalidateQueries: jest.fn() },
}));
const mockUser = { id: 'u', email: 'a@example.com', created_at: '2026-12-01T00:00:00Z' };
jest.mock('../../src/hooks/useAuth', () => ({ useAuth: () => ({ user: mockUser }) }));
jest.mock('../../src/hooks/useCoverStar', () => ({
  useCoverStar: () => ({ star: null, bench: [], ready: true, choose: jest.fn() }),
}));
jest.mock('../../src/hooks/useDonationNudge', () => ({
  useDonationNudge: () => ({ syncMilestones: jest.fn(), requestNudge: jest.fn() }),
}));
jest.mock('../../src/hooks/useProfile', () => ({
  useProfile: () => ({ profile: null, loading: false }),
}));
jest.mock('../../src/hooks/useUniverseShareImage', () => ({
  useUniverseShareImage: () => ({ share: jest.fn(), busy: false, hiddenCard: null }),
}));
jest.mock('../../src/hooks/useProfileData', () => ({ useProfileData: jest.fn() }));
const useProfileData = jest.requireMock('../../src/hooks/useProfileData')
  .useProfileData as jest.Mock;

const add = addFavourite as jest.Mock;
const remove = removeFavourite as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  useProfileData.mockImplementation(() => {
    const [favourites, setFavourites] = useState<FavouriteHero[]>([]);
    return {
      favourites, setFavourites, takes: [], setTakes: jest.fn(), battle: null, contributions: [],
      taste: null, loading: false, settled: true, refetch: jest.fn(),
    }; // prettier-ignore
  });
});

it('keeps showing who to save after the first is saved', async () => {
  add.mockResolvedValue(undefined);
  const { result } = renderHook(() => useProfilePage());
  const { offered } = result.current;
  expect(offered.length).toBeGreaterThan(0);
  await act(async () => result.current.toggleSaved(offered[0]));
  expect(result.current.favourites.map((h) => h.id)).toEqual([offered[0].id]);
  expect(result.current.offered).toEqual(offered);
});

it('sends a quick save and removal in the order they were tapped', async () => {
  let finish: () => void = () => {};
  add.mockReturnValue(new Promise<void>((done) => (finish = done)));
  remove.mockResolvedValue(undefined);
  const { result } = renderHook(() => useProfilePage());
  const [who] = result.current.offered;
  await act(async () => result.current.toggleSaved(who));
  await act(async () => result.current.toggleSaved(who));
  expect(result.current.favourites).toEqual([]);
  expect(remove).not.toHaveBeenCalled();
  await act(async () => finish());
  expect(remove).toHaveBeenCalledWith('u', who.id);
});

it('takes them back out, and says so, when it could not be saved', async () => {
  add.mockRejectedValue(new Error('offline'));
  const { result } = renderHook(() => useProfilePage());
  const [who] = result.current.offered;
  await act(async () => result.current.toggleSaved(who));
  expect(result.current.favourites).toEqual([]);
  expect(mockShowToast).toHaveBeenLastCalledWith(expect.stringContaining("Couldn't save"));
});

it('puts somebody back where they were when that is undone', async () => {
  add.mockResolvedValue(undefined);
  remove.mockResolvedValue(undefined);
  const { result } = renderHook(() => useProfilePage());
  const [a, b, c] = result.current.offered;
  for (const who of [a, b, c]) await act(async () => result.current.toggleSaved(who));
  const before = result.current.favourites.map((h) => h.id);
  expect(before).toEqual([c.id, b.id, a.id]);
  await act(async () => result.current.unsave(result.current.favourites[1]));
  expect(result.current.favourites.map((h) => h.id)).toEqual([c.id, a.id]);
  const [, undo] = mockShowToast.mock.lastCall as [string, { label: string; run: () => void }];
  expect(undo.label).toBe('Undo');
  await act(async () => undo.run());
  expect(result.current.favourites.map((h) => h.id)).toEqual(before);
  expect(add).toHaveBeenLastCalledWith('u', b.id);
});
