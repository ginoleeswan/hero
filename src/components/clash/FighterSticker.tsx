// One fighter's sticker, for the whole battle. It is mounted once and only ever
// told where to be next: in the squad, in the hand, on the stage, up on the
// scoreboard, off the bottom of the screen. The move between any two of those
// is the same CSS transition, so nothing has to know where it came from.
import { memo, useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cubicBezier } from 'react-native-reanimated';
import type { Fighter } from '../../lib/clash/clash';
import type { Box } from '../../lib/game/packetLayout';
import { heroStickerUrl } from '../../lib/game/packets';
import { HeroMonogram } from '../HeroImage';

/** Arriving with weight: quick away, a touch past, and settled. */
const LAND = cubicBezier(0.3, 1.32, 0.5, 1);
/** Dropped: slow to let go, then gone. */
const DROP = cubicBezier(0.5, -0.28, 0.9, 0.6);

export interface Spot extends Box {
  rot?: number;
  z?: number;
  opacity?: number;
  /** Out of the light. Not see-through, which would show whoever is behind. */
  dim?: boolean;
  /** How it gets here. */
  move?: 'land' | 'drop';
  ms?: number;
  delay?: number;
}

/** Pressed onto the page, the moment its picture is ready. */
const STICK = {
  '0%': { opacity: 0, transform: [{ scale: 1.22 }, { rotate: '-5deg' }] },
  '60%': { opacity: 1, transform: [{ scale: 0.97 }, { rotate: '1deg' }] },
  '100%': { opacity: 1, transform: [{ scale: 1 }, { rotate: '0deg' }] },
};

export type Act = 'none' | 'lunge' | 'reel' | 'win';

/** What the sticker does in place, on top of wherever it is. */
function acting(act: Act, way: { x: number; y: number }, size: number): object | null {
  if (act === 'none') return null;
  const at = (k: number, rotate: string, scale = 1) => ({
    transform: [
      { translateX: way.x * size * k },
      { translateY: way.y * size * k },
      { rotate },
      { scale },
    ],
  });
  const lean = way.x > 0 ? 1 : -1;
  if (act === 'lunge') {
    return {
      animationName: {
        '0%': at(0, '0deg'),
        '58%': at(-0.12, `${-7 * lean}deg`, 1.03),
        '100%': at(0.17, `${5 * lean}deg`, 1.02),
      },
      animationDuration: 380,
      animationTimingFunction: cubicBezier(0.6, 0, 0.7, 0.4),
      animationFillMode: 'forwards',
    };
  }
  if (act === 'reel') {
    return {
      animationName: {
        '0%': at(0.17, `${5 * lean}deg`, 1.02),
        '40%': at(-0.16, `${-13 * lean}deg`, 0.97),
        '100%': at(-0.1, `${-9 * lean}deg`, 0.97),
      },
      animationDuration: 420,
      animationTimingFunction: cubicBezier(0.16, 1, 0.3, 1),
      animationFillMode: 'forwards',
    };
  }
  return {
    animationName: {
      '0%': at(0.17, `${5 * lean}deg`, 1.02),
      '35%': at(0.06, `${-2 * lean}deg`, 1.1),
      '100%': at(0, '0deg', 1.05),
    },
    animationDuration: 620,
    animationTimingFunction: cubicBezier(0.16, 1, 0.3, 1),
    animationFillMode: 'forwards',
  };
}

export const FighterSticker = memo(function FighterSticker({
  fighter,
  spot,
  base,
  facing,
  act = 'none',
  way,
  still,
}: {
  fighter: Fighter;
  spot: Spot;
  /** The largest it is ever drawn. Everything else is this, scaled down. */
  base: { w: number; h: number };
  /** -1 turns it round to look the other way. */
  facing: 1 | -1;
  act?: Act;
  /** Which way the other fighter is. */
  way: { x: number; y: number };
  /** Reduce Motion, or nothing on screen yet to move from. */
  still: boolean;
}) {
  // Nothing to wait for when there is no picture of them at all.
  const [ready, setReady] = useState(fighter.photo === null);
  // The sticker's own size inside the base box, so its edges are where it ends.
  const h = Math.min(base.h, base.w / fighter.ar);
  const w = h * fighter.ar;
  const scale = Math.min(spot.w / w, spot.h / h);
  const x = spot.x + spot.w / 2 - w / 2;
  // Feet on the floor of the box, not floating in the middle of it.
  const y = spot.y + spot.h - (h * scale) / 2 - h / 2;
  const { rot = 0, z = 1, opacity = 1, move = 'land', ms = 520, delay = 0 } = spot;

  const place: StyleProp<ViewStyle> = {
    width: w,
    height: h,
    zIndex: z,
    opacity,
    transform: [{ translateX: x }, { translateY: y }, { rotate: `${rot}deg` }, { scale }],
    ...({
      transitionProperty: ['transform', 'opacity'],
      transitionDuration: still ? 0 : ms,
      transitionDelay: still ? 0 : delay,
      transitionTimingFunction: move === 'drop' ? DROP : LAND,
    } as object),
  };
  const doing = useMemo(
    () => (still ? null : acting(act, way, Math.max(w, h))),
    [still, act, way, w, h],
  );
  return (
    <Animated.View style={[styles.at, place]} pointerEvents="none">
      <Animated.View
        style={[
          styles.fill,
          !ready
            ? styles.unready
            : ((doing ??
                (still || act !== 'none'
                  ? null
                  : {
                      animationName: STICK,
                      animationDuration: 380,
                      animationTimingFunction: 'ease-out',
                    })) as StyleProp<ViewStyle>),
        ]}
      >
        {/* Turning round is a transition of its own, so a sticker flips over like a card. */}
        <Animated.View
          style={[
            styles.fill,
            isWeb && styles.shadow,
            isWeb && spot.dim && styles.dim,
            {
              transform: [{ scaleX: facing }],
              ...({
                transitionProperty: ['transform', 'filter'],
                transitionDuration: still ? 0 : 460,
              } as object),
            },
          ]}
        >
          {fighter.photo === undefined ? (
            <Image
              source={heroStickerUrl(fighter.id, 640)}
              style={styles.fill}
              contentFit="contain"
              accessible={false}
              priority="high"
              onLoad={() => setReady(true)}
              onError={() => setReady(true)}
            />
          ) : (
            <View style={styles.photo}>
              {fighter.photo === null ? (
                <HeroMonogram
                  seed={fighter.id}
                  name={fighter.name}
                  // Turned back, so whoever faces left can still be read.
                  style={[styles.photoArt, { transform: [{ scaleX: facing }] }]}
                />
              ) : (
                <Image
                  source={fighter.photo}
                  style={styles.photoArt}
                  contentFit="cover"
                  contentPosition="top"
                  accessible={false}
                  onLoad={() => setReady(true)}
                  onError={() => setReady(true)}
                />
              )}
            </View>
          )}
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
});

const isWeb = Platform.OS === 'web';

const styles = StyleSheet.create({
  at: { position: 'absolute', left: 0, top: 0 },
  fill: { width: '100%', height: '100%' },
  unready: { opacity: 0 },
  shadow: { filter: 'drop-shadow(0 10px 16px rgba(0,0,0,0.42))' } as object,
  dim: { filter: 'drop-shadow(0 10px 16px rgba(0,0,0,0.42)) brightness(0.4)' } as object,
  // Nobody has cut this one out yet: a trading sticker, white edge and all.
  photo: {
    flex: 1,
    padding: '4%',
    borderRadius: 16,
    backgroundColor: '#fbf7ef',
  },
  photoArt: { flex: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: '#24424f' },
});
