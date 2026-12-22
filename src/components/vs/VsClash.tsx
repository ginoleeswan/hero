// The VS between two sides, as a moment: the mark (constants/vsMark) in its three
// pieces, two letters that run into the line between them. It knows who each letter
// belongs to. The V is the left one's and the S the right one's, so it leans to
// whoever is pointed at, and once a side is picked the other's letter drops off.
//
// There is one mark and five ways for it to arrive (vsMoves), each with its own
// light, and which it is comes from the fight (lib/debate/vs). Somewhere that is
// not a moment wants VsMark.
import { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { VS_H, VS_LEAN, VS_VIEWBOX, VS_W, vsPaths } from '../../constants/vsMark';
import { useGameSound } from '../../hooks/useGameSound';
import { useInViewOnce } from '../../hooks/useInViewOnce';
import { VS_SHAPE } from '../../lib/debate/painting';
import { nextVs, type VsKind } from '../../lib/debate/vs';
import type { MatchupSide } from '../../lib/home/matchupVote';
import { playStrike } from '../game/packet/sound';
import { RadialBloom } from '../ui/RadialBloom';
import { VS_LOOK, VS_WHITE } from './vsLooks';
import { ARRIVE_MS, STRIKE_MS, arrival, type Piece } from './vsMoves';

const isWeb = Platform.OS === 'web';

const PIECES: Piece[] = ['bolt', 'v', 's'];
const OWNER = { v: 'a', s: 'b', bolt: null } as const;

/** Held in the middle of the picture for a beat, then down to where it lives. */
const HOLD_MS = 340;
const SEAT_MS = 420;

const SPRING = cubicBezier(0.3, 1.4, 0.5, 1);
const FLASH = {
  '0%': { opacity: 0, transform: [{ scale: 0.3 }] },
  '15%': { opacity: 0.9, transform: [{ scale: 0.8 }] },
  '100%': { opacity: 0, transform: [{ scale: 1.7 }] },
};
/** Still live: every few seconds the line lights up, and after three it is left in peace. */
const SURGE = {
  '0%': { opacity: 0 },
  '6%': { opacity: 1 },
  '10%': { opacity: 0.35 },
  '15%': { opacity: 0.9 },
  '34%': { opacity: 0 },
  '100%': { opacity: 0 },
};

/** How much bigger the picked half gets as it flies off. */
const PICKED = 1.5;

/** Brightest at the line, which is what it is lit by, and into the colour of its own side. */
function Lit({
  id,
  lean,
  side,
  colour,
}: {
  id: string;
  lean: number;
  side: 1 | -1;
  colour: string;
}) {
  const long = Math.hypot(1, lean);
  const [x, y] = [VS_W / 2, VS_H / 2];
  return (
    <LinearGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      x1={x}
      y1={y}
      x2={x + (side * x) / long}
      y2={y + (side * x * lean) / long}
    >
      <Stop offset="0.04" stopColor="#ffffff" />
      <Stop offset="0.4" stopColor={VS_WHITE} />
      <Stop offset="1" stopColor={colour} />
    </LinearGradient>
  );
}

export const VsClash = memo(function VsClash({
  order,
  kind: given,
  width,
  lean = VS_LEAN,
  lit,
  from = null,
  picked = null,
  keen = null,
  apart = false,
  delay = 0,
  loud = false,
  onStrike,
}: {
  /** All of them, best first. Read once: a new fight wants a new `key`. */
  order: readonly VsKind[];
  /** Already chosen, by a screen that has something else to match (useVsKind). */
  kind?: VsKind;
  width: number;
  /** How far its line leans for its height, where there is another that it has to carry on. */
  lean?: number;
  /** The light on each side, which the far edge of each letter is in. */
  lit?: readonly [string, string];
  /** Where it goes off, from where it ends up, and how much bigger it is there. */
  from?: { x: number; y: number; scale: number } | null;
  picked?: MatchupSide | null;
  keen?: MatchupSide | null;
  /** On the way out, each half with its own side. */
  apart?: boolean;
  delay?: number;
  /** Heard and felt, as well as seen. */
  loud?: boolean;
  /** The two halves have met. */
  onStrike?: () => void;
}) {
  const [kind] = useState(() => given ?? nextVs(order));
  const { sound } = useGameSound();
  const still = useReducedMotion();
  const height = width / VS_SHAPE;
  const paths = vsPaths(lean);
  const id = useId().replace(/:/g, '');
  // It waits for somebody to be looking.
  const ref = useRef<View>(null);
  const go = useInViewOnce(ref, { threshold: 0.6 });

  const strike = useRef<() => void>(undefined);
  useEffect(() => {
    strike.current = () => {
      onStrike?.();
      if (!loud) return;
      if (sound) playStrike(kind);
      if (!isWeb) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    };
  });
  useEffect(() => {
    if (!go || still) return;
    const timer = setTimeout(() => strike.current?.(), delay + STRIKE_MS);
    return () => clearTimeout(timer);
  }, [go, still, delay]);

  const arrive = useMemo(
    () =>
      Object.fromEntries(
        PIECES.map((piece) => [
          piece,
          still || !go
            ? null
            : {
                animationName: arrival(kind, piece, width, height),
                animationDuration: ARRIVE_MS,
                animationDelay: delay,
                animationTimingFunction: 'ease-out',
                animationFillMode: 'both',
              },
        ]),
      ) as Record<Piece, object | null>,
    [kind, width, height, delay, still, go],
  );
  const seat = useMemo(() => {
    if (!from || still || !go) return null;
    const there = [{ translateX: from.x }, { translateY: from.y }, { scale: from.scale }];
    const total = STRIKE_MS + HOLD_MS + SEAT_MS;
    return {
      animationName: {
        '0%': { transform: there },
        [`${Math.round(((STRIKE_MS + HOLD_MS) / total) * 100)}%`]: { transform: there },
        '100%': { transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] },
      },
      animationDuration: total,
      animationDelay: delay,
      animationTimingFunction: cubicBezier(0.6, 0, 0.2, 1),
      animationFillMode: 'both',
    } as object;
  }, [from, still, go, delay]);

  /** Who it is leaning to, and what is left of it afterwards. */
  const stance = (piece: Piece) => {
    const side = OWNER[piece];
    let [x, y, turn, scale, opacity] = [0, 0, 0, 1, 1];
    if (apart) {
      if (side === null) opacity = 0;
      else x = side === 'a' ? -2.6 : 2.6;
    } else if (picked) {
      opacity = 0;
      if (side === null) scale = 1.9;
      // The one who was picked takes theirs with them; the other's falls off.
      else if (side === picked) [x, y, scale, turn] = [side === 'a' ? -0.7 : 0.7, -0.5, PICKED, 0];
      else [x, y, scale, turn] = [side === 'a' ? -0.35 : 0.35, 1.5, 0.9, side === 'a' ? -70 : 70];
    } else if (keen && side) {
      const away = side === 'a' ? -1 : 1;
      if (side === keen) [x, turn, scale] = [away * 0.05, away * 4, 1.1];
      else [x, scale, opacity] = [away * 0.02, 0.92, 0.75];
    }
    const gone = picked !== null || apart;
    return {
      opacity,
      transform: [
        { translateX: x * width },
        { translateY: y * height },
        { rotate: `${turn}deg` },
        { scale },
      ],
      transitionProperty: ['transform', 'opacity'],
      transitionDuration: still ? 0 : apart ? 260 : gone ? [560, side === null ? 200 : 420] : 260,
      transitionDelay: still ? 0 : !apart && gone && side !== null ? [0, 140] : 0,
      transitionTimingFunction: gone ? cubicBezier(0.4, 0, 0.7, 0.4) : SPRING,
    } as object;
  };

  return (
    <View
      ref={ref}
      pointerEvents="none"
      style={{ width, height, opacity: go ? 1 : 0 }}
      role="img"
      accessibilityLabel="versus"
      testID={`vs-${kind}`}
    >
      <Animated.View style={[StyleSheet.absoluteFill, isWeb && styles.shadow, seat]}>
        {still || !go ? null : (
          <Animated.View
            style={[
              styles.flash,
              { left: width / 2 - width * 1.5, top: height / 2 - width * 1.5 },
              {
                animationName: FLASH,
                animationDuration: 520,
                animationDelay: delay + STRIKE_MS - 30,
                animationTimingFunction: 'ease-out',
                animationFillMode: 'both',
              } as object,
            ]}
          >
            <RadialBloom color={VS_LOOK[kind].glow} size={width * 3} opacity={0.9} />
          </Animated.View>
        )}
        {PIECES.map((piece) => (
          <Animated.View key={piece} style={[StyleSheet.absoluteFill, stance(piece)]}>
            <Animated.View style={[StyleSheet.absoluteFill, arrive[piece]]}>
              {piece === 'bolt' && !still && go ? (
                <Animated.View
                  style={[
                    StyleSheet.absoluteFill,
                    styles.surge,
                    {
                      animationName: SURGE,
                      animationDuration: 3400,
                      animationDelay: delay + ARRIVE_MS + 1200,
                      animationIterationCount: 3,
                    } as object,
                  ]}
                >
                  <Svg width={width} height={height} viewBox={VS_VIEWBOX}>
                    <Path
                      d={paths.line}
                      fill={VS_LOOK[kind].glow}
                      stroke={VS_LOOK[kind].glow}
                      strokeWidth={34}
                      strokeOpacity={0.5}
                    />
                  </Svg>
                </Animated.View>
              ) : null}
              <Svg width={width} height={height} viewBox={VS_VIEWBOX}>
                {piece !== 'bolt' && lit ? (
                  <Defs>
                    <Lit
                      id={`${id}${piece}`}
                      lean={lean}
                      side={piece === 'v' ? -1 : 1}
                      colour={lit[piece === 'v' ? 0 : 1]}
                    />
                  </Defs>
                ) : null}
                <Path
                  d={paths[piece === 'bolt' ? 'line' : piece]}
                  fill={piece !== 'bolt' && lit ? `url(#${id}${piece})` : VS_WHITE}
                />
              </Svg>
            </Animated.View>
          </Animated.View>
        ))}
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  shadow: { filter: 'drop-shadow(0 4px 14px rgba(11,24,32,0.45))' } as object,
  flash: { position: 'absolute' },
  surge: { opacity: 0, filter: isWeb ? 'blur(6px)' : undefined } as object,
});
