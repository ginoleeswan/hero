// Everybody you could put in the fight. A grid of faces that scrolls inside
// itself while the page around it stays still, with one row on top to search it
// or thin it out.
//
// It is dealt, not just drawn: the first few cards come in one after another, and
// when the turn passes across, or somebody's friends arrive, this hand is taken
// away and a new one dealt. In between, picking somebody moves nothing.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../constants/colors';
import { SQUADS, type Squad } from '../../lib/clash/clash';
import { deckRows, type DeckRow } from '../../lib/matchmaker/deck';
import { sideOf } from '../../lib/matchmaker/builder';
import { TILE_NAME } from '../../lib/matchmaker/layout';
import type {
  Build,
  DeckSection,
  FightBuilder,
  PickedHero,
  Rect,
} from '../../lib/matchmaker/types';
import { Text } from '../ui/Text';
import { DeckHead } from './DeckHead';
import { DeckTeam, TEAM_NAME } from './DeckTeam';
import { DeckTile, measure } from './DeckTile';

const isWeb = Platform.OS === 'web';

/** Whoever was picked is well on their way before the rest of the deck changes. */
const HOLD_MS = 360;
/** The old hand goes. */
const SWEEP_MS = 160;
/** The last card dealt has landed. */
const SETTLED_MS = 1100;
/** Cards that are dealt. The rest are already there, below the edge. */
const DEALT = 14;
/** Room for a card to be lifted at the very top. */
const TOP = 12;
const TITLE_H = 40;

export interface FighterDeckProps {
  deck: FightBuilder['deck'];
  build: Build;
  columns: number;
  /** All of a card: the picture, and the name under it. */
  tile: { w: number; h: number };
  gap: number;
  inset: number;
  padBottom: number;
  /** Ready-made teams are worth offering. */
  teams: boolean;
  still: boolean;
  /** `from` is the picture's place in the window as it was tapped. */
  onPick: (hero: PickedHero, from: Rect) => void;
  onDrop: (id: string) => void;
  onTeam: (squadId: string) => void;
  /** True once the deck has been scrolled away from its top, false back at it. */
  onScrollDown?: (down: boolean) => void;
}

interface Hand {
  sections: DeckSection[];
  /** Goes up each time the cards are dealt again. */
  deal: number;
}

/** On the web a view is the element it is drawn as. */
const nodeOf = (view: View | null) => view as unknown as HTMLElement | null;

const leadOf = (sections: DeckSection[]) => sections[0]?.key ?? '';
const isSearch = (key: string) => key.startsWith('search:');
const isFilter = (key: string) => key.startsWith('filter:');

/**
 * What is on the table, which is a beat behind what the deck says should be. A
 * search or a filter was asked for, so it changes at once. Friends and enemies
 * turn up because somebody was picked, and that is allowed to be seen first.
 */
function useHand(sections: DeckSection[], still: boolean) {
  const [hand, setHand] = useState<Hand>({ sections, deal: 0 });
  const [sweeping, setSweeping] = useState(false);
  const [lead, was] = [leadOf(sections), leadOf(hand.sections)];
  const same = lead === was;
  const asked = [lead, was].some((k) => !k || isSearch(k) || isFilter(k));
  if (sections !== hand.sections && (same || asked || still)) {
    const dealt = !same && !isSearch(lead) && lead !== '';
    setHand({ sections, deal: hand.deal + (dealt ? 1 : 0) });
    if (sweeping) setSweeping(false);
  }
  const latest = useRef(sections);
  useEffect(() => {
    latest.current = sections;
  }, [sections]);
  const waiting = !same && !asked && !still;
  useEffect(() => {
    if (!waiting) return;
    const sweep = setTimeout(() => setSweeping(true), HOLD_MS);
    const next = setTimeout(() => {
      setHand((h) => ({ sections: latest.current, deal: h.deal + 1 }));
      setSweeping(false);
    }, HOLD_MS + SWEEP_MS);
    return () => {
      clearTimeout(sweep);
      clearTimeout(next);
      setSweeping(false);
    };
  }, [waiting, lead]);
  return { ...hand, sweeping };
}

type Item = DeckRow | { kind: 'teams'; key: string; squads: Squad[] };

export function FighterDeck({
  deck,
  build,
  columns,
  tile,
  gap,
  inset,
  padBottom,
  teams,
  still,
  onPick,
  onDrop,
  onTeam,
  onScrollDown,
}: FighterDeckProps) {
  const { query, setQuery, setFilter, sections, loading, nobody, more } = deck;
  const filter = deck.filter === 'teams' && !teams ? 'all' : deck.filter;
  const [open, setOpen] = useState(false);
  const list = useRef<FlatList<Item>>(null);
  const table = useRef<View>(null);
  const { sections: shown, deal, sweeping } = useHand(sections, still);
  const face = tile.h - TILE_NAME;
  const width = inset * 2 + columns * tile.w + (columns - 1) * gap;

  // ── what is in it ─────────────────────────────────────────────────────────
  const showTeams = filter === 'teams' && !query;
  const across = width - inset * 2 >= 460 ? 2 : 1;
  const teamW = (width - inset * 2 - gap * (across - 1)) / across;
  const teamH = Math.min(teamW / Math.max(3, build.size), 92) * 1.18;
  const items = useMemo((): Item[] => {
    if (!showTeams) return deckRows(shown, columns);
    return Array.from({ length: Math.ceil(SQUADS.length / across) }, (_, i) => ({
      kind: 'teams' as const,
      key: `teams:${i}`,
      squads: SQUADS.slice(i * across, (i + 1) * across),
    }));
  }, [showTeams, shown, columns, across]);

  // Dealing is for cards that have just come in. One that has been scrolled past
  // and back is mounted again too, and that one was already there.
  const [settled, setSettled] = useState(0);
  useEffect(() => {
    if (deal === 0) return;
    const timer = setTimeout(() => setSettled(deal), SETTLED_MS);
    return () => clearTimeout(timer);
  }, [deal]);
  const dealing = settled !== deal;

  const heights = useMemo(
    () =>
      items.map((item) =>
        item.kind === 'title'
          ? TITLE_H
          : item.kind === 'row'
            ? tile.h + gap
            : teamH + TEAM_NAME + gap * 0.4,
      ),
    [items, tile.h, gap, teamH],
  );
  const offsets = useMemo(
    () => heights.reduce<number[]>((all, h, i) => [...all, all[i] + h], [TOP]),
    [heights],
  );

  // A new hand is read from the top.
  const lead = showTeams ? 'teams' : leadOf(shown);
  useEffect(() => {
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }, [lead]);

  // ── picking ───────────────────────────────────────────────────────────────
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const searching = query !== '';
  /** The card the keyboard was on is about to be dealt away from under it. */
  const held = useRef(false);
  const pick = useCallback(
    (hero: PickedHero, from: Rect) => {
      held.current = isWeb && !!nodeOf(table.current)?.contains(document.activeElement);
      onPick(hero, from);
      if (!searching) return;
      // Found, so the search has done its job. They are seen to go first.
      if (!isWeb) Keyboard.dismiss();
      timer.current = setTimeout(
        () => {
          setQuery('');
          setOpen(false);
          // Somebody who went looking for one person is done with whole teams.
          if (filter === 'teams') setFilter('all');
        },
        still ? 0 : HOLD_MS,
      );
    },
    [onPick, searching, setQuery, filter, setFilter, still],
  );

  useEffect(() => {
    if (!held.current || document.activeElement !== document.body) return;
    held.current = false;
    nodeOf(table.current)
      ?.querySelector<HTMLElement>('[role="button"]')
      ?.focus({ preventScroll: true });
  }, [deal]);

  /** Enter came before the answer did. */
  const eager = useRef<string | null>(null);
  const first = useCallback(() => {
    const heroes = sections[0]?.heroes ?? [];
    const i = heroes.findIndex((h) => sideOf(build, h.id) === null);
    if (i < 0) return;
    measure(table.current, ({ x, y }) =>
      pick(heroes[i], {
        x: x + inset + (i % columns) * (tile.w + gap),
        y: y + TOP + Math.floor(i / columns) * (tile.h + gap),
        w: tile.w,
        h: face,
      }),
    );
  }, [sections, build, pick, inset, columns, tile, gap, face]);
  const answer = leadOf(sections);
  const submit = () => {
    const wanted = `search:${query.trim()}`;
    if (wanted === 'search:') return;
    if (answer === wanted) first();
    else eager.current = wanted;
  };
  useEffect(() => {
    if (eager.current === null || eager.current !== answer) return;
    eager.current = null;
    first();
  }, [answer, first]);

  const everybody = () => {
    setQuery('');
    setFilter('all');
    setOpen(false);
  };

  const down = useRef(false);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const now = down.current ? y > 8 : y > 40;
    if (now === down.current) return;
    down.current = now;
    onScrollDown?.(now);
  };

  const gone = [...build.a, ...build.b].map((h) => h.id).join(' ');
  const row = ({ item }: { item: Item }) => {
    if (item.kind === 'title') {
      return (
        <View style={styles.title}>
          <Text role="heading" aria-level={2} numberOfLines={1} style={styles.titleText}>
            {item.label}
          </Text>
        </View>
      );
    }
    if (item.kind === 'teams') {
      return (
        <View style={[styles.row, { gap, height: teamH + TEAM_NAME + gap * 0.4 }]}>
          {item.squads.map((s) => (
            <DeckTeam
              key={s.id}
              squad={s}
              seats={build.size}
              w={teamW}
              h={teamH}
              gone={gone}
              still={still}
              onTeam={onTeam}
            />
          ))}
        </View>
      );
    }
    return (
      <View style={[styles.row, { gap, height: tile.h + gap }]}>
        {item.heroes.map((hero, i) => (
          <DeckTile
            key={hero.id}
            hero={hero}
            side={sideOf(build, hero.id)}
            w={tile.w}
            h={face}
            deal={dealing && item.at + i < DEALT ? item.at + i : null}
            still={still}
            onPick={pick}
            onDrop={onDrop}
          />
        ))}
      </View>
    );
  };

  const empty = !showTeams && items.length === 0;
  return (
    <View style={styles.deck}>
      <DeckHead
        query={query}
        onQuery={setQuery}
        filter={filter}
        onFilter={setFilter}
        teams={teams}
        open={open || searching}
        onOpen={setOpen}
        onSubmit={submit}
        width={width}
        inset={inset}
        still={still}
      />
      <Animated.View
        ref={table}
        style={[
          styles.table,
          { opacity: sweeping ? 0 : 1, transform: [{ translateY: sweeping ? 14 : 0 }] },
          {
            transitionProperty: ['opacity', 'transform'],
            transitionDuration: sweeping ? SWEEP_MS : 0,
            transitionTimingFunction: 'ease-in',
          } as object,
        ]}
      >
        {empty ? (
          loading ? (
            <Waiting columns={columns} tile={tile} face={face} gap={gap} inset={inset} />
          ) : (
            <Nobody query={nobody ? query.trim() : null} onClear={nobody ? everybody : more} /> // prettier-ignore
          )
        ) : (
          <FlatList
            ref={list}
            data={items}
            renderItem={row}
            extraData={build}
            keyExtractor={(item) =>
              item.kind === 'row' && item.at < DEALT ? `${deal}:${item.key}` : item.key
            }
            getItemLayout={(_, index) => ({
              length: heights[index],
              offset: offsets[index],
              index,
            })}
            contentContainerStyle={{
              paddingTop: TOP,
              paddingHorizontal: inset,
              paddingBottom: padBottom,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            onScroll={onScroll}
            scrollEventThrottle={32}
            onEndReached={showTeams ? undefined : more}
            onEndReachedThreshold={1.5}
            initialNumToRender={7}
            maxToRenderPerBatch={6}
            windowSize={5}
            style={styles.list}
          />
        )}
      </Animated.View>
    </View>
  );
}

/** Cards face down, in the places the faces are about to be. */
function Waiting({
  columns,
  tile,
  face,
  gap,
  inset,
}: {
  columns: number;
  tile: { w: number; h: number };
  face: number;
  gap: number;
  inset: number;
}) {
  return (
    <Animated.View
      entering={FadeIn.duration(300).delay(120)}
      accessibilityLabel="Loading"
      style={[styles.waiting, { gap, paddingHorizontal: inset }]}
    >
      {Array.from({ length: columns * 5 }, (_, i) => (
        <View key={i} style={{ width: tile.w, height: tile.h }}>
          <View style={[styles.blank, { height: face }]} />
          <View style={[styles.blankName, { width: tile.w * (i % 3 ? 0.62 : 0.8) }]} />
        </View>
      ))}
    </Animated.View>
  );
}

function Nobody({ query, onClear }: { query: string | null; onClear: () => void }) {
  return (
    <View style={styles.nobody}>
      <Text style={styles.nobodyText}>
        {query === null ? 'The roster did not load.' : `Nobody here is called “${query}”.`}
      </Text>
      <Pressable onPress={onClear} role="button" style={styles.clear}>
        <Text style={styles.clearText}>{query === null ? 'Try again' : 'Show everybody'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  deck: { flex: 1 },
  table: {
    flex: 1,
    // Cards go under the row above softly, and not at a hard edge.
    ...Platform.select({
      web: {
        maskImage: `linear-gradient(to bottom, transparent 0, #000 ${TOP}px)`,
        WebkitMaskImage: `linear-gradient(to bottom, transparent 0, #000 ${TOP}px)`,
      } as object,
      default: {},
    }),
  },
  list: Platform.select({ web: { overscrollBehavior: 'contain' } as object, default: {} }),
  row: { flexDirection: 'row' },
  title: { height: TITLE_H, justifyContent: 'flex-start' },
  titleText: {
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 26,
    color: INK_TEXT.primary,
  },
  waiting: { flexDirection: 'row', flexWrap: 'wrap', paddingTop: TOP, overflow: 'hidden' },
  blank: { borderRadius: 16, backgroundColor: 'rgba(245,235,220,0.06)' },
  blankName: {
    height: 8,
    marginTop: 9,
    borderRadius: 4,
    alignSelf: 'center',
    backgroundColor: 'rgba(245,235,220,0.06)',
  },
  nobody: { paddingTop: 44, paddingHorizontal: 28, alignItems: 'center', gap: 14 },
  nobodyText: {
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 25,
    color: INK_TEXT.primary,
    textAlign: 'center',
  },
  clear: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 999,
    justifyContent: 'center',
    backgroundColor: 'rgba(245,235,220,0.13)',
    ...Platform.select({ web: { cursor: 'pointer' } as object, default: {} }),
  },
  clearText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13.5, color: COLORS.beige },
});
