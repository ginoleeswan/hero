// Sparks going up in the light. The same few every time, so there is nothing to work out,
// and none at all for anybody who would rather things kept still.
import { StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

/** How far across, how big, how long it takes, when it starts, and how far it drifts. */
const SPARKS = [
  [50, 3, 7.2, 0, 26], [44, 2, 9.1, 1.3, -34], [57, 2, 8.3, 2.6, 30], [38, 3, 10.4, 3.4, -20],
  [63, 3, 9.6, 0.7, 24], [47, 2, 6.8, 4.1, 18], [53, 2, 7.9, 5.2, -22], [30, 2, 11.2, 2.1, 28],
  [70, 2, 10.8, 4.6, -30], [41, 2, 8.8, 6.3, 22], [59, 3, 9.9, 6.9, -18], [50, 2, 8.1, 3.1, -14],
]; // prettier-ignore

export function Embers({ height, going }: { height: number; going: boolean }) {
  const still = useReducedMotion();
  if (still) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {SPARKS.map(([x, size, seconds, after, drift], i) => (
        <Animated.View
          key={i}
          style={[
            styles.spark,
            { left: `${x}%`, width: size, height: size },
            {
              animationName: {
                '0%': { opacity: 0, transform: [{ translateY: 0 }, { translateX: 0 }] },
                '12%': { opacity: 0.9 },
                '70%': { opacity: 0.5 },
                '100%': {
                  opacity: 0,
                  transform: [{ translateY: -height * 0.62 }, { translateX: drift }],
                },
              },
              animationDuration: seconds * 1000,
              animationDelay: after * 1000,
              animationIterationCount: 'infinite',
              animationTimingFunction: 'ease-out',
              animationFillMode: 'backwards',
              animationPlayState: going ? 'running' : 'paused',
            } as object,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  spark: {
    position: 'absolute',
    bottom: '16%',
    borderRadius: 999,
    backgroundColor: '#ffc48a',
    boxShadow: '0 0 8px 1px rgba(255,150,70,0.8)',
  } as object,
});
