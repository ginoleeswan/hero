// A ready-made team: everybody in it shoulder to shoulder on one card, each on
// their own colour, so all of their faces are there to see.
import { memo, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../constants/colors';
import type { Squad } from '../../lib/clash/clash';
import { fitLine } from '../../lib/game/fit';
import type { PickedHero } from '../../lib/matchmaker/types';
import { Text } from '../ui/Text';
import { Face, Ground, isRinged } from './DeckTile';

const SPRING = cubicBezier(0.3, 1.5, 0.5, 1);
/** The name under the faces. */
export const TEAM_NAME = 34;

export const DeckTeam = memo(function DeckTeam({
  squad,
  seats,
  w,
  h,
  gone,
  still,
  onTeam,
}: {
  squad: Squad;
  /** Fighters a side: only the ones who would come are shown. */
  seats: number;
  w: number;
  h: number;
  /** Ids of whoever is on the stage already, separated by spaces. */
  gone: string;
  still: boolean;
  onTeam: (id: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [ringed, setRinged] = useState(false);
  const away = gone.split(' ');
  const people = useMemo(
    () =>
      squad.fighters
        .slice(0, seats)
        .map((f): PickedHero => ({ id: f.id, name: f.name, portrait_url: f.art })),
    [squad, seats],
  );
  const each = w / people.length;
  return (
    <Pressable
      onPress={() => onTeam(squad.id)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onFocus={(e) => setRinged(isRinged(e.target))}
      onBlur={() => setRinged(false)}
      role="button"
      accessibilityLabel={`Pick ${squad.name}: ${people.map((p) => p.name).join(', ')}`}
      style={[styles.press, { width: w }]}
    >
      <Animated.View
        style={[
          styles.card,
          { height: h },
          ringed && styles.ring,
          pressed ? SUNK : hovered && !still ? RAISED : REST,
          {
            transitionProperty: 'transform',
            transitionDuration: still ? 0 : pressed ? 90 : 260,
            transitionTimingFunction: pressed ? 'ease-out' : SPRING,
          } as object,
        ]}
      >
        {people.map((p) => (
          <View key={p.id} style={[styles.one, { width: each, height: h }]}>
            <View style={away.includes(p.id) ? styles.away : styles.here}>
              <Ground id={p.id} />
              {away.includes(p.id) ? null : <Face hero={p} w={each} h={h} still={still} />}
            </View>
          </View>
        ))}
      </Animated.View>
      <Text
        numberOfLines={1}
        style={[styles.name, { fontSize: fitLine(squad.name, w, 15) >= 15 ? 15 : 13 }]}
      >
        {squad.name}
      </Text>
    </Pressable>
  );
});

const REST = { transform: [{ translateY: 0 }, { scale: 1 }] };
const RAISED = { transform: [{ translateY: -3 }, { scale: 1.02 }] };
const SUNK = { transform: [{ translateY: 1 }, { scale: 0.97 }] };

const styles = StyleSheet.create({
  press: Platform.select({
    web: { cursor: 'pointer', outlineStyle: 'none', userSelect: 'none' } as object,
    default: {},
  }),
  card: {
    flexDirection: 'row',
    borderRadius: 16,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  one: { overflow: 'hidden' },
  here: { flex: 1 },
  away: { flex: 1, opacity: 0.3 },
  ring: Platform.select({
    web: { boxShadow: `0 0 0 3px ${COLORS.deepNavy}, 0 0 0 6px ${COLORS.beige}` } as object,
    default: {},
  }),
  name: {
    height: TEAM_NAME,
    lineHeight: 28,
    fontFamily: 'Flame-Regular',
    color: INK_TEXT.primary,
  },
});
