// Two teams of five running at each other, from as far apart as the screen is wide until they
// are nose to nose. Whoever is nearest you comes the furthest. On a phone there is not the room
// for ten in a row, so one team is over the other.
import { useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../constants/colors';
import { useInViewOnce } from '../../hooks/useInViewOnce';
import { groupShot } from '../../lib/clash/clashLayout';
import { lightOf } from '../../lib/debate/light';
import { fitLine, FLAME_LINE } from '../../lib/game/fit';
import { TEAMS } from '../../lib/landing/show';
import { Text } from '../ui/Text';
import { CallButton } from './CallButton';
import { cutout, sized } from './cutout';
import { AHEAD } from './LandingFight';
import { lamp } from './light';
import { Move, Passing } from './Scrub';

const ASK = 'Five against five.';
const RED = lightOf('#c9281c');
const BLUE = lightOf('#1d6f9e');

export function Rally({ width, onGo }: { width: number; onGo: (path: string) => void }) {
  const still = useReducedMotion();
  const field = useRef<View>(null);
  const soon = useInViewOnce(field, AHEAD);
  const wide = width >= 768;
  const across = Math.min(width, 1500);
  const tall = wide ? Math.min(430, across * 0.31) : Math.min(210, width * 0.5);
  const height = wide ? tall : tall * 2 + 58;
  const size = Math.floor(fitLine(ASK, width - 40, wide ? 82 : 48));
  const sides = useMemo(
    () =>
      TEAMS.map((squad, i) => {
        const who = squad.fighters.filter((f) => f.ar !== null);
        const right = i === 1;
        // A little into the middle, where their noses are, and off the edge at the back.
        const w = wide ? across * 0.52 : width * 0.98;
        const middle = width / 2;
        const shot = wide
          ? { x: right ? middle + 6 : middle - 6 - w, y: 0, w, h: tall }
          : { x: right ? width - w + 14 : -14, y: right ? tall + 58 : 0, w, h: tall };
        return { squad, who, right, shot, at: groupShot(shot, who.map((f) => f.ar ?? 1), right) }; // prettier-ignore
      }),
    [across, tall, wide, width],
  );
  if (sides.length < 2) return null;
  const [a, b] = TEAMS;
  return (
    <Passing still={still} style={[styles.scene, wide && styles.sceneWide]}>
      {[BLUE, RED].map((light, i) => (
        <View
          key={i}
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundImage: lamp(
                wide ? `${i ? 76 : 24}% 58%` : `${i ? 62 : 38}% ${i ? 66 : 41}%`,
                wide ? `${across * 0.36}px ${tall * 0.86}px` : `${width * 0.8}px ${tall * 0.95}px`,
                light,
              ),
              mixBlendMode: 'screen',
            } as object,
          ]}
        />
      ))}
      <View style={styles.head}>
        <Text
          role="heading"
          aria-level={2}
          style={[styles.title, { fontSize: size, lineHeight: Math.ceil(size * FLAME_LINE) }]}
        >
          {ASK}
        </Text>
        <Text style={[styles.line, wide && styles.lineWide]}>
          Pick your team, pick who they face, and watch it play out.
        </Text>
      </View>
      <Pressable
        role="link"
        accessibilityLabel={`${a.name} against ${b.name}`}
        onPress={() => onGo(`/versus/team/${a.id}-vs-${b.id}`)}
        ref={field}
        style={[styles.field, { height }]}
      >
        {sides.map(({ squad, who, right, shot, at }) => {
          const way = right ? 1 : -1;
          return (
            <View key={squad.id} style={StyleSheet.absoluteFill}>
              {who.map((f, k) => {
                const { x, y, w, h, z } = at[k];
                const far = width * (0.34 + z * 0.09);
                return (
                  <Move
                    key={f.id}
                    pointerEvents="none"
                    keys={[
                      [0.08, { x: way * far, s: 1.12 }],
                      [0.46, { x: 0, s: 1 }, 'linear'],
                      [1, { x: way * -z * 5 }],
                    ]}
                    style={[styles.at, { left: x, top: y, width: w, height: h, zIndex: z }]}
                  >
                    <View style={[StyleSheet.absoluteFill, styles.shaded]}>
                      <Image
                        source={{ uri: sized(f.id, w) }}
                        placeholder={{ uri: cutout(f.id) }}
                        placeholderContentFit="contain"
                        style={[StyleSheet.absoluteFill, styles.figure, right && styles.turned]}
                        contentFit="contain"
                        accessible={false}
                        // Before they are on the screen, or half of them come late.
                        loading={soon ? 'eager' : 'lazy'}
                      />
                    </View>
                  </Move>
                );
              })}
              <Move
                pointerEvents="none"
                keys={[
                  [0.3, { x: way * 60, o: 0 }],
                  [0.44, { x: 0, o: 1 }],
                ]}
                style={[
                  styles.at,
                  styles.team,
                  { left: shot.x, width: shot.w, top: shot.y + shot.h - (wide ? 30 : 20) },
                ]}
              >
                <Text style={[styles.name, wide && styles.nameWide]}>{squad.name}</Text>
              </Move>
            </View>
          );
        })}
      </Pressable>
      <View style={styles.go}>
        <CallButton label="Build your team" onPress={() => onGo('/versus/team/draft')} />
      </View>
    </Passing>
  );
}

const SHADE = '0 1px 16px rgba(11,24,32,0.95)';
const styles = StyleSheet.create({
  at: { position: 'absolute' },
  scene: { paddingTop: 72, paddingBottom: 56, overflowX: 'clip' } as object,
  sceneWide: { paddingTop: 110, paddingBottom: 90 },
  head: { alignItems: 'center', paddingHorizontal: 20 },
  title: { fontFamily: 'Flame-Regular', color: COLORS.beige, textAlign: 'center' },
  line: {
    marginTop: 6,
    maxWidth: 330,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: INK_TEXT.muted,
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
  lineWide: { fontSize: 18, lineHeight: 26, maxWidth: 720 },
  field: { width: '100%', marginTop: 34 },
  figure: { maskImage: 'linear-gradient(to bottom, #000 74%, transparent)' } as object,
  // Not on what has the mask: that would end the shadow where the picture does, in a line.
  shaded: { filter: 'drop-shadow(0 0 6px rgba(11,24,32,0.75))' } as object,
  turned: { transform: [{ scaleX: -1 }] },
  team: { alignItems: 'center', zIndex: 20 },
  name: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 29,
    color: COLORS.beige,
    textShadow: SHADE,
  } as object,
  nameWide: { fontSize: 38, lineHeight: 47 },
  go: { alignItems: 'center', marginTop: 40 },
});
