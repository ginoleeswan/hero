// One light behind somebody: brightest behind their head, and gone in every direction
// at the same rate, so that nowhere is there an edge to see. The colour is a halo, and
// the painting over it is cut to a halo of its own with the same middle, so its bright
// background becomes the bright part of the same light.
import { useId, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MaskedView from '@react-native-masked-view/masked-view';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

/** An oval, in points, from the corner of the box it is in. */
export interface Oval {
  x: number;
  y: number;
  /** From the middle to where there is none left, across and down. */
  across: number;
  down: number;
}

/**
 * How much of it there is, on the way out. It leaves slowly and arrives slowly: a
 * straight line to nothing has a corner at each end, and an eye sees the corner.
 */
const EASE = [
  [0, 1],
  [0.2, 0.96],
  [0.35, 0.84],
  [0.5, 0.64],
  [0.62, 0.44],
  [0.74, 0.25],
  [0.86, 0.09],
  [0.94, 0.02],
  [1, 0],
] as const;

/** The same, with all of it there for the first `solid` of the way. */
const ease = (solid: number) => EASE.map(([at, much]) => [solid + at * (1 - solid), much] as const);

const css = ({ x, y, across, down }: Oval, rgb: string, solid = 0) =>
  `radial-gradient(ellipse ${Math.round(across)}px ${Math.round(down)}px at ${Math.round(x)}px ${Math.round(y)}px, ${ease(
    solid,
  )
    .map(([at, much]) => `rgba(${rgb},${much}) ${(at * 100).toFixed(2)}%`)
    .join(', ')})`;

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');

/** The same in the app, where a style cannot be a gradient. */
function Drawn({ oval, color, solid = 0 }: { oval: Oval; color: string; solid?: number }) {
  // Two with one name in the same tree, and one of them silently wins.
  const id = `halo${useId().replace(/:/g, '')}`;
  return (
    <Svg width="100%" height="100%">
      <Defs>
        <RadialGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          cx={oval.x}
          cy={oval.y}
          rx={oval.across}
          ry={oval.down}
          fx={oval.x}
          fy={oval.y}
        >
          {ease(solid).map(([at, much]) => (
            <Stop key={at} offset={at} stopColor={color} stopOpacity={much} />
          ))}
        </RadialGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/** `depth` is how strong it is at its brightest: less of it, and more of the ink. */
export function Halo({ oval, color, depth = 1 }: { oval: Oval; color: string; depth?: number }) {
  if (Platform.OS === 'web') {
    const backgroundImage = css(oval, channels(color));
    return <View style={[styles.fill, { opacity: depth, backgroundImage } as object]} />;
  }
  return (
    <View style={[styles.fill, { opacity: depth }]}>
      <Drawn oval={oval} color={color} />
    </View>
  );
}

export function InHalo({
  oval,
  solid,
  children,
}: {
  oval: Oval;
  solid?: number;
  children: ReactNode;
}) {
  if (Platform.OS === 'web') {
    const maskImage = css(oval, '0,0,0', solid);
    return (
      <View style={[styles.fill, { maskImage, WebkitMaskImage: maskImage } as object]}>
        {children}
      </View>
    );
  }
  return (
    <MaskedView
      style={styles.fill}
      maskElement={
        <View style={styles.fill}>
          <Drawn oval={oval} color="#000000" solid={solid} />
        </View>
      }
    >
      {children}
    </MaskedView>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
});
