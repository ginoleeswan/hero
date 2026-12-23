// Up against the wall, with how tall they are marked on it. The bar comes down as they come by,
// until it is on the top of their head.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { measured } from '../../../lib/character/measure';
import { lightOf } from '../../../lib/debate/light';
import { groundOf } from '../../../lib/profile/star';
import { faceUri } from '../../film/faceUri';
import { boxStyle } from '../../game/packet/GuessField';
import { runOut } from '../../landing/Bust';
import { ink, lamp } from '../../landing/light';
import { Move, Passing } from '../../landing/Scrub';
import { Text } from '../../ui/Text';

export function HeightChart({
  id,
  inches,
  said,
  w,
  h,
}: {
  id: string;
  inches: number;
  /** As it is written down everywhere else. */
  said: string;
  w: number;
  h: number;
}) {
  const still = useReducedMotion();
  const at = useMemo(() => measured(id, inches, { w, h }), [id, inches, w, h]);
  if (!at) return null;
  const { spot, eyes, top, marks } = at;
  return (
    <Passing still={still}>
      <View
        role="img"
        aria-label={`Height: ${said}`}
        style={[
          styles.wall,
          { width: w, height: h, backgroundImage: lamp('56% 46%', `${w * 0.92}px ${h * 0.86}px`, lightOf(groundOf(id))) } as object, // prettier-ignore
        ]}
      >
        {marks.map(({ y, label }) => (
          <View key={y} style={[styles.mark, { top: y - 0.5 }, !label && styles.between]} />
        ))}
        {marks.map(({ y, label }) =>
          label && y > 16 && Math.abs(y - top) > 13 ? (
            <Text key={y} style={[styles.label, { top: y - 9 }]}>
              {label}
            </Text>
          ) : null,
        )}
        <Image
          source={{ uri: faceUri(id, spot.w) }}
          style={[
            styles.at,
            boxStyle(spot),
            spot.flip && styles.flip,
            runOut(Math.min(spot.h, h - spot.y + 12), spot.h, spot.painted, eyes - spot.y),
          ]}
          contentFit="fill"
          accessible={false}
        />
        <View style={styles.shade} />
        <Move
          pointerEvents="none"
          style={[styles.bar, { top: top - 1.5 }]}
          keys={[
            [0.14, { y: -top - 30 }, 'cubic-bezier(0.3, 0, 0.3, 1)'],
            [0.37, { y: 4 }],
            [0.4, { y: 0 }],
          ]}
        >
          <View style={styles.line} />
          <View style={styles.tag}>
            <Text style={styles.said}>{said}</Text>
          </View>
        </Move>
      </View>
    </Passing>
  );
}

const styles = StyleSheet.create({
  wall: {
    borderRadius: 20,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: '#12262f',
  },
  mark: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(245,235,220,0.24)',
  },
  between: { right: undefined, width: 12 },
  label: {
    position: 'absolute',
    left: 16,
    paddingHorizontal: 4,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
    lineHeight: 18,
    color: INK_TEXT.muted,
  },
  at: { position: 'absolute' },
  flip: { transform: [{ scaleX: -1 }] },
  shade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '34%',
    backgroundImage: `linear-gradient(to bottom, ${ink(0)}, ${ink(0.6)})`,
  } as object,
  bar: { position: 'absolute', left: 0, right: 0, height: 3 },
  line: { height: 3, backgroundColor: COLORS.orange },
  tag: {
    position: 'absolute',
    right: 14,
    bottom: 3,
    height: 30,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    backgroundColor: COLORS.orange,
  },
  said: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, lineHeight: 20, color: COLORS.deepNavy },
});
