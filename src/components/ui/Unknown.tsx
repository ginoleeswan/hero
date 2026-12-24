// Whoever there is no picture of. The web draws the same shapes without the library, in
// Unknown.web.tsx.
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { UNKNOWN, UNKNOWN_INK as INK, UNKNOWN_VIEW } from '../../constants/unknown';
import type { UnknownProps } from './unknownProps';

/** Only their head, on nothing, for among the icons. */
export function UnknownHead({ size }: { size?: number }) {
  return (
    <Svg viewBox={UNKNOWN_VIEW.head} width={size ?? '100%'} height={size ?? '100%'}>
      <Head />
    </Svg>
  );
}

/** Stood in front of a light, for wherever a painting would be. */
export function Unknown({ style, far, onLoad }: UnknownProps) {
  // There is nothing to wait for.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once, whoever is asking
  useEffect(() => onLoad?.(), []);
  return (
    <View style={[style as StyleProp<ViewStyle>, styles.behind]}>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="unknown" cx="50%" cy="45%" rx="75%" ry="75%">
            <Stop offset="0" stopColor={INK.behind[0]} />
            <Stop offset="0.55" stopColor={INK.behind[1]} />
            <Stop offset="1" stopColor={INK.behind[2]} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#unknown)" />
      </Svg>
      <Svg
        viewBox={UNKNOWN_VIEW[far ? 'far' : 'bust']}
        preserveAspectRatio="xMidYMax meet"
        width="100%"
        height="100%"
      >
        <Path d={UNKNOWN.body} fill={INK.skin} />
        <Path d={UNKNOWN.bodyShade} fill={INK.shade} fillOpacity={INK.dark} />
        <Path d={UNKNOWN.neck} fill={INK.shade} fillOpacity={0.4} />
        <Head />
      </Svg>
    </View>
  );
}

const Head = () => (
  <>
    <Path d={UNKNOWN.head} fill={INK.skin} />
    <Path d={UNKNOWN.shade} fill={INK.shade} fillOpacity={INK.dark} />
    <Path d={UNKNOWN.mask} transform={UNKNOWN.maskAt} fill={INK.mask} />
  </>
);

const styles = StyleSheet.create({
  behind: { overflow: 'hidden', backgroundColor: INK.behind[1] },
});
