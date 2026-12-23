// A fight you could settle: the two of them, and the question. They lean in when you point.
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { ORANGE_INK, PAPER_TEXT } from '../../constants/colors';
import type { Drawable } from '../../lib/debate/debate';
import { Text } from '../ui/Text';
import { FightPicture } from './FightPicture';

/** How tall one is for how wide. */
export const FIGHT_SHAPE = 0.76;

export function FightCard({
  a,
  b,
  width,
  small,
  onOpen,
}: {
  a: Drawable;
  b: Drawable;
  width: number;
  /** The first of them is the underdog. */
  small?: boolean;
  onOpen: () => void;
}) {
  const [over, setOver] = useState(false);
  const height = Math.round(width * FIGHT_SHAPE);
  return (
    <Pressable
      onPress={onOpen}
      onHoverIn={() => setOver(true)}
      onHoverOut={() => setOver(false)}
      role="link"
      accessibilityLabel={`${a.name} or ${b.name}?`}
      style={({ pressed }) => [styles.card, { width }, pressed && styles.pressed]}
    >
      <View style={{ height }}>
        <FightPicture a={a} b={b} width={width} height={height} over={over} small={small} />
      </View>
      <Text style={[styles.question, over && styles.over]} numberOfLines={2}>
        {whole(a.name)} <Text style={[styles.question, styles.or]}>or</Text> {whole(b.name)}?
      </Text>
    </Pressable>
  );
}

/** A name is never broken in the middle when there are two of them to break between. */
const whole = (name: string) => (name.length > 15 ? name : name.replace(/ /g, '\u00a0'));

const styles = StyleSheet.create({
  card: Platform.select({
    web: { gap: 10, cursor: 'pointer', transition: 'transform 200ms ease' } as object,
    default: { gap: 10 },
  }),
  pressed: { transform: [{ scale: 0.97 }] },
  question: {
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 23,
    color: PAPER_TEXT.primary,
    textAlign: 'center',
    ...Platform.select({ web: { textWrap: 'balance' } as object, default: {} }),
  } as object,
  over: { color: ORANGE_INK },
  or: { color: PAPER_TEXT.muted },
});
