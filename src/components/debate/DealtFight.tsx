// A fight for somebody who has not got one in mind: two paintings run into each
// other, and as many other pairs as they care to shuffle through.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, INK_TEXT, SURFACE } from '../../constants/colors';
import { useGameSound } from '../../hooks/useGameSound';
import type { Fighter } from '../../lib/clash/clash';
import { dealFight } from '../../lib/debate/debate';
import { leanOf, paintingOf, paintingSpan, paintingWidth, vsBox } from '../../lib/debate/painting';
import { vsOrderFor } from '../../lib/debate/vs';
import { BALANCED } from '../game/packet/Rise';
import { playSound } from '../game/packet/sound';
import { Text } from '../ui/Text';
import { VsClash } from '../vs/VsClash';
import { useVsKind } from '../vs/useVsKind';
import { FacingPair, JOLT, SLAM_MS } from './FacingPair';

const AWAY_MS = 260;
const HEIGHT = { wide: 380, tall: 276 };
const PAIR_WIDE = 520;

export function DealtFight({
  wide,
  onFight,
  onChoose,
  onTeams,
}: {
  wide: boolean;
  onFight: (a: Fighter, b: Fighter) => void;
  /** Pick the two of them yourself. */
  onChoose: () => void;
  onTeams: () => void;
}) {
  const reduced = useReducedMotion();
  const { sound } = useGameSound();
  // Dealt after mounting: a random pair in the pre-rendered page would not match.
  const [hand, setHand] = useState<{ pair: [Fighter, Fighter]; n: number } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [struck, setStruck] = useState(false);
  const next = useRef<[Fighter, Fighter] | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const height = wide ? HEIGHT.wide : HEIGHT.tall;
  const [room, setRoom] = useState(0);
  const width = wide ? PAIR_WIDE : room;
  const vs = useMemo(() => vsBox(width, wide ? 116 : 88, height - 6), [width, height, wide]);
  const from = useMemo(
    () => ({ x: width / 2 - vs.x - vs.w / 2, y: height * 0.46 - vs.y - vs.h / 2, scale: 1.7 }),
    [vs, width, height],
  );
  const order = useMemo(() => (hand ? vsOrderFor([hand.pair[0]], [hand.pair[1]]) : []), [hand]);
  const kind = useVsKind(order, String(hand?.n));
  const onStrike = useCallback(() => setStruck(true), []);
  const prepare = useCallback(
    (after: [Fighter, Fighter]) => {
      next.current = dealFight(after);
      const file = paintingWidth(paintingSpan(wide ? PAIR_WIDE : 390, height, 24));
      void Image.prefetch(next.current.flatMap((f) => paintingOf(f, file) ?? []));
    },
    [wide, height],
  );
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the first deal is random, so it cannot be part of the pre-rendered page
    setHand({ pair: dealFight(), n: 0 });
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    if (hand) prepare(hand.pair);
  }, [hand, prepare]);

  const shuffle = () => {
    if (leaving || !hand) return;
    const wait = reduced ? 0 : AWAY_MS;
    setLeaving(!reduced);
    if (sound) playSound('peel', 0.6);
    timers.current.push(
      setTimeout(() => {
        const pair = next.current ?? dealFight(hand.pair);
        setHand({ pair, n: hand.n + 1 });
        setLeaving(false);
        setStruck(false);
      }, wait),
      setTimeout(() => sound && playSound('slap', 0.8), wait + SLAM_MS),
    );
  };

  return (
    <View style={[styles.table, wide && styles.tableWide]}>
      <Animated.View
        style={[styles.pair, wide && styles.pairWide, { height }, struck && !reduced && JOLT]}
        onLayout={(e) => setRoom(e.nativeEvent.layout.width)}
      >
        {hand && width > 0 ? (
          <FacingPair
            key={hand.n}
            a={hand.pair[0]}
            b={hand.pair[1]}
            width={width}
            height={height}
            apart={leaving}
            enter={hand.n > 0}
            still={reduced}
            seat={vs}
            cut={struck || reduced ? kind : null}
          />
        ) : null}
        {hand && width > 0 ? (
          <View
            key={`vs${hand.n}`}
            pointerEvents="none"
            style={[styles.vs, { left: vs.x, top: vs.y }]}
          >
            <VsClash
              order={order}
              kind={kind}
              width={vs.w}
              lean={leanOf(width, height) / height}
              from={from}
              apart={leaving}
              delay={hand.n > 0 ? SLAM_MS - 60 : 0}
              // Not the first one: nobody asked for that.
              loud={hand.n > 0}
              onStrike={onStrike}
            />
          </View>
        ) : null}
      </Animated.View>
      <View style={[styles.words, wide && styles.wordsWide]}>
        <View style={wide ? null : styles.titleRoom}>
          <Text
            role="heading"
            aria-level={2}
            aria-live="polite"
            style={[styles.title, wide && styles.titleWide]}
          >
            {hand ? `${hand.pair[0].name} or ${hand.pair[1].name}?` : ' '}
          </Text>
        </View>
        <View style={[styles.actions, wide && styles.actionsWide]}>
          <Pressable
            onPress={() => hand && onFight(...hand.pair)}
            role="link"
            style={({ pressed }) => [styles.fight, pressed && styles.pressed]}
          >
            <Text style={styles.fightText}>Settle it</Text>
          </Pressable>
          <Pressable
            onPress={shuffle}
            role="button"
            accessibilityLabel="Deal another two"
            style={({ pressed }) => [styles.shuffle, pressed && styles.pressed]}
          >
            <Ionicons name="shuffle" size={20} color={COLORS.beige} />
            <Text style={styles.shuffleText}>Shuffle</Text>
          </Pressable>
        </View>
        <View style={[styles.links, wide && styles.linksWide]}>
          <Pressable onPress={onChoose} role="link" style={styles.link}>
            <Text style={styles.linkText}>Choose your own two</Text>
          </Pressable>
          <Pressable onPress={onTeams} role="link" style={styles.link}>
            <Text style={styles.linkText}>Build two teams</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: SURFACE.ink,
    paddingBottom: 12,
    gap: 18,
  },
  tableWide: { flexDirection: 'row', alignItems: 'center', paddingBottom: 0, gap: 48 },
  pair: { width: '100%', overflow: 'hidden' },
  pairWide: { width: PAIR_WIDE },
  vs: { position: 'absolute' },
  words: { alignItems: 'center', gap: 16, paddingHorizontal: 16 },
  wordsWide: { flex: 1, alignItems: 'flex-start', gap: 22, paddingLeft: 0, paddingRight: 48 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: INK_TEXT.primary,
    textAlign: 'center',
    ...BALANCED,
  },
  /** Two lines' worth, so a shuffle never moves the buttons. */
  titleRoom: { minHeight: 76, justifyContent: 'center' },
  titleWide: { fontSize: 46, lineHeight: 56, textAlign: 'left' },
  actions: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
  actionsWide: { alignSelf: 'flex-start' },
  fight: {
    flex: 1,
    minWidth: 150,
    height: 52,
    paddingHorizontal: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.orange,
  },
  fightText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: SURFACE.ink },
  shuffle: {
    flexDirection: 'row',
    gap: 8,
    height: 52,
    paddingHorizontal: 22,
    borderRadius: 999,
    alignItems: 'center',
    backgroundColor: 'rgba(245,235,220,0.12)',
  },
  shuffleText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: COLORS.beige },
  pressed: { transform: [{ scale: 0.97 }] },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  linksWide: { gap: 16, marginTop: -6, marginLeft: -6 },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  linkText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    color: INK_TEXT.muted,
    textDecorationLine: 'underline',
  },
});
