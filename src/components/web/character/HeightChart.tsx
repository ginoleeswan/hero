// Up against the wall, with how tall they are marked on it. The bar comes down as they come by,
// until it is on the top of their head. What else there is to say about how they look is under it.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { measured, swatchOf } from '../../../lib/character/measure';
import type { Fact } from '../../../lib/character/page';
import { lightOf } from '../../../lib/debate/light';
import { groundOf } from '../../../lib/profile/star';
import { faceUri } from '../../film/faceUri';
import { boxStyle } from '../../game/packet/GuessField';
import { runOut } from '../../landing/Bust';
import { ink, lamp } from '../../landing/light';
import { Move, Passing } from '../../landing/Scrub';
import { Text } from '../../ui/Text';

/** What it takes to say it in. */
const FOOT = 66;

export function HeightChart({
  id,
  inches,
  said,
  looks,
  w,
  h,
}: {
  id: string;
  inches: number;
  /** As it is written down everywhere else. */
  said: string;
  looks: Fact[];
  w: number;
  h: number;
}) {
  const still = useReducedMotion();
  const at = useMemo(() => measured(id, inches, { w, h }), [id, inches, w, h]);
  if (!at) return null;
  const { spot, eyes, top, marks } = at;
  const foot = looks.length > 0 ? FOOT : 0;
  return (
    <Passing still={still}>
      <View
        style={[
          styles.wall,
          { width: w, height: h, backgroundImage: lamp('56% 46%', `${w * 0.92}px ${h * 0.86}px`, lightOf(groundOf(id))) } as object, // prettier-ignore
        ]}
      >
        {marks.map(({ y, label }) => (
          <View key={y} style={[styles.mark, { top: y - 0.5 }, !label && styles.between]} />
        ))}
        {marks.map(({ y, label }) =>
          label && y > 16 && y < h - foot - 6 && Math.abs(y - top) > 13 ? (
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
        <View style={[styles.shade, foot > 0 && styles.deep]} />
        {foot > 0 ? (
          <View style={styles.looks}>
            {looks.map(({ label, value }) => {
              const hue = label === 'Weight' ? null : swatchOf(value);
              return (
                <View key={label}>
                  <Text style={styles.look}>{label}</Text>
                  <View style={styles.seen}>
                    {hue ? <View style={[styles.swatch, { backgroundColor: hue }]} /> : null}
                    <Text style={styles.value}>{value}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}
        <Move
          pointerEvents="none"
          style={[styles.bar, { top: top - 1.5 }]}
          keys={[
            [0.12, { y: -top - 30 }],
            [0.4, { y: 0 }],
          ]}
        >
          <View style={styles.line} />
          <View style={styles.tag}>
            <Text accessibilityLabel={`Height: ${said}`} style={styles.said}>
              {said}
            </Text>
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
  deep: {
    height: '46%',
    backgroundImage: `linear-gradient(to bottom, ${ink(0)}, ${ink(0.82)} 66%, ${ink(0.9)})`,
  } as object,
  looks: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  look: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 19, color: INK_TEXT.muted },
  seen: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  swatch: { width: 13, height: 13, borderRadius: 999, boxShadow: 'inset 0 0 0 1px rgba(245,235,220,0.5)' }, // prettier-ignore
  value: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, lineHeight: 21, color: COLORS.beige },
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
