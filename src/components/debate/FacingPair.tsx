// Two paintings in one picture, meeting along a slanted edge. They come
// together like doors closing, the edge gives way to whoever is being pointed
// at, and once somebody has won it slides over and leaves the other in the dark.
//
// The slant is a skewed box with its contents skewed back, not a clip path, so
// it is the same on the web and in the app, and moving the edge is a transform.
import { memo, useCallback, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image, type ImageStyle } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { cubicBezier } from 'react-native-reanimated';
import type { VsKind } from '../../lib/debate/vs';
import { VsSeam } from '../vs/VsSeam';
import { SURFACE } from '../../constants/colors';
import type { Fighter } from '../../lib/clash/clash';
import {
  TRIM,
  framePair,
  type Frame,
  leanOf,
  paintingOf,
  paintingSpan,
  paintingWidth,
  seamShift,
  tipOf,
} from '../../lib/debate/painting';
import type { Box } from '../../lib/game/packetLayout';
import type { MatchupSide } from '../../lib/home/matchupVote';
import { HeroMonogram } from '../HeroImage';

const isWeb = Platform.OS === 'web';

/** How much of the width each of them has once it is settled. */
const WON = 0.58;
const KEEN = 0.53;

/** In fast, and hard stop: they have run into each other. */
const SLAM = cubicBezier(0.6, 0, 0.9, 0.55);
export const SETTLE = cubicBezier(0.22, 1.2, 0.36, 1);
export const SLAM_MS = 300;

/** Something has hit it: a VS, going off in front. */
export const JOLT = {
  animationName: {
    '0%': { transform: [{ translateX: 0 }, { translateY: 0 }] },
    '18%': { transform: [{ translateX: -5 }, { translateY: 3 }] },
    '40%': { transform: [{ translateX: 4 }, { translateY: -2 }] },
    '65%': { transform: [{ translateX: -2 }, { translateY: 1 }] },
    '100%': { transform: [{ translateX: 0 }, { translateY: 0 }] },
  },
  animationDuration: 260,
  animationTimingFunction: 'linear',
} as object;

/** How far into a painting the plain colour beside it comes: further for more of it. */
const fadeFor = (spare: number, width: number) => Math.min(96, width * 0.12, 14 + spare * 1.6);
/** Where one goes: from the edge they share, which is on the other side for each. */
const place = (side: MatchupSide, { top, width, height }: Frame, inset: number) =>
  ({
    position: 'absolute',
    overflow: 'hidden',
    top,
    width,
    height,
    [side === 'a' ? 'right' : 'left']: inset,
  }) as ViewStyle;

/** The painting, over size by what is trimmed off it. */
const art = ({ x, y }: typeof TRIM = TRIM) =>
  ({
    position: 'absolute',
    left: `${(-x / (1 - x * 2)) * 100}%`,
    top: `${(-y / (1 - y * 2)) * 100}%`,
    width: `${100 / (1 - x * 2)}%`,
    height: `${100 / (1 - y * 2)}%`,
  }) as ImageStyle;

type Part = Pick<Fighter, 'id' | 'name' | 'art' | 'tint'>;

export const FacingPair = memo(function FacingPair({
  a,
  b,
  width,
  height,
  won = null,
  keen = null,
  apart = false,
  enter = false,
  still = false,
  seat = null,
  cut = null,
  lazy = false,
  onReady,
}: {
  a: Part;
  b: Part;
  width: number;
  height: number;
  won?: MatchupSide | null;
  /** Being pointed at. */
  keen?: MatchupSide | null;
  /** Doors open: on the way out. */
  apart?: boolean;
  /** Close them on arrival. */
  enter?: boolean;
  still?: boolean;
  /** Where the VS sits, from this picture's own corner: the cut runs into it. */
  seat?: Box | null;
  /** What has cut them apart, once something has. */
  cut?: VsKind | null;
  /** Further down a page: not fetched until it is nearly on the screen. */
  lazy?: boolean;
  /**
   * Both pictures are in, or are not coming. They are asked for at once: they wait
   * off the screen to be brought on, where a browser would never fetch them.
   */
  onReady?: () => void;
}) {
  const [filled, setFilled] = useState(false);
  const lean = leanOf(width, height);
  const slant = `${(Math.atan(lean / height) * 180) / Math.PI}deg`;
  const base = seamShift(width, height, seat);
  const span = paintingSpan(width, height, base);
  const clear = seat ? seat.y / height : 0.8;
  const frames = useMemo(
    () => framePair([a.id, b.id], width, height, base, clear),
    [a.id, b.id, width, height, base, clear],
  );
  const waiting = useRef(2);
  const side = won ?? keen;
  const held = won ? WON : keen ? KEEN : 0.5;
  const at = side === 'b' ? 1 - held : held;
  const shift = (at - 0.5) * width + base;

  const loaded = useCallback(() => {
    waiting.current -= 1;
    if (waiting.current > 0) return;
    setFilled(true);
    onReady?.();
  }, [onReady]);
  const moving = (ms: number, props: string[] = ['transform']) =>
    ({
      transitionProperty: props,
      transitionDuration: still ? 0 : ms,
      transitionTimingFunction: SETTLE,
    }) as object;
  /** Each door, from the side it hangs on. */
  const door = (side: MatchupSide): StyleProp<ViewStyle> => {
    const away = (side === 'a' ? -1 : 1) * width * 0.66;
    return [
      StyleSheet.absoluteFill,
      {
        transform: [{ translateX: apart ? away : 0 }],
        transitionProperty: 'transform',
        transitionDuration: still ? 0 : 260,
        transitionTimingFunction: cubicBezier(0.5, 0, 0.9, 0.5),
      } as object,
      enter && !still
        ? ({
            animationName: {
              from: { transform: [{ translateX: away }] },
              to: { transform: [{ translateX: 0 }] },
            },
            animationDuration: SLAM_MS,
            animationTimingFunction: SLAM,
            animationFillMode: 'backwards',
          } as object)
        : null,
    ];
  };

  /** The space one of them has, which grows from the edge they share. */
  const space = (side: MatchupSide): StyleProp<ViewStyle> => {
    // Whoever gets more room fills it.
    const grow = Math.max(1, (side === 'a' ? at : 1 - at) / 0.5);
    return [
      styles.painting,
      {
        width: span,
        transformOrigin: side === 'a' ? 'right 30%' : 'left 30%',
        transform: [{ scale: grow }],
      },
      side === 'a' ? { right: -lean / 2 } : { left: width / 2 - lean / 2 },
      moving(620, ['transform', 'filter']),
    ];
  };

  const painting = (side: MatchupSide) => {
    const who = side === 'a' ? a : b;
    const frame = frames[side === 'a' ? 0 : 1];
    const uri = paintingOf(who, paintingWidth(frame?.width ?? span));
    // They are all painted looking right, or nearly all.
    const turned = (side === 'b') !== (frame?.leftward ?? false);
    const ground = frame?.ground || who.tint;
    const spare = frame ? span - frame.inset - frame.width : 0;
    const fade = fadeFor(spare, width);
    const out = won !== null && won !== side;
    return (
      <Animated.View
        style={[space(side), isWeb && out && styles.drained, { backgroundColor: ground }]}
      >
        {uri && frame ? (
          <>
            {/* Set back far enough for its nose, a painting can stop short of the
                edge. Its own reflection carries the background on, once it is in. */}
            {filled && frame.inset > 0 ? (
              <View style={place(side, frame, frame.inset - frame.width)}>
                <Image
                  source={{ uri }}
                  style={[art(frame.trim), !turned && styles.turned]}
                  contentFit="cover"
                  accessible={false}
                />
              </View>
            ) : null}
            <View style={place(side, frame, frame.inset)}>
              <Image
                source={{ uri }}
                style={[art(frame.trim), turned && styles.turned]}
                contentFit="cover"
                accessible={false}
                priority={lazy ? 'normal' : 'high'}
                loading={lazy ? 'lazy' : 'eager'}
                onLoad={loaded}
                onError={loaded}
              />
            </View>
            {/* Two smaller heads can leave the outside bare: into plain colour there. */}
            {spare > 0.5 ? (
              <LinearGradient
                colors={[`${ground}00`, ground, ground]}
                locations={[0, 0.96 * (fade / (fade + spare)), 1]}
                start={{ x: side === 'a' ? 1 : 0, y: 0 }}
                end={{ x: side === 'a' ? 0 : 1, y: 0 }}
                style={[
                  styles.spare,
                  { width: spare + fade },
                  side === 'a' ? { left: 0 } : { right: 0 },
                ]}
              />
            ) : null}
          </>
        ) : uri ? (
          <Image
            source={{ uri }}
            style={[art(), side === 'b' && styles.turned]}
            contentFit="cover"
            contentPosition={{ top: '22%', left: '50%' }}
            accessible={false}
            priority={lazy ? 'normal' : 'high'}
            loading={lazy ? 'lazy' : 'eager'}
            onLoad={loaded}
            onError={loaded}
          />
        ) : (
          <HeroMonogram seed={who.id} name={who.name} style={art()} onLoad={loaded} />
        )}
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.dark,
            { opacity: out ? 0.62 : won === null && keen !== null && keen !== side ? 0.28 : 0 },
            moving(420, ['opacity']),
          ]}
        />
      </Animated.View>
    );
  };

  const reach = width + lean;
  const line = cut ? (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        { transform: [{ translateX: shift }] },
        moving(620),
        { opacity: apart ? 0 : 1 },
      ]}
    >
      <VsSeam
        kind={cut}
        width={width}
        height={height}
        lean={lean}
        tip={seat ? tipOf(seat, lean / height) : { y: height, white: height / 80 }}
        still={still}
      />
    </Animated.View>
  ) : null;
  // The left one is on top, inside a box that ends on the slant.
  return (
    <View style={{ width, height, overflow: 'hidden' }} pointerEvents="none">
      <Animated.View style={door('b')}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { transform: [{ translateX: shift }] }, moving(620)]}
        >
          {painting('b')}
        </Animated.View>
      </Animated.View>
      <Animated.View style={door('a')}>
        <Animated.View
          style={[
            styles.cut,
            { left: width / 2 - reach, width: reach },
            {
              borderRightWidth: cut ? 0 : Math.max(2, Math.round(height / 110)),
              transform: [{ translateX: shift }, { skewX: `-${slant}` }],
            },
            moving(620),
          ]}
        >
          <View style={[StyleSheet.absoluteFill, { transform: [{ skewX: slant }] }]}>
            {painting('a')}
          </View>
        </Animated.View>
      </Animated.View>
      {line}
    </View>
  );
});

const styles = StyleSheet.create({
  painting: { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' },
  spare: { position: 'absolute', top: 0, bottom: 0 },
  drained: { filter: 'saturate(0.35)' } as object,
  turned: { transform: [{ scaleX: -1 }] },
  dark: { backgroundColor: SURFACE.ink },
  cut: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    overflow: 'hidden',
    borderRightColor: SURFACE.ink,
  },
});
