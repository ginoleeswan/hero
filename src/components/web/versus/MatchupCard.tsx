// Two people meeting along a slanted edge. They lean in when you point at them.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { PAPER_TEXT, SURFACE } from '../../../constants/colors';
import type { Drawable } from '../../../lib/debate/debate';
import { FaceOff } from '../../debate/FaceOff';
import { pressTransform } from '../pressStyles';
import { Text } from '../../ui/Text';

interface Props {
  a: Drawable;
  b: Drawable;
  width: number;
  onOpen: () => void;
}

export function MatchupCard({ a, b, width, onOpen }: Props) {
  const [over, setOver] = useState(false);
  const height = Math.round(width * 0.72);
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
        <View style={[s.pair, over && s.pairOver] as object}>
          <FaceOff a={a} b={b} height={height} />
        </View>
      </View>
      <MatchupNames a={a.name} b={b.name} />
    </Pressable>
  );
}

export function MatchupNames({ a, b }: { a: string; b: string }) {
  return (
    <Text style={s.names} numberOfLines={2}>
      {a} <Text style={s.vs}>vs</Text> {b}
    </Text>
  );
}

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
  pair: { transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)' } as object,
  pairOver: { transform: [{ scale: 1.05 }] } as object,
  names: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 20,
    color: PAPER_TEXT.primary,
    textAlign: 'center',
  },
  vs: { fontFamily: 'Nunito_400Regular', color: PAPER_TEXT.muted },
});
