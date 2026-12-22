// A fight for somebody who has not got one in mind: two stickers dealt on to the
// table, and as many other pairs as they care to shuffle through.
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, INK_TEXT, SURFACE } from '../../constants/colors';
import { useGameSound } from '../../hooks/useGameSound';
import type { Fighter } from '../../lib/clash/clash';
import { dealFight } from '../../lib/debate/debate';
import { heroStickerUrl } from '../../lib/game/packets';
import { BALANCED } from '../game/packet/Rise';
import { slapStyle } from '../game/packet/slap';
import { playSound } from '../game/packet/sound';
import { RadialBloom } from '../ui/RadialBloom';
import { Text } from '../ui/Text';

const isWeb = Platform.OS === 'web';
const AWAY_MS = 260;
const art = (f: Fighter) => heroStickerUrl(f.id, 640);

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
  const next = useRef<[Fighter, Fighter] | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const prepare = useCallback((after: [Fighter, Fighter]) => {
    next.current = dealFight(after);
    void Image.prefetch(next.current.map(art));
  }, []);
  useEffect(() => {
    const pair = dealFight();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the first deal is random, so it cannot be part of the pre-rendered page
    setHand({ pair, n: 0 });
    prepare(pair);
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, [prepare]);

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
        prepare(pair);
      }, wait),
      setTimeout(() => sound && playSound('slap', 0.6), wait + 190),
      setTimeout(() => sound && playSound('slap', 0.8), wait + 310),
    );
  };

  const size = wide ? 300 : 210;
  return (
    <View style={[styles.table, wide && styles.tableWide]}>
      <View style={[styles.pair, { height: size }]}>
        {hand?.pair.map((f, i) => (
          <View key={i} style={[styles.half, i === 0 ? styles.first : styles.second]}>
            <View pointerEvents="none" style={[styles.bloom, { left: '50%', marginLeft: -size }]}>
              <RadialBloom color={f.tint} size={size * 2} opacity={0.6} />
            </View>
            <Animated.View
              key={hand.n}
              style={[
                styles.fill,
                reduced || hand.n === 0 ? null : slapStyle(i * 120),
                {
                  opacity: leaving ? 0 : 1,
                  transform: [
                    { translateX: leaving ? (i === 0 ? -90 : 90) : 0 },
                    { rotate: `${(i === 0 ? -1 : 1) * (leaving ? 16 : 2)}deg` },
                  ],
                  transitionProperty: ['transform', 'opacity'],
                  transitionDuration: leaving ? AWAY_MS : 0,
                  transitionTimingFunction: cubicBezier(0.5, 0, 0.9, 0.5),
                } as object as StyleProp<ViewStyle>,
              ]}
            >
              <Image
                source={{ uri: art(f) }}
                style={[styles.fill, isWeb && styles.shadow, i === 1 && styles.turned]}
                contentFit="contain"
                contentPosition="bottom"
                accessible={false}
              />
            </Animated.View>
          </View>
        ))}
      </View>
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
    paddingTop: 24,
    paddingBottom: 12,
    paddingHorizontal: 16,
    gap: 18,
  },
  tableWide: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: 48,
    gap: 48,
  },
  pair: { flexDirection: 'row', justifyContent: 'center', gap: 8, flex: 1, flexBasis: 'auto' },
  half: { flex: 1, height: '100%', maxWidth: 260 },
  first: { alignItems: 'flex-end' },
  second: { alignItems: 'flex-start' },
  bloom: { position: 'absolute', top: '-50%' },
  fill: { width: '100%', height: '100%' },
  shadow: { filter: 'drop-shadow(0 10px 16px rgba(0,0,0,0.42))' } as object,
  turned: { transform: [{ scaleX: -1 }] },
  words: { alignItems: 'center', gap: 16 },
  wordsWide: { flex: 1, alignItems: 'flex-start', gap: 22 },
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
