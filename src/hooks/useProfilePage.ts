// Everything the profile page knows and can do, on every platform. The screens in
// app/(tabs)/profile only decide what it scrolls in.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import type { Ionicons } from '@expo/vector-icons';
import type { ConfirmRequest } from '../components/ui/ConfirmSheet';
import { useToast } from '../components/ui/Toast';
import { addFavourite, removeFavourite, type FavouriteHero } from '../lib/db/favourites';
import { deleteTake, type MyTake } from '../lib/db/takes';
import { dominantAlignment, shortPublisher } from '../lib/db/taste';
import { computeBadges, earnedCount, type Badge } from '../lib/profile/badges';
import { fanTier, tierProgress } from '../lib/profile/fanTier';
import { FAMOUS_STARS, type Star } from '../lib/profile/star';
import { buildProfileStats } from '../lib/profile/stats';
import { mainUniverse } from '../lib/profile/page';
import { exploreKeys } from '../lib/query/keys';
import { queryClient } from '../lib/query/queryClient';
import { useAuth } from './useAuth';
import { useCoverStar } from './useCoverStar';
import { useDonationNudge } from './useDonationNudge';
import { useKeptName } from './useKeptName';
import { useProfile } from './useProfile';
import { useProfileData } from './useProfileData';
import { useUniverseShareImage } from './useUniverseShareImage';

const username = (email: string) => email.split('@')[0] ?? email;
const NOBODY: FavouriteHero[] = [];

/** Something worth doing with a new profile. */
interface NextStep {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  done: boolean;
  onPress: () => void;
}

export function useProfilePage() {
  const router = useRouter();
  const { user } = useAuth();
  const me = useProfile(user?.id);
  const { profile } = me;
  const signedIn = !!user;
  const data = useProfileData(user?.id);
  const { setFavourites, setTakes, battle, contributions, taste, takes, settled } = data;
  const favourites = user ? data.favourites : NOBODY;
  const loading = !!user && data.loading;
  const cover = useCoverStar(user, favourites, loading);

  const [editingName, setEditingName] = useState(false);
  const [badge, setBadge] = useState<Badge | null>(null);
  const [confirming, setConfirming] = useState<ConfirmRequest | null>(null);
  const { toast, showToast } = useToast();
  const nudge = useDonationNudge();

  const name = profile?.display_name ?? username(user?.email ?? '');
  const joined = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : null;

  // ── What you like ─────────────────────────────────────────────────────────
  const leans = taste ? dominantAlignment(taste) : null;
  const universe = mainUniverse(taste?.publishers ?? [], shortPublisher);
  const chips = taste
    ? [...new Set([...taste.franchises.map((f) => f.name), ...taste.tags.map((t) => t.label)])]
    : [];
  const hasTaste = !!taste && taste.basedOn > 0 && (!!leans || !!universe || chips.length > 0);

  // ── What you have done ────────────────────────────────────────────────────
  const votes = battle?.total ?? 0;
  const badges = computeBadges({
    accountCreatedAt: user?.created_at ?? null,
    favourites: favourites.length,
    votes,
    streak: battle?.streak ?? 0,
    topPublisher: taste?.publishers[0]?.name ?? null,
    isSupporter: profile?.is_supporter ?? false,
  });
  const earned = earnedCount(badges);
  const done = {
    saves: favourites.length,
    votes,
    contributions: contributions.length,
    badges: earned,
  };
  const tier = fanTier(done);
  const stats = buildProfileStats({
    savedCount: favourites.length,
    favouritesLoading: loading,
    battle,
    badgesEarned: earned,
  });

  useEffect(() => {
    // Only once all of it is in: half a picture could look like a level gained when
    // the other half arrives.
    if (!signedIn || !settled) return;
    void nudge.syncMilestones({
      tier: tier.name,
      earnedBadgeIds: badges.filter((b) => b.earned).map((b) => b.id),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, settled, tier.name, badges]);

  // ── Things to do ──────────────────────────────────────────────────────────
  const share = useUniverseShareImage({
    displayName: name,
    avatarUri: profile?.avatar_url ?? null,
    insight: [leans, universe].filter(Boolean).join(' · '),
    chips: chips.slice(0, 8),
    topHeroes: favourites
      .slice(0, 3)
      .map((h) => ({ name: h.name, uri: h.portrait_url ?? h.image_url ?? null })),
    savedCount: favourites.length,
    badgesEarned: earned,
  });
  const shareUniverse = async () => {
    const result = await share.share();
    if (result === 'error') return showToast('Could not create your card');
    if (result === 'unsupported') return showToast('Sharing not available');
    if (result === 'downloaded') showToast('Saved your universe card');
    void nudge.requestNudge('share');
  };

  // The name they put on a cover before they had an account goes on this one, once, if
  // it has none of its own.
  const { name: given, forget } = useKeptName();
  const { updateDisplayName, unnamed } = me;
  const claimed = useRef(false);
  useEffect(() => {
    if (!given.trim() || !unnamed || claimed.current) return;
    claimed.current = true;
    void updateDisplayName(given.trim()).then((saved) => saved && forget());
  }, [given, forget, unnamed, updateDisplayName]);

  const rename = async (next: string) => {
    await me.updateDisplayName(next);
    showToast('Display name updated');
  };

  const removePhoto = () => {
    if (!profile?.avatar_url) return;
    setConfirming({
      title: 'Profile photo',
      message: 'Remove your profile photo?',
      confirmLabel: 'Remove photo',
      onConfirm: () => void me.removeAvatar(),
    });
  };

  const refreshExplore = (id: string) =>
    void queryClient.invalidateQueries({ queryKey: exploreKeys.favourites(id) });
  const { star } = cover;
  /** Whoever is on the cover, if they could be saved and have not been. */
  const unsaved =
    user && star && !loading && !favourites.some((h) => h.id === star.id) ? star : null;
  // One heart tapped on and off quickly is two requests. The second waits for the
  // first, or they could arrive the other way round and leave the wrong answer.
  const lastWrite = useRef<Promise<unknown>>(Promise.resolve());
  const inTurn = (write: () => Promise<unknown>) => {
    const next = lastWrite.current.then(write);
    lastWrite.current = next.catch(() => {});
    return next;
  };
  const save = (who: Star) => {
    if (!user) return;
    const hero: FavouriteHero = {
      id: who.id,
      name: who.name,
      image_url: who.image_url ?? null,
      portrait_url: who.portrait_url ?? null,
    };
    setFavourites((all) => (all.some((h) => h.id === hero.id) ? all : [hero, ...all]));
    showToast(`Saved ${hero.name}`);
    inTurn(() => addFavourite(user.id, hero.id))
      .then(() => refreshExplore(user.id))
      .catch(() => {
        setFavourites((all) => all.filter((h) => h.id !== hero.id));
        showToast(`Couldn't save ${hero.name}. Try again.`);
      });
  };

  const saveStar = () => {
    if (unsaved) save(unsaved);
  };

  const unsave = (hero: FavouriteHero) => {
    if (!user) return;
    setFavourites((all) => all.filter((h) => h.id !== hero.id));
    showToast(`Removed ${hero.name}`);
    inTurn(() => removeFavourite(user.id, hero.id))
      .then(() => refreshExplore(user.id))
      .catch(() => {
        // Back again, or it would say one thing here and another everywhere else.
        setFavourites((all) => (all.some((h) => h.id === hero.id) ? all : [hero, ...all]));
        showToast(`Couldn't remove ${hero.name}. Try again.`);
      });
  };
  const askToUnsave = (hero: FavouriteHero) =>
    setConfirming({
      title: hero.name,
      message: `Take ${hero.name} out of your characters?`,
      confirmLabel: 'Remove',
      onConfirm: () => unsave(hero),
    });

  // Somebody who had nobody when they got here is shown some. They stay for the visit,
  // so that saving one does not move the rest from under a thumb.
  const [hadNobody, setHadNobody] = useState(false);
  if (signedIn && settled && !loading && favourites.length === 0 && !hadNobody) setHadNobody(true);

  const removeTake = (id: string) => {
    const confirm = () => {
      let take: MyTake | undefined;
      let at = 0;
      setTakes((all) => {
        at = all.findIndex((t) => t.id === id);
        take = all[at];
        return all.filter((t) => t.id !== id);
      });
      deleteTake(id)
        .then((ok) => {
          if (ok || !take) return;
          const back = take;
          setTakes((all) => [...all.slice(0, at), back, ...all.slice(at)]);
          showToast('Could not delete your take');
        })
        .catch(() => {});
    };
    setConfirming({
      title: 'Delete take',
      message: 'Delete this take? This cannot be undone.',
      confirmLabel: 'Delete',
      onConfirm: confirm,
    });
  };

  // Not until it is known what has been done, or it is offered and then taken away.
  const steps: NextStep[] =
    !signedIn || loading || me.loading || !settled
      ? []
      : [
          {
            id: 'favourite',
            icon: 'heart-outline',
            label: unsaved ? `Save ${unsaved.name}` : 'Save your first character',
            done: favourites.length > 0,
            onPress: unsaved ? saveStar : () => router.push('/explore'),
          },
          {
            id: 'vote',
            icon: 'flash-outline',
            label: 'Call a fight in the Arena',
            done: votes > 0,
            onPress: () => router.push('/versus'),
          },
          {
            id: 'avatar',
            icon: 'camera-outline',
            label: 'Add a profile photo',
            done: !!profile?.avatar_url,
            onPress: () => void me.pickAndUploadAvatar(),
          },
          {
            id: 'name',
            icon: 'create-outline',
            label: 'Choose the name on your cover',
            done: !!profile?.display_name,
            onPress: () => setEditingName(true),
          },
        ];

  const { refetch } = data;
  const refresh = useCallback(
    () => (signedIn ? refetch() : Promise.resolve()),
    [signedIn, refetch],
  );
  const title = signedIn ? name : (star?.name ?? 'Who’s your hero?');

  return {
    signedIn,
    name,
    /** The big words on the cover. */
    title: signedIn && me.loading ? ' ' : title,
    joined,
    avatar: profile?.avatar_url ?? null,
    avatarUploading: me.avatarUploading,
    uploadError: me.error,
    pickAvatar: me.pickAndUploadAvatar,
    removePhoto,
    supporter: profile?.is_supporter ?? false,
    cover,
    unsaved,
    saveStar,
    tier,
    tierNext: tierProgress(done),
    stats,
    settled: !signedIn || settled,
    loading,
    favourites,
    askToUnsave,
    /** Offered to somebody who has not saved anybody. */
    offered: signedIn && hadNobody ? FAMOUS_STARS : [],
    toggleSaved: (who: Star) => {
      const mine = favourites.find((h) => h.id === who.id);
      if (mine) unsave(mine);
      else save(who);
    },
    taste: hasTaste ? taste : null,
    leans,
    universe,
    chips: chips.slice(0, 8),
    badges,
    earned,
    badge,
    setBadge,
    battle,
    takes: user ? takes : [],
    removeTake,
    contributions: user ? contributions : [],
    steps,
    share: { run: shareUniverse, busy: share.busy, card: share.hiddenCard },
    editingName,
    setEditingName,
    rename,
    confirming,
    setConfirming,
    toast,
    nudge,
    refresh,
  };
}

export type ProfilePageModel = ReturnType<typeof useProfilePage>;
