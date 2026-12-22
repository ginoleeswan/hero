import { useState, useEffect, useCallback } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { getProfile, upsertProfile, uploadAvatar, type UserProfile } from '../lib/db/profiles';

interface UseProfileResult {
  profile: UserProfile | null;
  loading: boolean;
  /** Somebody we know has not given a name, rather than one we could not look up. */
  unnamed: boolean;
  avatarUploading: boolean;
  error: string | null;
  pickAndUploadAvatar: () => Promise<void>;
  removeAvatar: () => Promise<void>;
  /** Whether it was saved. */
  updateDisplayName: (name: string) => Promise<boolean>;
}

export function useProfile(userId: string | undefined): UseProfileResult {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [known, setKnown] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      // Signed-out: nothing to load. Effect-based fetch (pre-React-Query).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }
    getProfile(userId)
      .then((found) => {
        setProfile(found);
        setKnown(userId);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [userId]);

  // A new account has no profile until something is saved to it, so there was nothing on
  // the screen to change.
  const created = useCallback(async () => {
    if (!userId || profile) return;
    await getProfile(userId)
      .then(setProfile)
      .catch(() => {});
  }, [userId, profile]);

  const pickAndUploadAvatar = useCallback(async () => {
    if (!userId) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (result.canceled) return;

    const uri = result.assets[0].uri;
    const prev = profile?.avatar_url ?? null;
    setProfile((p) => (p ? { ...p, avatar_url: uri } : p));
    setAvatarUploading(true);
    try {
      const url = await uploadAvatar(userId, uri);
      await upsertProfile(userId, { avatar_url: url });
      setProfile((p) => (p ? { ...p, avatar_url: url } : p));
      await created();
    } catch {
      setProfile((p) => (p ? { ...p, avatar_url: prev } : p));
      setError('Failed to upload photo. Please try again.');
      setTimeout(() => setError(null), 3000);
    } finally {
      setAvatarUploading(false);
    }
  }, [userId, profile, created]);

  const removeAvatar = useCallback(async () => {
    if (!userId) return;
    const prev = profile?.avatar_url ?? null;
    setProfile((p) => (p ? { ...p, avatar_url: null } : p));
    try {
      await upsertProfile(userId, { avatar_url: null });
    } catch {
      setProfile((p) => (p ? { ...p, avatar_url: prev } : p));
      setError('Failed to remove photo. Please try again.');
      setTimeout(() => setError(null), 3000);
    }
  }, [userId, profile]);

  const updateDisplayName = useCallback(
    async (name: string) => {
      if (!userId) return false;
      const prev = profile?.display_name ?? null;
      setProfile((p) => (p ? { ...p, display_name: name } : p));
      try {
        await upsertProfile(userId, { display_name: name });
        await created();
        return true;
      } catch {
        setProfile((p) => (p ? { ...p, display_name: prev } : p));
        setError('Failed to save name. Please try again.');
        setTimeout(() => setError(null), 3000);
        return false;
      }
    },
    [userId, profile, created],
  );

  return {
    profile,
    loading,
    unnamed: !!userId && known === userId && !profile?.display_name,
    avatarUploading,
    error,
    pickAndUploadAvatar,
    removeAvatar,
    updateDisplayName,
  };
}
