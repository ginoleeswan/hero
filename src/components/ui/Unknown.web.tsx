// Whoever there is no picture of. Plain shapes, so nothing has to be downloaded to say so.
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { UNKNOWN, UNKNOWN_INK as INK, UNKNOWN_VIEW } from '../../constants/unknown';
import type { UnknownProps } from './unknownProps';

/** Only their head, on nothing, for among the icons. */
export function UnknownHead({ size }: { size?: number }) {
  return (
    <svg viewBox={UNKNOWN_VIEW.head} width={size ?? '100%'} height={size ?? '100%'} aria-hidden>
      <Head />
    </svg>
  );
}

/** Stood in front of a light, for wherever a painting would be. */
export function Unknown({ style, far, onLoad }: UnknownProps) {
  // There is nothing to wait for.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- once, whoever is asking
  useEffect(() => onLoad?.(), []);
  return (
    <View style={[style as StyleProp<ViewStyle>, styles.behind]}>
      <svg
        viewBox={UNKNOWN_VIEW[far ? 'far' : 'bust']}
        preserveAspectRatio="xMidYMax meet"
        width="100%"
        height="100%"
        aria-hidden
        style={{ display: 'block' }}
      >
        <path d={UNKNOWN.body} fill={INK.skin} />
        <path d={UNKNOWN.bodyShade} fill={INK.shade} fillOpacity={INK.dark} />
        <path d={UNKNOWN.neck} fill={INK.shade} fillOpacity={0.4} />
        <Head />
      </svg>
    </View>
  );
}

const Head = () => (
  <>
    <path d={UNKNOWN.head} fill={INK.skin} />
    <path d={UNKNOWN.shade} fill={INK.shade} fillOpacity={INK.dark} />
    <path d={UNKNOWN.mask} transform={UNKNOWN.maskAt} fill={INK.mask} />
  </>
);

const [near, far, edge] = INK.behind;
const styles = StyleSheet.create({
  behind: {
    overflow: 'hidden',
    backgroundColor: far,
    backgroundImage: `radial-gradient(75% 75% at 50% 45%, ${near}, ${far} 55%, ${edge})`,
  } as object,
});
