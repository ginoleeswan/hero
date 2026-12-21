// Text arriving on the packet screen: up a little and into focus, once. Give it
// a new `key` to play it again.
import { useMemo, type ReactNode } from 'react';
import { Platform, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';

const FROM = {
  from: { opacity: 0, transform: [{ translateY: 14 }, { scale: 0.96 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};
const LETTER = {
  from: { opacity: 0, transform: [{ translateY: 60 }, { rotate: '8deg' }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { rotate: '0deg' }] },
};
/** Even up the lines of a centred phrase, so no word is left on its own. Web only. */
export const BALANCED: TextStyle = Platform.select({
  web: { textWrap: 'balance' } as object,
  default: {},
});

const EXPO = cubicBezier(0.16, 1, 0.3, 1);

export function Rise({
  children,
  delay = 0,
  letter = false,
  still = false,
  style,
}: {
  children: ReactNode;
  delay?: number;
  /** The bigger move, for the letters of the winner's name. */
  letter?: boolean;
  /** Show it in place with no movement. */
  still?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  // Reanimated's CSS easing objects are missing from its own style types.
  const motion = useMemo(
    () =>
      reduced || still
        ? null
        : {
            animationName: letter ? LETTER : FROM,
            animationDuration: letter ? 700 : 550,
            animationDelay: delay,
            animationTimingFunction: EXPO,
            animationFillMode: 'backwards' as const,
          },
    [reduced, still, letter, delay],
  );
  return <Animated.View style={[style, motion as StyleProp<ViewStyle>]}>{children}</Animated.View>;
}
