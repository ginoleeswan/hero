// Any two at all. There are two of them to begin with, so there is something to say yes to,
// and either one can be swapped for whoever you like, or both of them for another two.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, INK_TEXT, SURFACE } from '../../constants/colors';
import { useGameSound } from '../../hooks/useGameSound';
import type { Fighter } from '../../lib/clash/clash';
import { dealFight } from '../../lib/debate/debate';
import { litPair } from '../../lib/debate/litPair';
import { VS_SHAPE } from '../../lib/debate/painting';
import { vsOrderFor } from '../../lib/debate/vs';
import { BALANCED } from '../game/packet/Rise';
import { playSound } from '../game/packet/sound';
import { Text } from '../ui/Text';
import { VsClash } from '../vs/VsClash';
import { useVsKind } from '../vs/useVsKind';
import { faceUri } from '../film/faceUri';
import { LitPair } from '../versus/LitPair';
import { JOLT, SLAM_MS } from './FacingPair';

const SIDES = ['a', 'b'] as const;
/** From in front of it. */
const FROM = { x: 0, y: 0, scale: 1.7 };

const AWAY_MS = 260;
const HEIGHT = { wide: 400, tall: 316 };
const PAIR_WIDE = 660;
/** In heads, as they are on the big stage: from the middle to a nose, and across the VS. */
const STAND = {
  wide: { between: 0.67, vs: 1.5, share: 0.185 },
  tall: { between: 0.49, vs: 1.18, share: 0.27 },
};
/** What the two names take up at the bottom. */
const NAMES = 40;

export function DealtFight({
  wide,
  bare = false,
  onFight,
  onKeep,
  onChoose,
  onTeams,
}: {
  wide: boolean;
  /** It is on the dark already, so it needs no card of its own. */
  bare?: boolean;
  onFight: (a: Fighter, b: Fighter) => void;
  /** This one stays, and you choose who the other one is. */
  onKeep: (who: Fighter) => void;
  /** Pick the two of them yourself. */
  onChoose: () => void;
  /** Left out where there is another way to it. */
  onTeams?: () => void;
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
  const [keen, setKeen] = useState<'a' | 'b' | null>(null);
  const k = STAND[wide ? 'wide' : 'tall'];
  const pair = useMemo(
    () =>
      hand && width > 0
        ? litPair(hand.pair[0].id, hand.pair[1].id, {
            width,
            height: height - NAMES,
            between: k.between,
            share: k.share,
          })
        : null,
    [hand, width, height, k],
  );
  const vs = useMemo(() => {
    const w = (pair?.heads[1] ?? 90) * k.vs;
    const h = w / VS_SHAPE;
    return { x: (width - w) / 2, y: (pair?.eyes ?? height * 0.5) - h * 0.44, w, h };
  }, [pair, width, height, k]);
  const order = useMemo(() => (hand ? vsOrderFor([hand.pair[0]], [hand.pair[1]]) : []), [hand]);
  const kind = useVsKind(order, String(hand?.n));
  const onStrike = useCallback(() => setStruck(true), []);
  const prepare = useCallback(
    (after: [Fighter, Fighter]) => {
      next.current = dealFight(after);
      const across = height * 0.7;
      void Image.prefetch(next.current.map((f) => faceUri(f.id, across)));
    },
    [height],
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
    <View
      style={[
        styles.table,
        wide && styles.tableWide,
        bare && styles.bare,
        bare && wide && styles.middleOf,
      ]}
    >
      <Animated.View
        style={[
          styles.pair,
          wide && styles.pairWide,
          wide && bare && styles.open,
          { height },
          struck && !reduced && JOLT,
        ]}
        onLayout={(e) => setRoom(e.nativeEvent.layout.width)}
      >
        {hand && pair ? (
          <LitPair
            key={hand.n}
            a={hand.pair[0].id}
            b={hand.pair[1].id}
            pair={pair}
            width={width}
            height={height}
            keen={keen}
            apart={leaving}
            enter={hand.n > 0 && !reduced}
          >
            <View style={[styles.vs, { left: vs.x, top: vs.y }]}>
              <VsClash
                order={order}
                kind={kind}
                width={vs.w}
                from={FROM}
                keen={keen}
                apart={leaving}
                delay={hand.n > 0 ? SLAM_MS - 60 : 0}
                // Not the first one: nobody asked for that.
                loud={hand.n > 0}
                onStrike={onStrike}
              />
            </View>
          </LitPair>
        ) : null}
        {hand && pair
          ? SIDES.map((side, i) => (
              <Pressable
                key={side}
                role="link"
                accessibilityLabel={`Swap ${hand.pair[i].name} for somebody else`}
                onPress={() => onKeep(hand.pair[1 - i])}
                onHoverIn={() => setKeen(side)}
                onHoverOut={() => setKeen(null)}
                style={[styles.side, i === 0 ? styles.left : styles.right]}
              >
                <View style={[styles.swap, keen === side && styles.swapOver]}>
                  <Text style={styles.swapName} numberOfLines={1}>
                    {hand.pair[i].name}
                  </Text>
                  <Ionicons name="swap-horizontal" size={16} color={COLORS.orange} />
                </View>
              </Pressable>
            ))
          : null}
      </Animated.View>
      <View style={[styles.words, wide && styles.wordsWide, bare && wide && styles.wordsBare]}>
        <View style={wide ? null : styles.middle}>
          <Text role="heading" aria-level={2} style={[styles.title, wide && styles.titleWide]}>
            Any two you like
          </Text>
          <Text style={[styles.blurb, !wide && styles.blurbMiddle]}>
            Swap either one for anybody you can think of.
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
            <Text style={styles.linkText}>Choose both yourself</Text>
          </Pressable>
          {onTeams ? (
            <Pressable onPress={onTeams} role="link" style={styles.link}>
              <Text style={styles.linkText}>Build two teams</Text>
            </Pressable>
          ) : null}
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
  /** They have no edges to line up with anything, so all of it goes in the middle. */
  middleOf: { justifyContent: 'center', gap: 64 },
  bare: { overflow: 'visible', backgroundColor: 'transparent', paddingBottom: 0 },
  tableWide: { flexDirection: 'row', alignItems: 'center', paddingBottom: 0, gap: 48 },
  pair: { width: '100%', overflow: 'hidden' },
  pairWide: { width: PAIR_WIDE },
  /** There is nothing at the sides to be cut off by, so they run out into the dark. */
  open: {
    maskImage: 'linear-gradient(to right, transparent, #000 13%, #000 87%, transparent)',
  } as object,
  vs: { position: 'absolute' },
  side: { position: 'absolute', top: 0, bottom: 0, width: '50%', cursor: 'pointer' } as object,
  left: { left: 0 },
  right: { right: 0 },
  swap: {
    position: 'absolute',
    bottom: 0,
    alignSelf: 'center',
    maxWidth: '92%',
    height: 40,
    paddingLeft: 18,
    paddingRight: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(56,69,75,0.92)',
    transition: 'background-color 200ms ease',
  } as object,
  swapOver: { backgroundColor: 'rgba(82,92,96,0.96)' },
  swapName: {
    flexShrink: 1,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 23,
    color: INK_TEXT.primary,
  },
  middle: { alignItems: 'center' },
  words: { alignItems: 'center', gap: 16, paddingHorizontal: 16 },
  wordsBare: { flex: 0, flexBasis: 'auto', paddingRight: 0 },
  wordsWide: { flex: 1, alignItems: 'flex-start', gap: 22, paddingLeft: 0, paddingRight: 48 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: INK_TEXT.primary,
    textAlign: 'center',
    ...BALANCED,
  },
  blurb: { fontFamily: 'Nunito_400Regular', fontSize: 15, lineHeight: 22, color: INK_TEXT.muted },
  blurbMiddle: { textAlign: 'center' },
  titleWide: { fontSize: 46, lineHeight: 56, textAlign: 'left' },
  /** As wide as a phone's, on anything wider. */
  actions: { flexDirection: 'row', gap: 10, width: '100%', maxWidth: 420 },
  actionsWide: { width: 'auto', alignSelf: 'flex-start' },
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
