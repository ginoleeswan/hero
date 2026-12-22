// Two teams, face to face: the captain of each with two of the others behind.
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { SURFACE } from '../../../constants/colors';
import type { Squad } from '../../../lib/clash/clash';
import { groupShot } from '../../../lib/clash/clashLayout';
import { figureUrl } from '../../../lib/game/figures';
import { RadialBloom } from '../../ui/RadialBloom';
import { pressTransform } from '../pressStyles';
import { MatchupNames } from './MatchupCard';

const SHOWN = 3;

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
  const height = Math.round(width * 0.58);
  const sides = useMemo(
    () =>
      [a, b].map((squad, i) => {
        const who = squad.fighters.slice(0, SHOWN).filter((f) => f.ar !== null);
        // A shoulder at each end goes off the side, which makes every face bigger.
        const w = width * 0.56;
        const shot = { x: i === 0 ? width * 0.5 - w : width * 0.5, y: 8, w, h: height - 8 };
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
      <View style={[s.frame, { height }, over && (s.frameOver as object)] as object}>
        {sides.map(({ squad }, i) => (
          <View
            key={squad.id}
            style={[s.glow, i === 0 ? { left: -width * 0.25 } : { right: -width * 0.25 }]}
          >
            <RadialBloom color={squad.fighters[0].tint} size={width} opacity={0.7} />
          </View>
        ))}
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
                source={{ uri: figureUrl(f.id, at[k].w) }}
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
      <MatchupNames a={a.name} b={b.name} />
    </Pressable>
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
  glow: { position: 'absolute', top: '-20%' },
  team: { transition: 'transform 320ms cubic-bezier(0.16, 1, 0.3, 1)' } as object,
  figure: {
    position: 'absolute',
    filter: 'drop-shadow(0 0 5px rgba(11,24,32,0.8))',
  } as object,
  turned: { transform: [{ scaleX: -1 }] },
});
