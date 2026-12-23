// Two teams, face to face: the captain of each with two of the others behind, and all of them
// up out of a window on the beige.
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { ORANGE_INK, PAPER_TEXT, SURFACE } from '../../../constants/colors';
import type { Squad } from '../../../lib/clash/clash';
import { groupShot } from '../../../lib/clash/clashLayout';
import { faceUri } from '../../film/faceUri';
import { RadialBloom } from '../../ui/RadialBloom';
import { pressTransform } from '../pressStyles';
import { Text } from '../../ui/Text';

const SHOWN = 3;
/** How far down the window starts, for how wide the card is. */
const SILL = 0.12;

export function TeamCard({
  a,
  b,
  width,
  onOpen,
}: {
  a: Squad;
  b: Squad;
  width: number;
  onOpen: () => void;
}) {
  const [over, setOver] = useState(false);
  const height = Math.round(width * 0.6);
  const sill = Math.round(width * SILL);
  const sides = useMemo(
    () =>
      [a, b].map((squad, i) => {
        const who = squad.fighters.slice(0, SHOWN).filter((f) => f.ar !== null);
        // A shoulder at each end goes off the side, which makes every face bigger.
        const w = width * 0.56;
        const shot = { x: i === 0 ? width * 0.5 - w : width * 0.5, y: 2, w, h: height - 2 };
        const at = groupShot(
          shot,
          who.map((f) => f.ar ?? 1),
          i === 1,
        );
        return { squad, who, at };
      }),
    [a, b, width, height],
  );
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
      <View style={[s.all, { height }]}>
        <View style={[StyleSheet.absoluteFill, s.frame, { top: sill }]}>
          {sides.map(({ squad }, i) => (
            <View
              key={squad.id}
              style={[s.glow, i === 0 ? { left: -width * 0.25 } : { right: -width * 0.25 }]}
            >
              <RadialBloom color={squad.fighters[0].tint} size={width} opacity={0.8} />
            </View>
          ))}
        </View>
        {sides.map(({ squad, who, at }, i) => (
          <View
            key={squad.id}
            style={
              [
                StyleSheet.absoluteFill,
                s.team,
                { transform: [{ translateX: over ? (i === 0 ? 4 : -4) : 0 }] },
              ] as object
            }
          >
            {who.map((f, k) => (
              <Image
                key={f.id}
                source={{ uri: faceUri(f.id, at[k].w) }}
                style={
                  [
                    s.figure,
                    { left: at[k].x, top: at[k].y, width: at[k].w, height: at[k].h },
                    { zIndex: at[k].z },
                    i === 1 && s.turned,
                  ] as object
                }
                contentFit="contain"
                accessible={false}
              />
            ))}
          </View>
        ))}
      </View>
      <Text style={[s.names, over && s.namesOver]} numberOfLines={2}>
        {a.name} <Text style={[s.names, s.or]}>or</Text> {b.name}?
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    gap: 10,
    cursor: 'pointer',
    transition: 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
  } as object,
  all: { overflow: 'hidden', borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  frame: { overflow: 'hidden', borderRadius: 20, backgroundColor: SURFACE.ink },
  glow: { position: 'absolute', top: '-20%' },
  team: { transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)' } as object,
  figure: {
    position: 'absolute',
    filter: 'drop-shadow(0 0 3px rgba(11,24,32,0.5))',
  } as object,
  names: {
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 23,
    color: PAPER_TEXT.primary,
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
  namesOver: { color: ORANGE_INK },
  or: { color: PAPER_TEXT.muted },
  turned: { transform: [{ scaleX: -1 }] },
});
