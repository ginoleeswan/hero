// Badges, as stickers. One you have is stuck on; one you do not have yet is
// printed on the page with how far along you are.
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { COLORS, PAPER_TEXT } from '../../constants/colors';
import { clueStickerUrl } from '../../lib/game/packets';
import type { Badge } from '../../lib/profile/badges';
import { PRINTED } from '../game/packet/printed';
import { Text } from '../ui/Text';

const isWeb = Platform.OS === 'web';
const TILTS = [-6, 4, -3, 6, 5, -4, 3, -5];

export function BadgeSticker({ badge, size }: { badge: Badge; size: number }) {
  return (
    <View style={[{ width: size, height: size }, badge.earned ? isWeb && styles.shadow : PRINTED]}>
      <Image
        source={{ uri: clueStickerUrl(badge.art, size) }}
        style={styles.fill}
        contentFit="contain"
        accessible={false}
      />
    </View>
  );
}

export function BadgeStickers({
  badges,
  onSelect,
}: {
  badges: Badge[];
  onSelect: (badge: Badge) => void;
}) {
  return (
    <View style={styles.wall}>
      {badges.map((badge, i) => {
        const { progress } = badge;
        const state = badge.earned
          ? 'Earned'
          : progress
            ? `${Math.min(progress.current, progress.target)} of ${progress.target}`
            : 'Not yet';
        return (
          <Pressable
            key={badge.id}
            onPress={() => onSelect(badge)}
            role="button"
            accessibilityLabel={`${badge.label}. ${badge.description}. ${state}`}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
              styles.badge,
              isWeb && styles.move,
              {
                transform: [{ scale: pressed ? 0.95 : hovered ? 1.05 : 1 }],
              },
            ]}
          >
            <View style={{ transform: [{ rotate: `${badge.earned ? TILTS[i % 8] : 0}deg` }] }}>
              <BadgeSticker badge={badge} size={72} />
            </View>
            <Text style={[styles.label, !badge.earned && styles.labelOff]} numberOfLines={2}>
              {badge.label}
            </Text>
            <Text style={styles.state}>{state}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wall: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingTop: 10,
    rowGap: 22,
  },
  badge: { width: '25%', alignItems: 'center', paddingHorizontal: 4 },
  fill: { width: '100%', height: '100%' },
  move: {
    transitionProperty: 'transform',
    transitionDuration: '260ms',
    transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  } as object,
  shadow: {
    filter: 'drop-shadow(0 1px 1px rgba(20,34,40,0.28)) drop-shadow(0 4px 6px rgba(20,34,40,0.2))',
  } as object,
  label: {
    marginTop: 8,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13,
    lineHeight: 17,
    color: COLORS.navy,
    textAlign: 'center',
  },
  labelOff: { color: PAPER_TEXT.muted },
  state: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    lineHeight: 17,
    color: PAPER_TEXT.muted,
    textAlign: 'center',
  },
});
