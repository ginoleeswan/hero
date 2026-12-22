// The start of somebody's profile: their hero, framed, with their own name on it.
import { StyleSheet, View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, PAPER_TEXT } from '../../constants/colors';
import { fitLine } from '../../lib/game/fit';
import type { Star } from '../../lib/profile/star';
import { Text } from '../ui/Text';
import { Framed } from './Framed';

const DEALT = {
  animationName: {
    from: { opacity: 0, transform: [{ rotate: '-7deg' }, { scale: 0.9 }] },
    to: { opacity: 1, transform: [{ rotate: '-2.5deg' }, { scale: 1 }] },
  },
  animationDuration: 560,
  animationTimingFunction: cubicBezier(0.2, 1.3, 0.4, 1),
  animationFillMode: 'backwards',
} as object;

const PAD = 10;
const TALL = 1.16;
/** How much of a line of Flame is the letters, and what goes under it. */
const LINE = 1.24;
const PLATE = 10 + 19 + 6;
/** The size of a name with room for it. */
const most = (width: number) => (width > 280 ? 38 : width > 190 ? 30 : 23);
/** How tall one is with nothing long in it. */
export const cardHeight = (width: number): number =>
  Math.round(PAD * 2 + (width - PAD * 2) * TALL + PLATE + most(width) * LINE);

/** The widest one that is no taller than this. */
export function cardWidth(height: number): number {
  let width = 340;
  while (width > 96 && cardHeight(width) > height) width -= 4;
  return width;
}

export function YourCard({ who, name, width }: { who: Star; name: string; width: number }) {
  const still = useReducedMotion();
  const inner = width - PAD * 2;
  const title = name || 'Your name here';
  const size = Math.floor(fitLine(title, inner - 16, most(width)));
  return (
    <Animated.View key={who.id} style={[styles.card, { width }, still ? null : DEALT]}>
      <Framed
        who={{ id: who.id, name: who.name, art: who.portrait_url ?? who.image_url ?? null }}
        w={inner}
        h={Math.round(inner * TALL)}
        round={16}
        eager
      />
      <View style={styles.plate}>
        <Text
          numberOfLines={1}
          style={[
            styles.name,
            !name && styles.nobody,
            { fontSize: size, lineHeight: Math.ceil(size * LINE) },
          ]}
        >
          {title}
        </Text>
        <Text numberOfLines={1} style={styles.with}>
          with {who.name}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 10,
    borderRadius: 24,
    borderCurve: 'continuous',
    backgroundColor: COLORS.beige,
    transform: [{ rotate: '-2.5deg' }],
    boxShadow: '0 28px 56px -18px rgba(0,0,0,0.75)',
  } as object,
  plate: { alignItems: 'center', paddingTop: 10, paddingBottom: 6 },
  name: { fontFamily: 'Flame-Regular', color: COLORS.navy },
  nobody: { color: 'rgba(41,60,67,0.42)' },
  with: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, lineHeight: 19, color: PAPER_TEXT.muted },
});
