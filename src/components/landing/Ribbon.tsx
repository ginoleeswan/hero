// Everybody's name going by on an orange ribbon, stuck across where the dark meets the paper.
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { COLORS } from '../../constants/colors';
import { useInView } from '../../hooks/useInView';
import { NAMES } from '../../lib/landing/show';
import { Text } from '../ui/Text';

/** Longer than any screen, twice: when the first has gone by, the second is where it was. */
const GO = {
  animationName: {
    from: { transform: [{ translateX: '0%' }] },
    to: { transform: [{ translateX: '-50%' }] },
  },
  animationDuration: 64000,
  animationIterationCount: 'infinite',
  animationTimingFunction: 'linear',
} as object;

/** How tall it is. */
export const RIBBON = { wide: 64, small: 50 };

export function Ribbon({ width }: { width: number }) {
  const ref = useRef<View>(null);
  const going = useInView(ref);
  const still = useReducedMotion();
  const wide = width >= 768;
  const names = (key: string) => (
    <View key={key} style={styles.names}>
      {NAMES.map((name) => (
        <View key={name} style={styles.one}>
          <Text style={[styles.name, wide && styles.nameWide]}>{name}</Text>
          <Text style={styles.star}>★</Text>
        </View>
      ))}
    </View>
  );
  return (
    <View ref={ref} aria-hidden pointerEvents="none" style={styles.cut}>
      <View style={[styles.ribbon, { height: RIBBON[wide ? 'wide' : 'small'] }]}>
        <Animated.View
          style={[
            styles.names,
            still ? null : [GO, { animationPlayState: going ? 'running' : 'paused' } as object],
          ]}
        >
          {names('a')}
          {names('b')}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Clipped at the sides of the screen, and nowhere else. */
  cut: { overflowX: 'clip', zIndex: 5 } as object,
  ribbon: {
    marginHorizontal: -24,
    justifyContent: 'center',
    backgroundColor: COLORS.orange,
    transform: [{ rotate: '-1.6deg' }],
    boxShadow: '0 16px 30px -12px rgba(0,0,0,0.45)',
  } as object,
  names: { flexDirection: 'row', width: 'max-content' } as object,
  one: { flexDirection: 'row', alignItems: 'center' },
  name: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 30, color: COLORS.deepNavy },
  nameWide: { fontSize: 30, lineHeight: 38 },
  star: { marginHorizontal: 18, fontSize: 13, color: 'rgba(11,24,32,0.76)' },
});
