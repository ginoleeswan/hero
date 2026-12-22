// The light two people are fighting in. It comes from the middle, in the colour of whoever
// is on each side of it, and a line as white as the border of the VS runs out of both ends
// of its bolt to keep the two apart. The line gives way to whoever is ahead, and when
// somebody has won there is only theirs.
import { memo, useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { LIGHT_STOPS, type Light } from '../../lib/debate/light';
import type { MatchupSide } from '../../lib/home/matchupVote';
import { SURFACE } from '../../constants/colors';
import { VS_WHITE } from '../vs/vsLooks';
import { SETTLE } from './FacingPair';

/** More of it than there is screen, for when it has been pushed. */
const SPARE = 120;

export interface Spot {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

/** A lamp that is not round, which on the web only a transform can make it. */
export function Lamp({ id, colours, at }: { id: string; colours: Light; at: Spot }) {
  const squash = at.rx / at.ry;
  return (
    <RadialGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      cx={at.x / squash}
      cy={at.y}
      fx={at.x / squash}
      fy={at.y}
      r={at.ry}
      gradientTransform={`scale(${squash} 1)`}
    >
      {LIGHT_STOPS.map(([offset, which, strength]) => (
        <Stop key={offset} offset={offset} stopColor={colours[which]} stopOpacity={strength} />
      ))}
    </RadialGradient>
  );
}

export const StageLight = memo(function StageLight({
  width,
  height,
  spot,
  colours,
  bolt: { top, bottom },
  reach,
  thick,
  words,
  push,
  won,
  keen,
  struck,
  joined,
  still,
}: {
  width: number;
  height: number;
  spot: Spot;
  colours: [Light, Light];
  /** The two ends of the bolt the line runs out of. */
  bolt: { top: { x: number; y: number }; bottom: { x: number; y: number } };
  /** How far past it the line goes, up and then down. */
  reach: [number, number];
  /** As thick as the white of the VS where they meet. */
  thick: number;
  /** It is dark behind these, down to a little way under them. */
  words: { from: number; to: number };
  /** How far over the line has been pushed. */
  push: number;
  won: MatchupSide | null;
  keen: MatchupSide | null;
  /** The VS has landed, so there is something to have split them. */
  struck: boolean;
  /** The VS has gone, and the line goes straight through where it was. */
  joined: boolean;
  still: boolean;
}) {
  const id = useId().replace(/:/g, '');
  const slope = (bottom.x - top.x) / (bottom.y - top.y);
  /** How far across the line is, this far down. */
  const line = (y: number) => top.x + (y - top.y) * slope + SPARE;
  const at = { ...spot, x: spot.x + SPARE };
  const full = width + SPARE * 2;
  const [t, b] = [thick / 2, 0.4];
  const [high, low] = [top.y - reach[0], bottom.y + reach[1]];
  const middle = (top.y + bottom.y) / 2;
  const fade = (ms: number, props = ['opacity']) =>
    ({
      transitionProperty: props,
      transitionDuration: still ? 0 : ms,
      transitionTimingFunction: SETTLE,
    }) as object;
  const layer = [StyleSheet.absoluteFill, styles.wide];
  const half = {
    a: `M0 0 L${line(0)} 0 L${line(height)} ${height} L0 ${height} Z`,
    b: `M${full} 0 L${line(0)} 0 L${line(height)} ${height} L${full} ${height} Z`,
  };
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ translateX: push }] },
          fade(620, ['transform']),
        ]}
      >
        {(['a', 'b'] as const).map((side, i) => (
          <Animated.View
            key={side}
            style={[
              layer,
              { opacity: won ? 0 : keen === null || keen === side ? 1 : 0.55 },
              fade(won ? 520 : 260),
            ]}
          >
            <Svg width={full} height={height}>
              <Defs>
                <Lamp id={`${id}${side}`} colours={colours[i]} at={at} />
              </Defs>
              <Path d={half[side]} fill={`url(#${id}${side})`} />
            </Svg>
          </Animated.View>
        ))}
        <Animated.View style={[layer, { opacity: struck && !joined ? 1 : 0 }, fade(180)]}>
          <Svg width={full} height={height}>
            <Defs>
              <LinearGradient
                id={`${id}up`}
                x1="0"
                y1={high}
                x2="0"
                y2={top.y}
                gradientUnits="userSpaceOnUse"
              >
                <Stop offset="0" stopColor={VS_WHITE} stopOpacity={0} />
                <Stop offset="0.55" stopColor={VS_WHITE} stopOpacity={0.75} />
                <Stop offset="1" stopColor={VS_WHITE} stopOpacity={1} />
              </LinearGradient>
              <LinearGradient
                id={`${id}down`}
                x1="0"
                y1={bottom.y}
                x2="0"
                y2={low}
                gradientUnits="userSpaceOnUse"
              >
                <Stop offset="0" stopColor={VS_WHITE} stopOpacity={1} />
                <Stop offset="0.45" stopColor={VS_WHITE} stopOpacity={0.75} />
                <Stop offset="1" stopColor={VS_WHITE} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path
              d={`M${line(high) - b} ${high} L${line(high) + b} ${high} L${line(top.y) + t} ${top.y + 6} L${line(top.y) - t} ${top.y + 6} Z`}
              fill={`url(#${id}up)`}
            />
            <Path
              d={`M${line(low) - b} ${low} L${line(low) + b} ${low} L${line(bottom.y) + t} ${bottom.y - 6} L${line(bottom.y) - t} ${bottom.y - 6} Z`}
              fill={`url(#${id}down)`}
            />
          </Svg>
        </Animated.View>
        <Animated.View style={[layer, { opacity: joined && !won ? 1 : 0 }, fade(180)]}>
          <Svg width={full} height={height}>
            <Defs>
              <LinearGradient
                id={`${id}through`}
                x1="0"
                y1={high}
                x2="0"
                y2={low}
                gradientUnits="userSpaceOnUse"
              >
                <Stop offset="0" stopColor={VS_WHITE} stopOpacity={0} />
                <Stop offset="0.3" stopColor={VS_WHITE} stopOpacity={0.95} />
                <Stop offset="0.7" stopColor={VS_WHITE} stopOpacity={0.95} />
                <Stop offset="1" stopColor={VS_WHITE} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path
              d={`M${line(high)} ${high} L${line(middle) + t} ${middle} L${line(low)} ${low} L${line(middle) - t} ${middle} Z`}
              fill={`url(#${id}through)`}
            />
          </Svg>
        </Animated.View>
      </Animated.View>
      {(['a', 'b'] as const).map((side, i) => (
        <Animated.View key={side} style={[layer, { opacity: won === side ? 1 : 0 }, fade(520)]}>
          <Svg width={full} height={height}>
            <Defs>
              <Lamp id={`${id}all${side}`} colours={colours[i]} at={at} />
            </Defs>
            <Rect width={full} height={height} fill={`url(#${id}all${side})`} />
          </Svg>
        </Animated.View>
      ))}
      <View style={styles.words}>
        <Svg width={width} height={words.to}>
          <Defs>
            <LinearGradient
              id={`${id}words`}
              x1="0"
              y1={words.from}
              x2="0"
              y2={words.to}
              gradientUnits="userSpaceOnUse"
            >
              <Stop offset="0" stopColor={SURFACE.ink} stopOpacity={1} />
              <Stop offset="0.35" stopColor={SURFACE.ink} stopOpacity={0.82} />
              <Stop offset="0.7" stopColor={SURFACE.ink} stopOpacity={0.28} />
              <Stop offset="1" stopColor={SURFACE.ink} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect width={width} height={words.to} fill={`url(#${id}words)`} />
        </Svg>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  words: { position: 'absolute', top: 0, left: 0 },
  wide: { left: -SPARE, right: -SPARE },
});
