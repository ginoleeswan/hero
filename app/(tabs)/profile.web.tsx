import { useEffect, useState } from 'react';
import { queryClient } from '../../src/lib/query/queryClient';
import { exploreKeys } from '../../src/lib/query/keys';
import { View, useWindowDimensions } from 'react-native';
import { EditDisplayNameModal } from '../../src/components/ui/EditDisplayNameModal';
import { ConfirmSheet, type ConfirmRequest } from '../../src/components/ui/ConfirmSheet';
import { BadgeDetailModal } from '../../src/components/ui/BadgeDetailModal';
import type { GettingStartedStep } from '../../src/components/ui/GettingStartedCard';
import { useUniverseShareImage } from '../../src/hooks/useUniverseShareImage';
import { useDonationNudge } from '../../src/hooks/useDonationNudge';
import { DonateNudge } from '../../src/components/support/DonateNudge';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/hooks/useAuth';
import { useProfile } from '../../src/hooks/useProfile';
import { useProfileData } from '../../src/hooks/useProfileData';
import { removeFavourite, type FavouriteHero } from '../../src/lib/db/favourites';
import { deleteTake, type MyTake } from '../../src/lib/db/takes';
import { dominantAlignment, shortPublisher } from '../../src/lib/db/taste';
import { computeBadges, earnedCount, type Badge } from '../../src/lib/profile/badges';
import { buildProfileStats } from '../../src/lib/profile/stats';
import { fanTier, tierProgress } from '../../src/lib/profile/fanTier';
import { Toast, useToast } from '../../src/components/ui/Toast';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { PageEndCap } from '../../src/components/web/PageEndCap';
import { PageColumn } from '../../src/components/ui/PageColumn';
import { SURFACE } from '../../src/constants/colors';
import { DesktopColumns } from '../../src/components/web/profile/DesktopColumns';
import { GuestProfile } from '../../src/components/web/profile/GuestProfile';
import { MobileSheet } from '../../src/components/web/profile/MobileSheet';
import { DesktopCover, MobileCover } from '../../src/components/web/profile/ProfileCover';
import { pageStyles } from '../../src/components/web/profile/pageStyles';
import type { ProfilePageModel } from '../../src/components/web/profile/types';

const SIDEBAR_BREAKPOINT = 640;

function username(email: string) {
  return email.split('@')[0] ?? email;
}

export default function WebProfileScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isMobile = width < SIDEBAR_BREAKPOINT;
  // Ink chrome over a beige canvas, declared together (before the guest early-
  // return so it applies in both states). Ink — not navy — so iOS doesn't wash
  // the status bar to a light scrim; the cover banner's dark top fuses with it.
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  const { user } = useAuth();
  const {
    profile,
    loading: profileLoading,
    avatarUploading,
    coverUploading,
    error: uploadError,
    pickAndUploadAvatar,
    pickAndUploadCover,
    removeAvatar,
    removeCover,
    updateDisplayName,
  } = useProfile(user?.id);
  const {
    favourites,
    setFavourites,
    battle,
    contributions,
    taste,
    takes,
    setTakes,
    loading,
    settled,
    refetch,
  } = useProfileData(user?.id);
  const [showEditName, setShowEditName] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<Badge | null>(null);
  const [confirming, setConfirming] = useState<ConfirmRequest | null>(null);
  const { toast, showToast } = useToast();

  useEffect(() => {
    refetch();
  }, [refetch]);

  useEffect(() => {
    const handler = () => {
      if (!document.hidden) refetch();
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, [refetch]);

  const handleAvatarRightClick = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    if (!profile?.avatar_url) return;
    setConfirming({
      title: 'Profile Photo',
      message: 'Remove your profile photo?',
      confirmLabel: 'Remove Photo',
      onConfirm: removeAvatar,
    });
  };

  const handleCoverRightClick = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    if (!profile?.cover_url) return;
    setConfirming({
      title: 'Cover Photo',
      message: 'Remove your cover photo?',
      confirmLabel: 'Remove Photo',
      onConfirm: removeCover,
    });
  };

  const email = user?.email ?? '';
  const name = profile?.display_name ?? username(email);
  const joinedDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : null;

  // "Your Universe" — a one-line lean + a handful of franchise/tag chips.
  const tasteChips = taste
    ? Array.from(
        new Set([...taste.franchises.map((f) => f.name), ...taste.tags.map((t) => t.label)]),
      ).slice(0, 8)
    : [];
  // Two headline taste facets, shown as a structured readout in "Your Universe".
  const tasteAlignment = taste ? dominantAlignment(taste) : null;
  const tasteTopUniverse = taste?.publishers[0]?.name
    ? shortPublisher(taste.publishers[0].name)
    : null;
  // Kept as a single joined string for the shareable universe card.
  const tasteInsight = [tasteAlignment, tasteTopUniverse].filter(Boolean).join(' · ');
  const showTaste = !!taste && taste.basedOn > 0 && (!!tasteInsight || tasteChips.length > 0);
  const tasteFootnote = taste
    ? `Based on ${taste.basedOn} ${taste.basedOn === 1 ? 'character' : 'characters'} you've saved & viewed`
    : '';

  // Badges — derived from account age + favourites + matchup record + taste.
  const badges = computeBadges({
    accountCreatedAt: user?.created_at ?? null,
    favourites: favourites.length,
    votes: battle?.total ?? 0,
    streak: battle?.streak ?? 0,
    topPublisher: taste?.publishers[0]?.name ?? null,
    isSupporter: profile?.is_supporter ?? false,
  });
  const badgesEarned = earnedCount(badges);

  // Fan tier — a single aspirational identity label from overall activity.
  const tierInput = {
    saves: favourites.length,
    votes: battle?.total ?? 0,
    contributions: contributions.length,
    badges: badgesEarned,
  };
  const tier = fanTier(tierInput);
  const tierProg = tierProgress(tierInput);

  const nudge = useDonationNudge();
  useEffect(() => {
    // Gate on `settled` (all sources loaded), not `loading` (favourites only),
    // so the tier/badge snapshot is complete — a partial baseline could
    // otherwise trigger a spurious "level-up" nudge when the slow RPCs land.
    if (!settled) return;
    void nudge.syncMilestones({
      tier: tier.name,
      earnedBadgeIds: badges.filter((b) => b.earned).map((b) => b.id),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled, tier.name, badges]);

  const profileStats = buildProfileStats({
    savedCount: favourites.length,
    favouritesLoading: loading,
    battle,
    badgesEarned,
  });

  const handleStatPress = (key: 'saved' | 'battles' | 'streak' | 'badges') => {
    if (key === 'battles' || key === 'streak') router.push('/versus');
  };

  // Shareable "My Universe" poster — off-screen card + share().
  const {
    hiddenCard: universeCard,
    share: shareUniverse,
    busy: sharingUniverse,
  } = useUniverseShareImage({
    displayName: name,
    avatarUri: profile?.avatar_url ?? null,
    insight: tasteInsight,
    chips: tasteChips,
    topHeroes: favourites
      .slice(0, 3)
      .map((h) => ({ name: h.name, uri: h.portrait_url ?? h.image_url ?? null })),
    savedCount: favourites.length,
    badgesEarned,
  });

  const handleShareUniverse = async () => {
    const result = await shareUniverse();
    if (result === 'error') showToast('Could not create your card');
    else if (result === 'unsupported') showToast('Sharing not available');
    else {
      if (result === 'downloaded') showToast('Saved your universe card');
      void nudge.requestNudge('share'); // success: 'shared' | 'downloaded'
    }
  };

  // Onboarding checklist — disappears once every step is complete. Hold it back
  // until both data sources have loaded; otherwise every step reads as not-done
  // during the loading window and the card flashes in then vanishes.
  const gettingStartedReady = !loading && !profileLoading;
  const gettingStartedSteps: GettingStartedStep[] = [
    {
      id: 'favourite',
      icon: 'heart-outline',
      label: 'Save your first character',
      done: favourites.length > 0,
      onPress: () => router.push('/explore'),
    },
    {
      id: 'vote',
      icon: 'flash-outline',
      label: 'Call a daily battle',
      done: (battle?.total ?? 0) > 0,
      onPress: () => router.push('/versus'),
    },
    {
      id: 'avatar',
      icon: 'camera-outline',
      label: 'Add a profile photo',
      done: !!profile?.avatar_url,
      onPress: pickAndUploadAvatar,
    },
    {
      id: 'name',
      icon: 'create-outline',
      label: 'Set your display name',
      done: !!profile?.display_name,
      onPress: () => setShowEditName(true),
    },
  ];

  const handleUpdateName = async (newName: string) => {
    await updateDisplayName(newName);
    showToast('Display name updated');
  };

  const handleDeleteTake = (id: string) => {
    // Optimistic removal with rollback: deleteTake resolves false on failure,
    // in which case the take goes back where it was (list is created_at-ordered).
    const confirm = () => {
      let removed: MyTake | undefined;
      let removedAt = 0;
      setTakes((prev) => {
        removedAt = prev.findIndex((t) => t.id === id);
        removed = prev[removedAt];
        return prev.filter((t) => t.id !== id);
      });
      deleteTake(id)
        .then((ok) => {
          if (ok || !removed) return;
          const take = removed;
          setTakes((prev) => [...prev.slice(0, removedAt), take, ...prev.slice(removedAt)]);
          showToast('Could not delete take');
        })
        .catch(() => {});
    };
    setConfirming({
      title: 'Delete Take',
      message: 'Delete this take? This cannot be undone.',
      confirmLabel: 'Delete',
      onConfirm: confirm,
    });
  };

  const handleUnfavourite = (hero: FavouriteHero) => {
    if (!user) return;
    setConfirming({
      title: 'Remove Favourite',
      message: `Remove ${hero.name} from your favourites?`,
      confirmLabel: 'Remove',
      onConfirm: () => {
        // Optimistic removal WITH rollback — a swallowed failure left the UI
        // and DB diverged (hero reappeared on the next refetch with a false
        // "Removed" toast already shown).
        setFavourites((prev) => prev.filter((h) => h.id !== hero.id));
        showToast(`Removed ${hero.name}`);
        void queryClient.invalidateQueries({ queryKey: exploreKeys.favourites(user.id) });
        removeFavourite(user.id, hero.id).catch(() => {
          setFavourites((prev) => (prev.some((h) => h.id === hero.id) ? prev : [hero, ...prev]));
          showToast(`Couldn't remove ${hero.name} — try again`);
        });
      },
    });
  };

  const thumbSize = (width - 32 - 8) / 3;

  // All hooks above run unconditionally; the guest view branches only here.
  if (!user) return <GuestProfile isMobile={isMobile} />;

  const model: ProfilePageModel = {
    router,
    profile,
    name,
    email,
    joinedDate,
    avatarUploading,
    coverUploading,
    uploadError,
    pickAndUploadAvatar,
    pickAndUploadCover,
    handleAvatarRightClick,
    handleCoverRightClick,
    setShowEditName,
    tier,
    tierProg,
    profileStats,
    handleStatPress,
    handleShareUniverse,
    sharingUniverse,
    gettingStartedReady,
    gettingStartedSteps,
    showTaste,
    taste,
    tasteAlignment,
    tasteTopUniverse,
    tasteChips,
    tasteFootnote,
    loading,
    favourites,
    thumbSize,
    handleUnfavourite,
    badges,
    badgesEarned,
    setSelectedBadge,
    contributions,
    battle,
    takes,
    handleDeleteTake,
  };

  const overlays = (
    <>
      <EditDisplayNameModal
        visible={showEditName}
        currentName={name}
        onClose={() => setShowEditName(false)}
        onSubmit={handleUpdateName}
      />
      <ConfirmSheet request={confirming} onClose={() => setConfirming(null)} />
      <BadgeDetailModal badge={selectedBadge} onClose={() => setSelectedBadge(null)} />
      {universeCard}
      <Toast message={toast.message} visible={toast.visible} />
      <DonateNudge
        visible={nudge.visible && !profile?.is_supporter}
        onConvert={nudge.onConvert}
        onDismiss={nudge.onDismiss}
      />
    </>
  );

  if (isMobile) {
    return (
      <View style={pageStyles.root}>
        <View style={pageStyles.scroll}>
          <MobileCover {...model} />

          {/* Everything below the cover is a settings-shaped column — cap and
              centre it so it doesn't stretch edge to edge on a landscape iPad
              in narrow (mobile-web) layout. The cover itself stays outside,
              full-bleed. In practice this branch only renders below the
              SIDEBAR_BREAKPOINT (640), narrower than PageColumn's cap, so it
              is a no-op today — kept for parity with the native screen and as
              a guard if that breakpoint ever changes. */}
          <PageColumn>
            <MobileSheet {...model} />
          </PageColumn>
        </View>

        {/* Close the paper sheet onto the ink floor (constant-ink chrome). */}
        <PageEndCap />

        {overlays}
      </View>
    );
  }

  // ── Desktop layout ────────────────────────────────────────────────────────────
  return (
    <View style={pageStyles.root}>
      <DesktopCover {...model} />

      {/* Content — max 1200px */}
      <View style={pageStyles.contentOuter as object}>
        <DesktopColumns {...model} />
      </View>

      {/* Close the paper sheet onto the ink floor (constant-ink chrome). */}
      <PageEndCap />

      {overlays}
    </View>
  );
}
