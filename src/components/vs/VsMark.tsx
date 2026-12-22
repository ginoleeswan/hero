// The VS mark, for a badge, a card or a row. The two letters come together on the
// line between them, once, when first seen. A fight with room to itself gets the
// whole moment (VsClash).
import { memo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { COLORS } from '../../constants/colors';
import { VS_ASPECT, VS_VIEWBOX, vsPaths } from '../../constants/vsMark';
import { useInViewOnce } from '../../hooks/useInViewOnce';

const { v: V, s: S, line: LINE } = vsPaths();

const knock = (from: number) => ({
  '0%': { opacity: 0, transform: [{ translateX: from }] },
  '45%': { opacity: 1, transform: [{ translateX: from * -0.09 }] },
  '62%': { opacity: 1, transform: [{ translateX: from * 0.16 }] },
  '100%': { opacity: 1, transform: [{ translateX: 0 }] },
});

export const VsMark = memo(function VsMark({
  width,
  colour = COLORS.beige,
  line = COLORS.orange,
  still = false,
}: {
  width: number;
  /** The letters', and the line's. */
  colour?: string;
  line?: string;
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
      <Svg width={width} height={height} viewBox={VS_VIEWBOX} style={StyleSheet.absoluteFill}>
        <Path d={LINE} fill={line} stroke={line} strokeWidth={width < 60 ? 14 : 0} />
      </Svg>
      {(
        [
          [V, -1],
          [S, 1],
        ] as const
      ).map(([path, side]) => (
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
