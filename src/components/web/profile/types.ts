import type { Dispatch, SetStateAction } from 'react';
import type { useRouter } from 'expo-router';
import type { useProfile } from '../../../hooks/useProfile';
import type { ProfileData } from '../../../hooks/useProfileData';
import type { FavouriteHero } from '../../../lib/db/favourites';
import type { Badge } from '../../../lib/profile/badges';
import type { FanTier, TierProgress } from '../../../lib/profile/fanTier';
import type { ProfileStat } from '../../../lib/profile/stats';
import type { GettingStartedStep } from '../../ui/GettingStartedCard';

type Profile = ReturnType<typeof useProfile>;

/**
 * Everything the signed-in web profile's sections render from, assembled once
 * by `app/(tabs)/profile.web.tsx`. Data still comes from `useProfile` and
 * `useProfileData`; the page derives the rest and owns every piece of UI state
 * — the section components are views over this, and each one declares the slice
 * it reads with `Pick`.
 */
export interface ProfilePageModel {
  router: ReturnType<typeof useRouter>;

  // Identity
  profile: Profile['profile'];
  name: string;
  email: string;
  joinedDate: string | null;
  avatarUploading: Profile['avatarUploading'];
  coverUploading: Profile['coverUploading'];
  uploadError: Profile['error'];
  pickAndUploadAvatar: Profile['pickAndUploadAvatar'];
  pickAndUploadCover: Profile['pickAndUploadCover'];
  handleAvatarRightClick: (e: { preventDefault: () => void }) => void;
  handleCoverRightClick: (e: { preventDefault: () => void }) => void;
  setShowEditName: Dispatch<SetStateAction<boolean>>;

  // Fan tier, stats, share
  tier: FanTier;
  tierProg: TierProgress;
  profileStats: ProfileStat[];
  handleStatPress: (key: ProfileStat['key']) => void;
  handleShareUniverse: () => Promise<void>;
  sharingUniverse: boolean;

  // Onboarding
  gettingStartedReady: boolean;
  gettingStartedSteps: GettingStartedStep[];

  // Your Universe
  showTaste: boolean;
  taste: ProfileData['taste'];
  tasteAlignment: string | null;
  tasteTopUniverse: string | null;
  tasteChips: string[];
  tasteFootnote: string;

  // Collection
  loading: ProfileData['loading'];
  favourites: ProfileData['favourites'];
  /** Mobile grid tile width. */
  thumbSize: number;
  handleUnfavourite: (hero: FavouriteHero) => void;

  // Badges
  badges: Badge[];
  badgesEarned: number;
  setSelectedBadge: Dispatch<SetStateAction<Badge | null>>;

  // Contributions + takes
  contributions: ProfileData['contributions'];
  battle: ProfileData['battle'];
  takes: ProfileData['takes'];
  handleDeleteTake: (id: string) => void;
}
