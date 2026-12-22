// Two people meeting along a slanted edge. They lean in when you point at them.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { PAPER_TEXT, SURFACE } from '../../../constants/colors';
import { pressTransform } from '../pressStyles';
import { Text } from '../../ui/Text';

interface Side {
  name: string;
  art?: string | null;
}

interface Props {
  a: Side;
  b: Side;
  width: number;
  onOpen: () => void;
  /** Cut-out stickers side by side on ink, rather than paintings. */
  stickers?: boolean;
}

export function MatchupCard({ a, b, width, onOpen, stickers = false }: Props) {
  const [over, setOver] = useState(false);
  const height = Math.round(width * (stickers ? 0.62 : 0.72));
  // A little over size: some of the paintings have a thin white border.
  const size = (stickers ? 1 : 1.06) + (over ? 0.06 : 0);
  return (
    <Pressable
      onPress={onOpen}
      onHoverIn={() => setOver(true)}
      onHoverOut={() => setOver(false)}
      role="link"
      accessibilityLabel={`${a.name} vs ${b.name}`}
      style={({ pressed }) =>
        [s.card, { width }, pressTransform({ hovered: over, pressed })] as object
      }
    >
      <View style={[s.frame, { height }, over && (s.frameOver as object)] as object}>
        {[a, b].map((side, i) => (
          <View
            key={i}
            style={
              (stickers
                ? [s.half, i === 0 ? s.left : s.right]
                : [s.slant, (i === 0 ? s.slantLeft : s.slantRight) as object]) as object
            }
          >
            <Image
              source={side.art ? { uri: side.art } : null}
              style={
                [
                  s.art,
                  stickers && s.sticker,
                  {
                    transform: [
                      { translateX: over ? (i === 0 ? 4 : -4) : 0 },
                      { scaleX: i === 0 ? size : -size },
                      { scaleY: size },
                    ],
                  },
                ] as object
              }
              contentFit={stickers ? 'contain' : 'cover'}
              contentPosition={stickers ? 'bottom' : 'top'}
              accessible={false}
            />
          </View>
        ))}
      </View>
      <Text style={s.names} numberOfLines={2}>
        {a.name} <Text style={s.vs}>vs</Text> {b.name}
      </Text>
    </Pressable>
  );
}

/** Where the slanted edge meets the top and the bottom, and the gap along it. */
const TOP = 56;
const FOOT = 44;
const SEAM = 0.9;

const s = StyleSheet.create({
  card: {
    gap: 10,
    cursor: 'pointer',
    transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
  } as object,
  frame: {
    overflow: 'hidden',
    borderRadius: 16,
    backgroundColor: SURFACE.ink,
    transition: 'box-shadow 220ms ease',
  } as object,
  frameOver: { boxShadow: '0 14px 28px rgba(11,24,32,0.26)' } as object,
  slant: { position: 'absolute', top: 0, bottom: 0, width: '62%' },
  slantLeft: {
    left: 0,
    clipPath: `polygon(0 0, ${(TOP - SEAM) / 0.62}% 0, ${(FOOT - SEAM) / 0.62}% 100%, 0 100%)`,
  } as object,
  slantRight: {
    right: 0,
    clipPath: `polygon(${100 - (100 - TOP - SEAM) / 0.62}% 0, 100% 0, 100% 100%, ${
      100 - (100 - FOOT - SEAM) / 0.62
    }% 100%)`,
  } as object,
  half: { position: 'absolute', top: 14, bottom: -6, width: '46%' },
  left: { left: '5%' },
  right: { right: '5%' },
  art: {
    width: '100%',
    height: '100%',
    transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)',
  } as object,
  sticker: { filter: 'drop-shadow(0 5px 9px rgba(0,0,0,0.4))' } as object,
  names: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 20,
    color: PAPER_TEXT.primary,
    textAlign: 'center',
  },
  vs: { fontFamily: 'Nunito_400Regular', color: PAPER_TEXT.muted },
});
