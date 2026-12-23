// The light behind two people on a stage. Facing each other, each of them has their own, and
// where the two meet is as steep as the line in the VS. On the same side, there is one.
import { StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { lightsFor, type Light } from '../../../lib/debate/light';
import { lampOf } from '../../../lib/profile/stage';
import { lamp } from '../../landing/light';

const LEAN = 0.26;
const appear = {
  animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
  animationDuration: 520,
  animationFillMode: 'backwards',
};

export function PairLight({
  mine,
  theirs,
  facing,
  x,
  eyes,
  head,
  width,
  height,
}: {
  /** The colour each of them was painted on. */
  mine: string;
  theirs: string;
  facing: boolean;
  /** The middle of it, and how big they are. */
  x: number;
  eyes: number;
  head: number;
  width: number;
  height: number;
}) {
  const still = useReducedMotion();
  const [one, two] = facing ? lightsFor(mine, theirs) : [lampOf(theirs), lampOf(theirs)];
  // It has run out before it gets to the top of the stage, or there would be an edge to it.
  const up = Math.min(eyes + head * 0.1, head * 2.4);
  const reach = `${Math.min(width * 0.62, head * 3.4)}px ${up}px`;
  const at = `${x}px ${eyes + head * 0.1}px`;
  const [high, low] = [x + eyes * LEAN, x - (height - eyes) * LEAN];
  const halves: [Light, string][] = facing
    ? [
        [one, `polygon(0 0, ${high}px 0, ${low}px 100%, 0 100%)`],
        [two, `polygon(${high}px 0, 100% 0, 100% 100%, ${low}px 100%)`],
      ]
    : [[two, 'none']];
  return (
    <Animated.View
      key={`${mine}-${theirs}-${facing}`}
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, still ? null : (appear as object)]}
    >
      {halves.map(([colours, clipPath]) => (
        <View
          key={clipPath}
          style={[
            StyleSheet.absoluteFill,
            { backgroundImage: lamp(at, reach, colours), clipPath } as object,
          ]}
        />
      ))}
    </Animated.View>
  );
}
