// Where the light runs out, in front of both of them. Along the bottom, so that nobody
// ends at the edge of the picture they were cut from, and down the sides: four in five were
// painted with the back of the head cut off in a straight line, which has to be in the dark.
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SURFACE } from '../../constants/colors';

const [r, g, b] = [1, 3, 5].map((i) => parseInt(SURFACE.ink.slice(i, i + 2), 16));
const ink = (a: number) => `rgba(${r},${g},${b},${a})`;
/** Slow at both ends, or the eye finds the line it starts on. */
const FALL = [ink(0), ink(0.12), ink(0.5), ink(0.88), ink(1)] as const;
const RISE = [...FALL].reverse() as unknown as typeof FALL;
const STOPS = [0, 0.22, 0.5, 0.78, 1] as const;
const [LEFT, RIGHT] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
];

export function StageShade({
  width,
  from,
  to,
  end,
  left,
  right,
  soft,
}: {
  width: number;
  /** Down the stage: where it starts to go, where it has gone, and the end of it. */
  from: number;
  to: number;
  end: number;
  /** How far in from each side the pictures stop. Nought or less, and they go off it. */
  left: number;
  right: number;
  /** How far it takes to fade in from there. */
  soft: number;
}) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {left > 0 ? (
        <>
          <View style={[styles.side, styles.dark, { left: 0, width: left + 1 }]} />
          <LinearGradient
            colors={RISE}
            locations={STOPS}
            start={LEFT}
            end={RIGHT}
            style={[styles.side, { left, width: Math.min(soft, width) }]}
          />
        </>
      ) : null}
      {right > 0 ? (
        <>
          <View style={[styles.side, styles.dark, { right: 0, width: right + 1 }]} />
          <LinearGradient
            colors={FALL}
            locations={STOPS}
            start={LEFT}
            end={RIGHT}
            style={[styles.side, { right, width: Math.min(soft, width) }]}
          />
        </>
      ) : null}
      <LinearGradient
        colors={FALL}
        locations={STOPS}
        style={[styles.across, { top: from, height: to - from }]}
      />
      <View style={[styles.across, styles.dark, { top: to, height: end - to }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  side: { position: 'absolute', top: 0, bottom: 0 },
  across: { position: 'absolute', left: 0, right: 0 },
  dark: { backgroundColor: SURFACE.ink },
});
