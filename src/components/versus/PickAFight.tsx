// Somewhere to get lost. Three kinds of fight, and then people: pick one of them and it is
// everybody they really fight, and at the end of that is anybody else you like against them.
// It is one row of choices and one row of fights, however many there are to go through.
import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useQuery } from '@tanstack/react-query';
import { ORANGE_INK, PAPER_TEXT } from '../../constants/colors';
import { useDiscoveryRows } from '../../hooks/useDiscoveryRows';
import { fightsFor, fightsOf, KINDS, PEOPLE } from '../../lib/arena/board';
import type { FighterArt } from '../../lib/compareHandoff';
import type { HeroLite } from '../../lib/discovery';
import { circleQuery } from '../../lib/query/circle';
import { FACE_TAB, FaceTab } from '../ui/FaceTab';
import { Text } from '../ui/Text';
import { FIGHT_SHAPE, FightCard } from './FightCard';
import { SILL } from './FightPicture';
import { SectionTitle } from './SectionTitle';

const WEB = Platform.OS === 'web';
/** On a phone it is a row to slide along, and there is no end to one of those. */
const RAIL = { card: 264, most: 8, gap: 14 };
const GRID = { least: 250, rows: 2, gap: 24 };
/** What the question takes up under a card. */
const WORDS = 50;

const arrive = (i: number) =>
  ({
    animationName: {
      from: { opacity: 0, transform: [{ translateY: 14 }] },
      to: { opacity: 1, transform: [{ translateY: 0 }] },
    },
    animationDuration: 420,
    animationDelay: i * 45,
    animationTimingFunction: 'ease-out',
    animationFillMode: 'backwards',
  }) as object;

export function PickAFight({
  width,
  edge,
  onFight,
  onAgainst,
}: {
  /** The screen, and how far in from the side of it everything is. */
  width: number;
  edge: number;
  onFight: (a: FighterArt, b: FighterArt) => void;
  /** Anybody at all against them. */
  onAgainst: (who: HeroLite) => void;
}) {
  const still = useReducedMotion();
  const [picked, setPicked] = useState<string>(KINDS[0].key);
  const rows = useDiscoveryRows();
  const kind = KINDS.find((k) => k.key === picked);
  const who = PEOPLE.find((p) => p.id === picked);
  const circle = useQuery({ ...circleQuery(who?.id ?? '', 'enemy'), enabled: !!who });

  const grid = width >= 760;
  const across = grid
    ? Math.min(4, Math.floor((width - edge * 2 + GRID.gap) / (GRID.least + GRID.gap)))
    : 0;
  const card = grid
    ? Math.floor((width - edge * 2 - GRID.gap * (across - 1)) / across)
    : Math.min(RAIL.card, width - edge * 2 - 40);
  const most = grid ? across * GRID.rows : RAIL.most;

  const fights = useMemo(() => {
    if (kind) return rows.settled ? fightsOf(rows[kind.key], most) : null;
    return who && !circle.isPending ? fightsFor(who, circle.data ?? [], most - 1) : null;
  }, [kind, who, rows, most, circle.isPending, circle.data]);

  const tab = FACE_TAB[grid ? 'wide' : 'narrow'];
  const height = Math.round(card * FIGHT_SHAPE);
  const sill = Math.round(card * SILL);
  // Only the tops of a few heads are up there, so it is not all empty and not all needed.
  const up = Math.round(sill * 0.4);
  const cards = fights
    ? fights.map((m, i) => (
        <Animated.View key={`${m.a.id}-${m.b.id}`} style={still ? null : arrive(i)}>
          <FightCard
            a={m.a}
            b={m.b}
            width={card}
            small={picked === 'goliath'}
            onOpen={() => onFight(m.a, m.b)}
          />
        </Animated.View>
      ))
    : // As big as they are going to be, so that nothing moves when they come.
      Array.from({ length: most }, (_, i) => (
        <View key={i} style={{ width: card, height: height + WORDS }}>
          <View style={[styles.waiting, { marginTop: sill, height: height - sill }]} />
        </View>
      ));

  const anybody =
    who && fights ? (
      <Pressable
        key="anybody"
        role="link"
        accessibilityLabel={`Choose who fights ${who.name}`}
        onPress={() => onAgainst(who)}
        style={(s: { pressed: boolean; hovered?: boolean }) => [
          styles.anybody,
          WEB && styles.can,
          { width: card, marginTop: sill, height: height - sill },
          s.hovered && styles.anybodyOver,
          s.pressed && styles.pressed,
        ]}
      >
        <Text style={styles.anybodyText}>
          {fights.length === 0 ? `Nobody has taken on ${who.name} yet` : 'Somebody else?'}
        </Text>
        <Text style={styles.go}>Choose who fights {who.name}</Text>
      </Pressable>
    ) : null;

  return (
    <View role="region" aria-label="Pick a fight" style={styles.section}>
      <SectionTitle
        title={kind ? kind.title : `Who beats ${who?.name}?`}
        blurb={kind ? kind.blurb : 'The ones who keep trying.'}
        wide={grid}
        edge={edge}
        live
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        role="tablist"
        contentContainerStyle={[styles.tabs, { paddingHorizontal: edge }]}
      >
        {KINDS.map((k) => (
          <FaceTab
            key={k.key}
            pair={k.who}
            name={k.label}
            small={k.key === 'goliath'}
            w={tab}
            on={picked === k.key}
            label={k.title}
            onPick={() => setPicked(k.key)}
          />
        ))}
        {PEOPLE.map((p) => (
          <FaceTab
            key={p.id}
            hero={p}
            w={tab}
            on={picked === p.id}
            label={`Who beats ${p.name}?`}
            onPick={() => setPicked(p.id)}
          />
        ))}
      </ScrollView>
      {grid ? (
        <View key={picked} style={[styles.grid, { marginTop: -up, paddingHorizontal: edge }]}>
          {cards}
          {anybody}
        </View>
      ) : (
        <ScrollView
          key={picked}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginTop: -up }}
          contentContainerStyle={{ paddingHorizontal: edge, gap: RAIL.gap }}
        >
          {cards}
          {anybody}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 16 },
  tabs: { gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GRID.gap, rowGap: 32 },
  waiting: { borderRadius: 20, backgroundColor: 'rgba(41,60,67,0.07)' },
  anybody: {
    borderRadius: 20,
    borderCurve: 'continuous',
    padding: 20,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(41,60,67,0.09)',
  },
  can: { cursor: 'pointer', transition: 'background-color 200ms ease' } as object,
  anybodyOver: { backgroundColor: 'rgba(41,60,67,0.15)' },
  pressed: { transform: [{ scale: 0.97 }] },
  anybodyText: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 29,
    color: PAPER_TEXT.primary,
  },
  go: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, lineHeight: 21, color: ORANGE_INK },
});
