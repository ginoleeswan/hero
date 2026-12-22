// How many fighters a side. Five words and a thumb that slides between them.
import { memo } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../constants/colors';
import type { Box } from '../../lib/game/packetLayout';
import type { Size } from '../../lib/matchmaker/types';
import { boxStyle } from '../game/packet/GuessField';
import { Text } from '../ui/Text';

const SIZES: Size[] = [1, 2, 3, 4, 5];
const PAD = 4;
/** A touch past, and back. */
const SPRING = cubicBezier(0.3, 1.3, 0.5, 1);

export const SizeSwitch = memo(function SizeSwitch({
  at,
  size,
  onSize,
  still,
}: {
  at: Box;
  size: Size;
  onSize: (size: Size) => void;
  still: boolean;
}) {
  const cell = (at.w - PAD * 2) / SIZES.length;
  return (
    <View
      role="radiogroup"
      accessibilityLabel="Fighters on each side"
      style={[styles.track, boxStyle(at)]}
    >
      <Animated.View
        style={[
          styles.thumb,
          { width: cell, transform: [{ translateX: PAD + cell * (size - 1) }] },
          {
            transitionProperty: 'transform',
            transitionDuration: still ? 0 : 380,
            transitionTimingFunction: SPRING,
          } as object,
        ]}
      />
      {SIZES.map((n) => (
        <Pressable
          key={n}
          onPress={() => onSize(n)}
          role="radio"
          aria-checked={n === size}
          accessibilityLabel={n === 1 ? 'One against one' : `${n} against ${n}`}
          hitSlop={{ top: 4, bottom: 4 }}
          style={styles.cell}
        >
          <Text style={[styles.text, n === size && styles.on]}>
            {n} v {n}
          </Text>
        </Pressable>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  track: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: PAD,
    borderRadius: 999,
    backgroundColor: 'rgba(245,235,220,0.07)',
  },
  thumb: {
    position: 'absolute',
    left: 0,
    top: PAD,
    bottom: PAD,
    borderRadius: 999,
    backgroundColor: COLORS.beige,
  },
  cell: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({ web: { cursor: 'pointer' } as object, default: {} }),
  },
  text: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13.5, color: INK_TEXT.muted },
  on: { color: COLORS.deepNavy },
});
