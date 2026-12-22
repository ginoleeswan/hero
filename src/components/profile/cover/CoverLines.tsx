// The words on the cover: who you are, what you have done, and who that is behind you.
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import type { ProfilePageModel } from '../../../hooks/useProfilePage';
import { loginHref } from '../../../lib/loginRedirect';
import type { ProfileStat } from '../../../lib/profile/stats';
import { Text } from '../../ui/Text';

type Look = { pressed: boolean; hovered?: boolean };
const isWeb = Platform.OS === 'web';
/** The smallest phones, where there is only room for the short of it. */
const TIGHT = 350;

function Avatar({ page }: { page: ProfilePageModel }) {
  const { avatar, avatarUploading, name } = page;
  // A long press in the app, and a right click on the web, take the photo off again.
  const menu = isWeb
    ? {
        onContextMenu: (e: { preventDefault: () => void }) => {
          e.preventDefault();
          page.removePhoto();
        },
      }
    : null;
  return (
    <Pressable
      onPress={() => void page.pickAvatar()}
      onLongPress={page.removePhoto}
      disabled={avatarUploading}
      role="button"
      accessibilityLabel={avatar ? 'Change your photo' : 'Add a photo'}
      style={({ pressed }) => [styles.avatar, pressed && styles.pressed]}
      {...(menu as object)}
    >
      {avatar ? (
        <Image source={{ uri: avatar }} style={[styles.fill, styles.photo]} contentFit="cover" />
      ) : (
        <Text style={styles.initials}>{name.slice(0, 1).toUpperCase()}</Text>
      )}
      {avatarUploading ? (
        <View style={[styles.fill, styles.busy]}>
          <ActivityIndicator color={COLORS.beige} />
        </View>
      ) : null}
      {!avatar && !avatarUploading ? (
        <View style={styles.camera}>
          <Ionicons name="camera" size={11} color={COLORS.deepNavy} />
        </View>
      ) : null}
    </Pressable>
  );
}

/** Your photo, how far you have got, and what you can do about both. */
export function Identity({ page, wide }: { page: ProfilePageModel; wide: boolean }) {
  const { tier, tierNext, joined, share, settled } = page;
  return (
    <View style={styles.identity}>
      <View style={styles.who}>
        <Avatar page={page} />
        <View style={styles.rank}>
          <Text style={styles.tier} numberOfLines={1}>
            {settled ? tier.name : ' '}
          </Text>
          <Text style={styles.small} numberOfLines={1}>
            {joined ? `Since ${joined}` : ' '}
          </Text>
        </View>
        {wide ? null : <Buttons page={page} />}
      </View>
      {tierNext.next && settled ? (
        <View style={styles.climb}>
          <View style={styles.track}>
            <View
              style={[styles.bar, isWeb && styles.grow, { width: `${Math.max(3, tierNext.pct * 100)}%` }]} // prettier-ignore
            />
          </View>
          <Text style={styles.small}>
            {tierNext.remaining} {tierNext.remaining === 1 ? 'point' : 'points'} to {tierNext.next}
          </Text>
        </View>
      ) : null}
      {page.uploadError ? <Text style={styles.small}>{page.uploadError}</Text> : null}
      {wide ? (
        <View style={styles.buttonsWide}>
          <Buttons page={page} />
        </View>
      ) : null}
      {share.card}
    </View>
  );
}

function Buttons({ page }: { page: ProfilePageModel }) {
  const tight = useWindowDimensions().width < TIGHT;
  return (
    <>
      <Pressable
        onPress={() => page.setEditingName(true)}
        role="button"
        accessibilityLabel="Change your name"
        style={({ pressed, hovered }: Look) => [styles.round, (pressed || hovered) && styles.over]}
      >
        <Ionicons name="pencil" size={17} color={INK_TEXT.primary} />
      </Pressable>
      <Pressable
        onPress={() => void page.share.run()}
        disabled={page.share.busy}
        role="button"
        accessibilityLabel="Share your universe"
        style={({ pressed, hovered }: Look) => [
          styles.share,
          tight && styles.shareTight,
          hovered && styles.shareOver,
          pressed && styles.pressed,
        ]}
      >
        {page.share.busy ? (
          <ActivityIndicator size="small" color={COLORS.deepNavy} />
        ) : (
          <Ionicons name="share-outline" size={17} color={COLORS.deepNavy} />
        )}
        {tight ? null : <Text style={styles.shareText}>Share</Text>}
      </Pressable>
    </>
  );
}

const WORDS: Record<ProfileStat['key'], [one: string, many: string, short: string]> = {
  saved: ['character', 'characters', 'saved'],
  battles: ['fight called', 'fights called', 'fights'],
  streak: ['day in a row', 'days in a row', 'streak'],
  badges: ['badge', 'badges', 'badges'],
};

/** What you have done, in numbers. Nothing for somebody with only one of them. */
export function Tally({ stats, wide }: { stats: ProfileStat[]; wide: boolean }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const tight = width < TIGHT;
  const shown = stats.filter((s) => !s.loading);
  if (shown.length < 2) return null;
  return (
    <View
      style={
        wide
          ? styles.tallyWide
          : [styles.tally, (shown.length < 4 || width >= 600) && styles.together]
      }
    >
      {shown.map((s) => {
        const toArena = s.key === 'battles' || s.key === 'streak';
        const [one, many, short] = WORDS[s.key];
        const word = tight ? short : s.value === '1' ? one : many;
        return (
          <Pressable
            key={s.key}
            disabled={!toArena}
            onPress={() => router.push('/versus')}
            role={toArena ? 'link' : undefined}
            style={wide ? styles.statWide : styles.stat}
          >
            {wide ? <Text style={styles.small}>{word}</Text> : null}
            <Text style={[styles.number, wide && styles.numberWide]}>{s.value}</Text>
            {wide ? null : <Text style={styles.small}>{word}</Text>}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Who that is, and a way to keep them. */
export function Credit({ page, wide }: { page: ProfilePageModel; wide: boolean }) {
  const router = useRouter();
  const { star } = page.cover;
  if (!page.cover.ready) return null;
  // Signed out, the invitation has said it already.
  if (!star) {
    return page.signedIn ? (
      <View style={wide && styles.askWide}>
        <Text style={[styles.pick, wide && styles.pickWide]}>Who’s on your cover?</Text>
        <Text style={styles.small}>Tap anybody below.</Text>
      </View>
    ) : null;
  }
  return (
    <View style={[styles.credit, wide && styles.creditWide]}>
      <Pressable
        onPress={() => router.push({ pathname: '/character/[id]', params: { id: star.id } })}
        role="link"
        accessibilityLabel={`Open ${star.name}`}
        style={({ pressed, hovered }: Look) => [styles.name, (pressed || hovered) && styles.dim]}
      >
        <Text style={[styles.small, styles.whole]}>On the cover</Text>
        <Text style={styles.star} numberOfLines={1}>
          {star.name}
        </Text>
        <Ionicons name="chevron-forward" size={15} color={INK_TEXT.muted} />
      </Pressable>
      {page.unsaved ? (
        <Pressable
          onPress={page.saveStar}
          role="button"
          accessibilityLabel={`Save ${star.name}`}
          style={({ pressed, hovered }: Look) => [styles.keep, (pressed || hovered) && styles.over]}
        >
          <Ionicons name="heart-outline" size={16} color={INK_TEXT.primary} />
          <Text style={styles.keepText}>Save</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Signed out: what this could be, and how to keep it. */
export function Invite({ page, wide }: { page: ProfilePageModel; wide: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { star } = page.cover;
  return (
    <View style={[styles.invite, !wide && styles.middle]}>
      <Text style={[styles.pitch, !wide && styles.centred]}>
        {star
          ? 'Your profile is a cover. Put your own name on it.'
          : 'Put them on your cover. Tap anybody below.'}
      </Text>
      <Pressable
        onPress={() => router.push(loginHref(pathname))}
        role="link"
        style={({ pressed, hovered }: Look) => [
          styles.share,
          styles.join,
          hovered && styles.shareOver,
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.shareText}>Sign in or create account</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  pressed: { transform: [{ scale: 0.96 }] },
  dim: { opacity: 0.75 },
  over: { backgroundColor: 'rgba(245,235,220,0.24)' },
  identity: { width: '100%', gap: 14 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.orange,
    marginRight: 4,
  },
  initials: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 32,
    color: COLORS.deepNavy,
  },
  // Its own, because the camera hangs over the edge and so nothing can be cut off there.
  photo: { borderRadius: 999 },
  busy: {
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11,24,32,0.5)',
  },
  camera: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 22,
    height: 22,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: COLORS.deepNavy,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.beige,
  },
  rank: { flex: 1, minWidth: 0 },
  tier: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 30,
    color: INK_TEXT.primary,
  },
  small: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 18, color: INK_TEXT.muted },
  whole: { flexShrink: 0 },
  climb: { gap: 7 },
  track: {
    height: 4,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(245,235,220,0.18)',
  },
  bar: { height: '100%', borderRadius: 999, backgroundColor: COLORS.orange },
  grow: { transition: 'width 900ms cubic-bezier(0.16, 1, 0.3, 1)' } as object,
  round: {
    width: 44,
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(245,235,220,0.12)',
  },
  share: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.orange,
  },
  shareTight: { width: 44, paddingHorizontal: 0 },
  shareOver: { backgroundColor: '#f08445' },
  shareText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: COLORS.deepNavy },
  buttonsWide: { flexDirection: 'row-reverse', justifyContent: 'flex-end', gap: 10, marginTop: 6 },
  tally: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  // Two or three pushed to both edges would look like something is missing between.
  together: { justifyContent: 'flex-start', gap: 40 },
  tallyWide: { alignItems: 'flex-end', gap: 12 },
  stat: { flexShrink: 1 },
  statWide: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  number: {
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: INK_TEXT.primary,
  },
  numberWide: { fontSize: 38, lineHeight: 48, minWidth: 48, textAlign: 'right' },
  credit: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36 },
  creditWide: { justifyContent: 'flex-end', marginTop: 14 },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    paddingVertical: 10,
    marginVertical: -10,
  },
  star: {
    flexShrink: 1,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 24,
    color: INK_TEXT.primary,
  },
  keep: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(245,235,220,0.12)',
  },
  keepText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: INK_TEXT.primary },
  pick: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 32, color: INK_TEXT.primary },
  pickWide: { fontSize: 38, lineHeight: 46, textAlign: 'right', marginBottom: 6 },
  askWide: { alignItems: 'flex-end', maxWidth: 230 },
  invite: { gap: 18, alignItems: 'flex-start' },
  middle: { alignItems: 'center' },
  pitch: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 18,
    lineHeight: 27,
    color: INK_TEXT.primary,
    maxWidth: 300,
  },
  centred: { textAlign: 'center' },
  join: { height: 50, paddingHorizontal: 24 },
});
