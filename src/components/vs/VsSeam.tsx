// The cut between two paintings, once a VS has gone off on top of it: it runs up
// out of the VS in the same stuff and with the same white border, so what split
// the letters has split the picture. It throws its light on both of them.
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import type { VsKind } from '../../lib/debate/vs';
import { VS_LOOK, VS_WHITE } from './vsLooks';

/** It goes up from the VS, and the light goes out from it. */
const RIP = {
  '0%': { transform: [{ scaleY: 0 }] },
  '100%': { transform: [{ scaleY: 1 }] },
};
const LIGHT = 0.42;
const FLARE = {
  '0%': { opacity: 0 },
  '18%': { opacity: 1 },
  '100%': { opacity: LIGHT },
};

const COOL = {
  animationName: { from: { opacity: 1 }, to: { opacity: 0 } },
  animationDuration: 620,
  animationDelay: 120,
  animationTimingFunction: 'ease-in',
  animationFillMode: 'both',
} as object;

export const VsSeam = memo(function VsSeam({
  kind,
  width,
  height,
  lean,
  tip,
  still = false,
}: {
  kind: VsKind;
  width: number;
  height: number;
  /** How far the cut leans from the top of the picture to the bottom. */
  lean: number;
  /** Where the bolt comes to a point, and how thick its white border is there. */
  tip: { y: number; white: number };
  still?: boolean;
}) {
  const { glow, core } = VS_LOOK[kind];
  const [line, heat] = useMemo(() => {
    /** From `top` to `foot`, this thick at each end. */
    const draw = (top: number, foot: number, thin: number, thick: number) => {
      const x = (y: number) => width / 2 + lean * (0.5 - y / height);
      const at = (y: number, off: number) => `${(x(y) + off).toFixed(1)} ${y.toFixed(1)}`;
      const ends = [
        at(top, -thin / 2),
        at(top, thin / 2),
        at(foot, thick / 2),
        at(foot, -thick / 2),
      ];
      return `M${ends.join('L')}Z`;
    };
    // As thick as the border where it leaves it, and a little finer by the top.
    return [
      draw(0, height, tip.white * 0.6, tip.white),
      draw(tip.y * 0.25, height, 0, tip.white * 0.7),
    ];
  }, [width, height, lean, tip.y, tip.white]);
  const slant = `${(-Math.atan(lean / height) * 180) / Math.PI}deg`;
  const reach = Math.min(150, width * 0.2);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View
        style={[
          styles.light,
          { left: width / 2 - reach, width: reach * 2, transform: [{ skewX: slant }] },
          still
            ? null
            : ({
                animationName: FLARE,
                animationDuration: 900,
                animationTimingFunction: 'ease-out',
                animationFillMode: 'both',
              } as object),
        ]}
      >
        <LinearGradient
          colors={[`${glow}00`, `${glow}59`, `${glow}e6`, `${glow}59`, `${glow}00`]}
          locations={[0, 0.32, 0.5, 0.68, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.rip,
          still
            ? null
            : ({
                animationName: RIP,
                animationDuration: 170,
                animationTimingFunction: 'ease-out',
                animationFillMode: 'both',
              } as object),
        ]}
      >
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Path d={line} fill={VS_WHITE} />
        </Svg>
        {/* What the bolt is made of goes up it first, and cools. */}
        <Animated.View style={[StyleSheet.absoluteFill, styles.heat, still ? null : COOL]}>
          <Svg width={width} height={height}>
            <Path d={heat} fill={glow} stroke={core} strokeWidth={1} />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  light: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    opacity: LIGHT,
    mixBlendMode: 'screen',
    // It has no edge of its own to show on a head that goes on up past the picture.
    maskImage: 'linear-gradient(to bottom, transparent, #000 30%)',
  } as object,
  rip: { transformOrigin: 'bottom' },
  heat: { opacity: 0 },
});
