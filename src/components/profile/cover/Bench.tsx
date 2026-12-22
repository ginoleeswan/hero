// Everybody who could be on the cover, along the bottom of it. Tap one and they step
// up. The last card opens a search for anybody else.
import { memo, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { INK_TEXT } from '../../../constants/colors';
import type { Star } from '../../../lib/profile/star';
import { Face, Ground, isRinged } from '../../matchmaker/DeckTile';

const isWeb = Platform.OS === 'web';
const EXPO = cubicBezier(0.16, 1, 0.3, 1);
const SPRING = cubicBezier(0.3, 1.5, 0.5, 1);
const GAP = 8;
/** Around each card, for its ring. */
const RING = 4;

const DEAL = {
  from: { opacity: 0, transform: [{ translateY: 24 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
};

const Seat = memo(function Seat({
  star,
  size,
  up,
  lit,
  place,
  still,
  onPick,
}: {
  star: Star;
  size: number;
  /** On the cover now. */
  up: boolean;
  /** Being hinted at, while there is nobody on the cover. */
  lit: boolean;
  place: number;
  still: boolean;
  onPick: (star: Star) => void;
}) {
  const [over, setOver] = useState(false);
  const [ringed, setRinged] = useState(false);
  return (
    <Animated.View
      style={
        still
          ? null
          : ({
              animationName: DEAL,
              animationDuration: 560,
              animationDelay: 260 + Math.min(place, 10) * 35,
              animationTimingFunction: EXPO,
              animationFillMode: 'backwards',
            } as object)
      }
    >
      <Pressable
        onPress={() => onPick(star)}
        onHoverIn={() => setOver(true)}
        onHoverOut={() => setOver(false)}
        onFocus={(e) => setRinged(isRinged(e.target))}
        onBlur={() => setRinged(false)}
        role="button"
        aria-pressed={up}
        accessibilityLabel={up ? `${star.name}, on your cover` : `Put ${star.name} on your cover`}
        style={styles.press}
      >
        <Animated.View
          style={[
            styles.ring,
            { borderColor: up || ringed ? INK_TEXT.primary : 'transparent' },
            {
              transform: [{ translateY: up ? -6 : over || lit ? -3 : 0 }],
              transitionProperty: ['transform', 'borderColor'],
              transitionDuration: still ? 0 : 320,
              transitionTimingFunction: SPRING,
            } as object,
          ]}
        >
          <View style={[styles.card, { width: size, height: size }]}>
            <Ground id={star.id} />
            <Face hero={star} w={size} h={size} still={still} />
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
});

export function Bench({
  stars,
  star,
  hint,
  size,
  inset,
  width,
  still,
  onPick,
  onSearch,
}: {
  stars: Star[];
  star: Star | null;
  hint: string | null;
  size: number;
  inset: number;
  width: number;
  still: boolean;
  onPick: (star: Star) => void;
  onSearch: () => void;
}) {
  const scroller = useRef<ScrollView>(null);
  const step = size + RING * 2 + GAP;
  const all = (stars.length + 1) * step - GAP;
  const fits = all <= width - inset * 2;

  // Whoever is up is brought into view, near the middle.
  const place = stars.findIndex((s) => s.id === star?.id);
  useEffect(() => {
    if (fits || place < 0) return;
    const x = Math.max(0, inset + place * step - (width - step) / 2);
    scroller.current?.scrollTo({ x, animated: !still });
  }, [fits, place, inset, step, width, still]);

  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroller}
      contentContainerStyle={[styles.row, { paddingHorizontal: inset - RING }, fits && styles.middle]} // prettier-ignore
    >
      {stars.map((s, i) => (
        <Seat
          key={s.id}
          star={s}
          size={size}
          up={s.id === star?.id}
          lit={s.id === hint}
          place={i}
          still={still}
          onPick={onPick}
        />
      ))}
      <Pressable
        onPress={onSearch}
        role="button"
        accessibilityLabel="Find somebody else for your cover"
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
          styles.more,
          { width: size, height: size },
          (hovered || pressed) && styles.moreOver,
        ]}
      >
        <Ionicons name="search" size={20} color={INK_TEXT.primary} />
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroller: { width: '100%', flexGrow: 0 },
  row: { gap: GAP, paddingTop: 10, paddingBottom: 6, alignItems: 'center' },
  middle: { flexGrow: 1, justifyContent: 'center' },
  press: isWeb ? ({ cursor: 'pointer', outlineStyle: 'none' } as object) : {},
  ring: {
    padding: RING - 2,
    borderWidth: 2,
    borderRadius: 20,
    borderCurve: 'continuous',
  },
  card: { borderRadius: 16, borderCurve: 'continuous', overflow: 'hidden' },
  more: {
    margin: RING,
    borderRadius: 16,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(245,235,220,0.28)',
    backgroundColor: 'rgba(245,235,220,0.06)',
  },
  moreOver: { backgroundColor: 'rgba(245,235,220,0.14)' },
});
