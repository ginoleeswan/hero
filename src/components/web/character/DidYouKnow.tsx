// A few things that not everybody knows, on cards, one on top of another. The one on top goes
// to the bottom when it is pressed.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { lightOf } from '../../../lib/debate/light';
import { groundOf } from '../../../lib/profile/star';
import { lamp } from '../../landing/light';
import { Text } from '../../ui/Text';
import { Section, type Column } from './parts';
import { Sticker } from './PowerStage';
import type { CharacterPageModel } from './types';

const ease = 'cubic-bezier(0.2, 0.8, 0.3, 1)';
/** Up from the one below, and off to the side with the one that was there. */
const UP = {
  animationName: {
    from: { transform: [{ translateY: 12 }, { scale: 0.955 }] },
    to: { transform: [{ translateY: 0 }, { scale: 1 }] },
  },
  animationDuration: 380,
  animationTimingFunction: ease,
} as object;
const AWAY = {
  animationName: {
    from: { transform: [{ translateX: 0 }, { rotate: '0deg' }], opacity: 1 },
    to: { transform: [{ translateX: -190 }, { rotate: '-11deg' }], opacity: 0 },
  },
  animationDuration: 380,
  animationTimingFunction: 'ease-in',
  animationFillMode: 'forwards',
} as object;

/** Has another look, every time. */
const LOOK = {
  animationName: {
    from: { transform: [{ rotate: '-16deg' }, { scale: 0.86 }] },
    to: { transform: [{ rotate: '8deg' }, { scale: 1 }] },
  },
  animationDuration: 420,
  animationTimingFunction: ease,
} as object;

export const factsToKnow = ({ narrative }: Pick<CharacterPageModel, 'narrative'>): string[] =>
  narrative?.didYouKnow ?? [];

export function DidYouKnow({
  c,
  first,
  beside = false,
  also,
  id,
  narrative,
}: {
  c: Column;
  first?: boolean;
  beside?: boolean;
  /** One more, for when there is nowhere else on the page for it. */
  also?: string | null;
} & Pick<CharacterPageModel, 'id' | 'narrative'>) {
  const still = useReducedMotion();
  const [at, setAt] = useState(0);
  const facts = [...factsToKnow({ narrative }), ...(also ? [also] : [])];
  if (facts.length === 0) return null;
  const n = facts.length;
  const i = at % n;
  const light = lightOf(groundOf(id));
  const ground = { backgroundImage: lamp('8% 0%', '120% 150%', light) } as object;
  const face = (words: string, k: number) => (
    <>
      <Text style={[styles.fact, c.wide && !beside && styles.factWide]}>{words}</Text>
      {n > 1 ? (
        <View style={styles.foot}>
          <Text style={styles.another}>Tell me another</Text>
          <Ionicons aria-hidden name="arrow-forward" size={16} color={COLORS.beige} />
          <Text style={styles.count}>{`${k + 1} of ${n}`}</Text>
        </View>
      ) : (
        <View style={styles.foot} />
      )}
    </>
  );
  return (
    <Section title="Did you know?" c={c} first={first}>
      <View style={[styles.deck, { marginHorizontal: c.edge }]}>
        {n > 2 ? <View style={[styles.card, styles.under, styles.last, ground]} /> : null}
        {n > 1 ? <View style={[styles.card, styles.under, styles.next, ground]} /> : null}
        <Animated.View key={at} style={still || at === 0 ? null : UP}>
          <Pressable
            role="button"
            disabled={n < 2}
            accessibilityLabel={n > 1 ? `${facts[i]} Tell me another` : facts[i]}
            onPress={() => setAt(at + 1)}
            style={[styles.card, ground, n > 1 && styles.can]}
          >
            {face(facts[i], i)}
          </Pressable>
        </Animated.View>
        {at > 0 && !still ? (
          <Animated.View
            key={`${at}-away`}
            aria-hidden
            pointerEvents="none"
            style={[styles.away, AWAY]}
          >
            <View style={[styles.card, styles.whole, ground]}>
              {face(facts[(at - 1) % n], (at - 1) % n)}
            </View>
          </Animated.View>
        ) : null}
        <Animated.View
          key={`${at}-lens`}
          aria-hidden
          pointerEvents="none"
          style={[styles.lens, c.wide && styles.lensWide, still || at === 0 ? null : LOOK]}
        >
          <Sticker name="lens" />
        </Animated.View>
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  deck: { paddingBottom: 20 },
  card: {
    minHeight: 188,
    justifyContent: 'space-between',
    gap: 20,
    padding: 24,
    borderRadius: 20,
    borderCurve: 'continuous',
    backgroundColor: '#12262f',
  },
  can: { cursor: 'pointer' } as object,
  under: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 20 },
  next: { transform: [{ translateY: 10 }, { scale: 0.955 }], opacity: 0.55 },
  last: { transform: [{ translateY: 20 }, { scale: 0.91 }], opacity: 0.28 },
  away: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 20 },
  whole: { flex: 1 },
  fact: { fontFamily: 'FlameSans-Regular', fontSize: 18, lineHeight: 28, color: COLORS.beige },
  factWide: { maxWidth: 880, fontSize: 23, lineHeight: 35 },
  // Not under the magnifying glass.
  foot: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 22, paddingRight: 72 },
  lens: {
    position: 'absolute',
    right: -4,
    bottom: 2,
    width: 84,
    height: 84,
    transform: [{ rotate: '8deg' }],
  },
  lensWide: { right: -14, width: 104, height: 104 },
  another: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, lineHeight: 22, color: COLORS.beige },
  count: {
    marginLeft: 8,
    fontFamily: 'Nunito_700Bold',
    fontSize: 14.5,
    lineHeight: 22,
    color: INK_TEXT.muted,
  },
});
