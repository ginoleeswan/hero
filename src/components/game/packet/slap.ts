// A sticker going on: brought down flat, a touch hard, and pressed.
import type { StyleProp, ViewStyle } from 'react-native';
import { cubicBezier } from 'react-native-reanimated';

const SLAP = {
  '0%': { opacity: 0, transform: [{ scale: 1.9 }, { rotate: '16deg' }] },
  '50%': { opacity: 1, transform: [{ scale: 0.92 }, { rotate: '-2deg' }] },
  '75%': { opacity: 1, transform: [{ scale: 1.03 }, { rotate: '1deg' }] },
  '100%': { opacity: 1, transform: [{ scale: 1 }, { rotate: '0deg' }] },
};
export const SLAP_MS = 460;

// Reanimated's CSS keyframes and easing are missing from its own style types.
export const slapStyle = (delay: number): StyleProp<ViewStyle> =>
  ({
    animationName: SLAP,
    animationDuration: SLAP_MS,
    animationDelay: delay,
    animationTimingFunction: cubicBezier(0.3, 0, 0.4, 1),
    animationFillMode: 'backwards',
  }) as object as StyleProp<ViewStyle>;
