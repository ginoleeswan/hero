// The words on the stage: how far you have got, what you have done, and what you can change.
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import type { ProfilePageModel } from '../../../hooks/useProfilePage';
import { clueStickerUrl } from '../../../lib/game/packets';
import type { ProfileStat } from '../../../lib/profile/stats';
import { Text } from '../../ui/Text';

type Look = { pressed: boolean; hovered?: boolean };
const isWeb = Platform.OS === 'web';
const SETTLE = cubicBezier(0.16, 1, 0.3, 1);

const FILL = {
  from: { transform: [{ scaleX: 0 }] },
  to: { transform: [{ scaleX: 1 }] },
};
/** Pressed on, from a little above the page. */
const STICK = {
  from: { opacity: 0, transform: [{ scale: 1.7 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};

/** How far you have got, and how far there is to go. */
export function Rank({ page, still }: { page: ProfilePageModel; still: boolean }) {
  const { tier, tierNext, settled } = page;
  if (!settled) return <View style={styles.rank} />;
  const { next, remaining, pct } = tierNext;
  return (
    <View style={styles.rank}>
      <Text style={styles.tier}>{tier.name}</Text>
      {next ? (
        <>
          <View style={styles.track}>
            <Animated.View
              style={[
                styles.bar,
                { width: `${Math.max(4, pct * 100)}%` },
                still
                  ? null
                  : ({
                      animationName: FILL,
                      animationDuration: 1000,
                      animationDelay: 350,
                      animationTimingFunction: SETTLE,
                      animationFillMode: 'backwards',
                    } as object),
              ]}
            />
          </View>
          <Text style={styles.small}>
            {remaining} {remaining === 1 ? 'point' : 'points'} to {next}
          </Text>
        </>
      ) : null}
    </View>
  );
}

const STAT: Record<
  ProfileStat['key'],
  { one: string; many: string; art: string; tilt: number; says: string }
> = {
  saved: { one: 'saved', many: 'saved', art: 'gear-heart', tilt: -6, says: 'characters saved' },
  battles: { one: 'fight', many: 'fights', art: 'punch', tilt: 4, says: 'fights called' },
  streak: { one: 'day', many: 'days', art: 'fire', tilt: -3, says: 'days in a row' },
  badges: { one: 'badge', many: 'badges', art: 'laurel', tilt: 5, says: 'badges' },
};

/** Room for them to be large, and the smallest of phones. */
const ROOMY = 500;
const TIGHT = 330;

/** What you have done, in numbers. Nothing for somebody with only one of them. */
export function Stats({
  stats,
  still,
  room,
  spread,
  onPress,
}: {
  stats: ProfileStat[];
  still: boolean;
  /** How wide they can be, all together. */
  room: number;
  /** All the way across it, if there are enough of them. */
  spread: boolean;
  onPress: (key: ProfileStat['key']) => void;
}) {
  const shown = stats.filter((s) => !s.loading);
  if (shown.length < 2) return null;
  const large = room >= ROOMY;
  const size = large ? 46 : room < TIGHT ? 28 : 36;
  return (
    <View style={[styles.stats, spread && shown.length === 4 ? styles.spread : styles.together]}>
      {shown.map((s, i) => {
        const { one, many, art, tilt, says } = STAT[s.key];
        return (
          <Pressable
            key={s.key}
            onPress={() => onPress(s.key)}
            role="link"
            accessibilityLabel={`${s.value} ${says}`}
            style={({ pressed, hovered }: Look) => [
              styles.stat,
              room < TIGHT && styles.close,
              (pressed || hovered) && styles.dim,
            ]}
          >
            <Animated.View
              style={
                still
                  ? null
                  : ({
                      animationName: STICK,
                      animationDuration: 360,
                      animationDelay: 420 + i * 80,
                      animationTimingFunction: cubicBezier(0.3, 1.3, 0.5, 1),
                      animationFillMode: 'backwards',
                    } as object)
              }
            >
              <Image
                source={{ uri: clueStickerUrl(art, size) }}
                style={{ width: size, height: size, transform: [{ rotate: `${tilt}deg` }] }}
                contentFit="contain"
                accessible={false}
              />
            </Animated.View>
            <View>
              <Text style={[styles.number, large && styles.numberLarge]}>{s.value}</Text>
              <Text style={styles.under}>{s.value === '1' ? one : many}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A round one, or a pill if it says anything. */
export function Pill({
  icon,
  label,
  says,
  onPress,
  busy = false,
  strong = false,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  label?: string;
  /** For somebody who cannot see it. */
  says?: string;
  onPress: () => void;
  busy?: boolean;
  strong?: boolean;
}) {
  const color = strong ? COLORS.deepNavy : COLORS.beige;
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      role="button"
      accessibilityLabel={says ?? label}
      style={({ pressed, hovered }: Look) => [
        styles.pill,
        !label && styles.round,
        strong && styles.strong,
        hovered && (strong ? styles.strongOver : styles.over),
        pressed && styles.pressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={color} />
      ) : icon ? (
        <Ionicons name={icon} size={label ? 17 : 19} color={color} />
      ) : null}
      {label ? (
        <Text style={[styles.pillText, { color }]} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
    </Pressable>
  );
}

/** Who that is at the other side, and a way to keep them. */
export function With({ page }: { page: ProfilePageModel }) {
  const router = useRouter();
  const { star } = page.cover;
  if (!star) return <Text style={styles.with}>Tap anybody to have them with you.</Text>;
  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => router.push({ pathname: '/character/[id]', params: { id: star.id } })}
        role="link"
        accessibilityLabel={`Open ${star.name}`}
        style={({ pressed, hovered }: Look) => [styles.who, (pressed || hovered) && styles.dim]}
      >
        <View style={styles.whoseName}>
          <Text style={styles.with}>With</Text>
          <Text style={styles.star} numberOfLines={1}>
            {star.name}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={15} color={INK_TEXT.muted} />
      </Pressable>
      {page.unsaved ? (
        <Pill
          icon="heart-outline"
          label="Save"
          says={`Save ${star.name}`}
          onPress={page.saveStar}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { opacity: 0.75 },
  pressed: { transform: [{ scale: 0.96 }] },
  rank: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 20 },
  tier: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, lineHeight: 20, color: COLORS.beige },
  small: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 18, color: INK_TEXT.muted },
  track: {
    flex: 1,
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(245,235,220,0.18)',
  },
  bar: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.orange,
    transformOrigin: 'left',
  },
  stats: { flexDirection: 'row', alignItems: 'center' },
  spread: { justifyContent: 'space-between' },
  together: { gap: 28 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44 },
  close: { gap: 4 },
  number: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 23, color: COLORS.beige },
  numberLarge: { fontSize: 23, lineHeight: 28 },
  under: { fontFamily: 'Nunito_700Bold', fontSize: 12, lineHeight: 15, color: INK_TEXT.muted },
  pill: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: 'rgba(245,235,220,0.16)',
    ...(isWeb ? ({ backdropFilter: 'blur(10px)' } as object) : null),
  },
  round: { width: 44, paddingHorizontal: 0 },
  over: { backgroundColor: 'rgba(245,235,220,0.26)' },
  strong: { backgroundColor: COLORS.orange },
  strongOver: { backgroundColor: '#f08445' },
  pillText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1, minHeight: 44 },
  whoseName: { flexDirection: 'row', alignItems: 'baseline', gap: 6, flexShrink: 1 },
  with: { fontFamily: 'Nunito_700Bold', fontSize: 15, lineHeight: 21, color: INK_TEXT.muted },
  star: {
    flexShrink: 1,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 24,
    color: COLORS.beige,
  },
});
