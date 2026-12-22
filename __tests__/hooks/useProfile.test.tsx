import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useProfile } from '../../src/hooks/useProfile';
import { getProfile, upsertProfile } from '../../src/lib/db/profiles';

jest.mock('expo-image-picker', () => ({}));
jest.mock('../../src/lib/db/profiles', () => ({
  getProfile: jest.fn(),
  upsertProfile: jest.fn(),
  uploadAvatar: jest.fn(),
}));
const load = getProfile as jest.Mock;
const save = upsertProfile as jest.Mock;

beforeEach(() => {
  jest.resetAllMocks();
  save.mockResolvedValue(undefined);
});

describe('useProfile', () => {
  it('shows the name of a new account as soon as it is given one', async () => {
    load.mockResolvedValueOnce(null).mockResolvedValue({ id: 'u1', display_name: 'Ada' });
    const { result } = renderHook(() => useProfile('u1'));
    await waitFor(() => expect(result.current.unnamed).toBe(true));
    let saved = false;
    await act(async () => {
      saved = await result.current.updateDisplayName('Ada');
    });
    expect(saved).toBe(true);
    expect(result.current.profile?.display_name).toBe('Ada');
    expect(result.current.unnamed).toBe(false);
  });

  it('does not call somebody unnamed when their profile could not be loaded', async () => {
    load.mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useProfile('u1'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.unnamed).toBe(false);
  });

  it('says when a name was not saved, and puts the old one back', async () => {
    load.mockResolvedValue({ id: 'u1', display_name: 'Ada' });
    save.mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useProfile('u1'));
    await waitFor(() => expect(result.current.profile?.display_name).toBe('Ada'));
    let saved = true;
    await act(async () => {
      saved = await result.current.updateDisplayName('Bea');
    });
    expect(saved).toBe(false);
    expect(result.current.profile?.display_name).toBe('Ada');
  });
});
