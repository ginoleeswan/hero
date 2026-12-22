// One card in the deck: a face, and a name under it. Pick them and they leave the
// card, which stays where it was with an arrow on it for which side they went to.
// Tap it again and they are back.
import { memo, useMemo, useRef, useState } from 'react';
import { PixelRatio, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../constants/colors';
import { PLAIN_TINT } from '../../lib/clash/clash';
import { hasRealArt } from '../../constants/heroImages';
import { paintingOf, paintingWidth } from '../../lib/debate/painting';
import { figureUrl } from '../../lib/game/figures';
import { fitLine } from '../../lib/game/fit';
import { faceCrop, groundOf } from '../../lib/matchmaker/faceCrop';
import type { PickedHero, Rect, Side } from '../../lib/matchmaker/types';
import { HeroMonogram } from '../HeroImage';
import { Text } from '../ui/Text';

const isWeb = Platform.OS === 'web';
const EXPO = cubicBezier(0.16, 1, 0.3, 1);
/** A touch past, and back. */
const SPRING = cubicBezier(0.3, 1.5, 0.5, 1);
/** Between one card and the next when they are dealt. */
const BEAT_MS = 30;

const DEALT = {
  from: { opacity: 0, transform: [{ translateY: 30 }, { scale: 0.88 }, { rotate: '4deg' }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }, { rotate: '0deg' }] },
};
const BACK = {
  '0%': { opacity: 0, transform: [{ translateY: 26 }, { scale: 0.7 }] },
  '55%': { opacity: 1, transform: [{ translateY: -4 }, { scale: 1.06 }] },
  '80%': { opacity: 1, transform: [{ translateY: 1 }, { scale: 0.985 }] },
  '100%': { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};
const STAMP = {
  '0%': { opacity: 0, transform: [{ scale: 0.3 }] },
  '60%': { opacity: 1, transform: [{ scale: 1.14 }] },
  '100%': { opacity: 1, transform: [{ scale: 1 }] },
};

/** From the type scale, largest first. A name takes the first one it fits at. */
const NAME_SIZES = [13, 12, 11, 10];
/** A long name may use a little of the space between two cards. */
const SPILL = 4;
/** An ordinary screen rounds each letter up to a whole dot, which adds up over a long name. */
const ROUNDING = PixelRatio.get() < 2 ? 0.4 : 0;
export const nameSize = (name: string, width: number): number => {
  const fits = fitLine(name, width - name.length * ROUNDING, width < 100 ? 12 : 13);
  return NAME_SIZES.find((s) => s <= fits) ?? 10;
};

/** Where a card is in the window, for whoever is about to leave it. */
export function measure(node: View | null, then: (at: Rect) => void) {
  if (!node) return;
  if (isWeb) {
    const r = (node as unknown as HTMLElement).getBoundingClientRect();
    then({ x: r.left, y: r.top, w: r.width, h: r.height });
  } else node.measureInWindow((x, y, w, h) => then({ x, y, w, h }));
}

/** The picture, cropped to the face. Shared with the ready-made teams. */
export const Face = memo(function Face({
  hero,
  w,
  h,
  still,
}: {
  hero: PickedHero;
  w: number;
  h: number;
  still: boolean;
}) {
  const crop = useMemo(() => faceCrop(hero.id, w, h), [hero.id, w, h]);
  const art = hero.portrait_url ?? hero.image_url ?? null;
  if (!crop && !hasRealArt(art)) {
    return <HeroMonogram seed={hero.id} name={hero.name} style={styles.fill} />;
  }
  const uri =
    crop?.art === 'figure'
      ? figureUrl(hero.id, crop.w)
      : paintingOf({ art }, paintingWidth(crop?.w ?? w));
  return (
    <Image
      source={uri}
      style={
        crop
          ? [
              styles.at,
              { left: crop.x, top: crop.y, width: crop.w, height: crop.h },
              crop.mirror && styles.mirror,
            ]
          : styles.fill
      }
      contentFit={crop ? 'fill' : 'cover'}
      contentPosition="top"
      transition={still ? 0 : 160}
      recyclingKey={hero.id}
      accessible={false}
    />
  );
});

/** What is behind them: their painting's own colour, with some light on it. */
export function Ground({ id }: { id: string }) {
  return (
    <>
      <View style={[styles.fill, { backgroundColor: groundOf(id) ?? PLAIN_TINT }]} />
      <LinearGradient colors={LIGHT} style={styles.fill} pointerEvents="none" />
    </>
  );
}
const LIGHT = ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0)', 'rgba(11,24,32,0.26)'] as const;

const LABEL: Record<Side, (name: string) => string> = {
  a: (name) => `Take ${name} off your team`,
  b: (name) => `Take ${name} off their team`,
};

export const DeckTile = memo(function DeckTile({
  hero,
  side,
  w,
  h,
  deal,
  still,
  onPick,
  onDrop,
}: {
  hero: PickedHero;
  /** Whose side they are on, once they have been picked. */
  side: Side | null;
  w: number;
  /** Of the picture. The name is under it. */
  h: number;
  /** Their place in the deal, or null for a card that is simply there. */
  deal: number | null;
  still: boolean;
  onPick: (hero: PickedHero, from: Rect) => void;
  onDrop: (id: string) => void;
}) {
  const card = useRef<View>(null);
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [ringed, setRinged] = useState(false);
  // Only somebody who has been away comes back with a bounce.
  const [last, setLast] = useState(side);
  const [returned, setReturned] = useState(false);
  if (last !== side) {
    setLast(side);
    setReturned(side === null);
  }

  const size = nameSize(hero.name, w + SPILL * 2);
  const lift = pressed ? SUNK : hovered && !still ? (side ? RAISED_FLAT : RAISED) : REST;

  return (
    <Animated.View
      style={[
        { width: w },
        deal === null || still
          ? null
          : ({
              animationName: DEALT,
              animationDuration: 460,
              animationDelay: deal * BEAT_MS,
              animationTimingFunction: EXPO,
              animationFillMode: 'backwards',
            } as object),
      ]}
    >
      <Pressable
        onPress={() =>
          side ? onDrop(hero.id) : measure(card.current, (from) => onPick(hero, from))
        }
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onFocus={(e) => setRinged(isRinged(e.target))}
        onBlur={() => setRinged(false)}
        role="button"
        accessibilityLabel={side ? LABEL[side](hero.name) : `Pick ${hero.name}`}
        style={styles.press}
      >
        <View ref={card} collapsable={false} style={{ width: w, height: h }}>
          <Animated.View
            style={[
              styles.card,
              side ? styles.gone : hovered && !still ? styles.lifted : null,
              ringed && styles.ring,
              lift,
              {
                transitionProperty: 'transform',
                transitionDuration: still ? 0 : pressed ? 90 : 260,
                transitionTimingFunction: pressed ? 'ease-out' : SPRING,
              } as object,
            ]}
          >
            {side ? (
              <>
                <View
                  style={[styles.fill, styles.empty, { backgroundColor: groundOf(hero.id) ?? PLAIN_TINT }]} // prettier-ignore
                />
                <View style={[styles.fill, styles.outline]} />
                <Animated.View
                  style={[
                    styles.mark,
                    { backgroundColor: side === 'a' ? COLORS.orange : COLORS.blue },
                    still
                      ? null
                      : ({
                          animationName: STAMP,
                          animationDuration: 320,
                          animationDelay: 120,
                          animationTimingFunction: 'ease-out',
                          animationFillMode: 'backwards',
                        } as object),
                  ]}
                >
                  <Ionicons
                    name={side === 'a' ? 'arrow-back' : 'arrow-forward'}
                    size={17}
                    color={COLORS.deepNavy}
                  />
                </Animated.View>
              </>
            ) : (
              <>
                <Ground id={hero.id} />
                <Animated.View
                  style={[
                    styles.fill,
                    styles.standing,
                    returned && !still
                      ? ({
                          animationName: BACK,
                          animationDuration: 440,
                          animationTimingFunction: 'ease-out',
                          animationFillMode: 'backwards',
                        } as object)
                      : null,
                  ]}
                >
                  <Face hero={hero} w={w} h={h} still={still} />
                </Animated.View>
              </>
            )}
          </Animated.View>
        </View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit={!isWeb}
          minimumFontScale={0.8}
          style={[
            styles.name,
            // On the web one line is never wider than its parent unless told to be.
            { width: w + SPILL * 2, maxWidth: w + SPILL * 2 },
            { fontSize: size, color: side ? INK_TEXT.faint : INK_TEXT.primary },
          ]}
        >
          {hero.name}
        </Text>
      </Pressable>
    </Animated.View>
  );
});

/** Whether the browser would draw a ring here, which it does for a keyboard and not a mouse. */
export function isRinged(target: unknown): boolean {
  if (!isWeb) return false;
  try {
    return (target as HTMLElement).matches(':focus-visible');
  } catch {
    return false;
  }
}

const REST = { transform: [{ translateY: 0 }, { scale: 1 }, { rotate: '0deg' }] };
const RAISED = { transform: [{ translateY: -4 }, { scale: 1.05 }, { rotate: '-1.6deg' }] };
const RAISED_FLAT = { transform: [{ translateY: -1 }, { scale: 1.02 }, { rotate: '0deg' }] };
const SUNK = { transform: [{ translateY: 1 }, { scale: 0.94 }, { rotate: '0deg' }] };

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  fill: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  mirror: { transform: [{ scaleX: -1 }] },
  press: Platform.select({
    web: { cursor: 'pointer', outlineStyle: 'none', userSelect: 'none' } as object,
    default: {},
  }),
  card: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
    borderCurve: 'continuous',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lifted: Platform.select({
    web: { boxShadow: '0 14px 26px -8px rgba(0,0,0,0.6)' } as object,
    default: {},
  }),
  standing: { transformOrigin: 'bottom' },
  gone: { backgroundColor: 'rgba(11,24,32,0.4)' },
  empty: { opacity: 0.34 },
  outline: {
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    borderColor: 'rgba(245,235,220,0.3)',
  },
  ring: Platform.select({
    web: { boxShadow: `0 0 0 3px ${COLORS.deepNavy}, 0 0 0 6px ${COLORS.beige}` } as object,
    default: {},
  }),
  mark: {
    width: 30,
    height: 30,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    marginTop: 5,
    marginLeft: -SPILL,
    height: 18,
    lineHeight: 18,
    fontFamily: 'Flame-Regular',
    textAlign: 'center',
  },
});
