// The VS as a flat logo, for anywhere too small for the painted one (VsClash).
// The gap between its two letters is the lightning, so they only have to come
// together for it to strike: that is the whole animation, once, when first seen.
import { memo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { COLORS } from '../../constants/colors';
import { VS_ASPECT, VS_S, VS_V, VS_VIEWBOX } from '../../constants/vsMark';
import { useInViewOnce } from '../../hooks/useInViewOnce';

const knock = (from: number) => ({
  '0%': { opacity: 0, transform: [{ translateX: from }] },
  '45%': { opacity: 1, transform: [{ translateX: from * -0.09 }] },
  '62%': { opacity: 1, transform: [{ translateX: from * 0.16 }] },
  '100%': { opacity: 1, transform: [{ translateX: 0 }] },
});

export const VsMark = memo(function VsMark({
  width,
  v = COLORS.orange,
  s = COLORS.blue,
  still = false,
}: {
  width: number;
  /** The left side's colour, and the right's. */
  v?: string;
  s?: string;
  /** For a picture that is about to be saved, which cannot wait for it. */
  still?: boolean;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<View>(null);
  const seen = useInViewOnce(ref, { threshold: 0.6 });
  const moving = !still && !reduced;
  const height = width / VS_ASPECT;
  return (
    <View
      ref={ref}
      style={{ width, height }}
      pointerEvents="none"
      role="img"
      accessibilityLabel="versus"
    >
      {(
        [
          [VS_V, v, -1],
          [VS_S, s, 1],
        ] as const
      ).map(([path, colour, side]) => (
        <Animated.View
          key={side}
          style={[
            StyleSheet.absoluteFill,
            moving && !seen && styles.unseen,
            moving && seen
              ? ({
                  animationName: knock(side * width * 0.9),
                  animationDuration: 460,
                  animationDelay: 120,
                  animationTimingFunction: cubicBezier(0.3, 0, 0.3, 1),
                  animationFillMode: 'both',
                } as object)
              : null,
          ]}
        >
          <Svg width={width} height={height} viewBox={VS_VIEWBOX}>
            <Path d={path} fill={colour} />
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({ unseen: { opacity: 0 } });
