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
import { figureUrl } from '../../lib/game/figures';
import { VsSeam } from '../vs/VsSeam';
import { VS_WHITE } from '../vs/vsLooks';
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
export const WON = 0.58;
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

/** Into whatever ground it is on, on the web, which can be a gradient itself. */
const MELT = {
  maskImage: 'linear-gradient(to bottom, transparent, rgba(0,0,0,0.55) 7%, #000 17%)',
} as object;
/** How far into a painting the plain colour beside it comes: further for more of it. */
const fadeFor = (spare: number, width: number) => Math.min(96, width * 0.12, 14 + spare * 1.6);
/** The tip of a hat with no room left above it. */
const TIPS = { maskImage: 'linear-gradient(to bottom, transparent, #000 26px)' } as object;
/** In the app there is only one ground: STAGE_INK, about a quarter of the way down. */
const GROUND = '#122933';

/** Where one goes: from the edge they share, which is on the other side for each. */
type Spot = Pick<Frame, 'top' | 'width' | 'height'>;
const place = (side: MatchupSide, { top, width, height }: Spot, inset: number) =>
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
  share: given = null,
  footed = false,
  keen = null,
  apart = false,
  enter = false,
  still = false,
  melt = false,
  pop = 0,
  air = 0,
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
  /** How much of the width the left one has, while it is still being fought over. */
  share?: number | null;
  /** Something carries straight on underneath, so a frame is open along the bottom. */
  footed?: boolean;
  /** Being pointed at. */
  keen?: MatchupSide | null;
  /** Doors open: on the way out. */
  apart?: boolean;
  /** Close them on arrival. */
  enter?: boolean;
  still?: boolean;
  /** Fade into what it is on along the top: for one that goes to the edges of the screen. */
  melt?: boolean;
  /**
   * A frame of its own, and this far above it for both heads to come out over the
   * top. Room for them has to be left by whatever it is in.
   */
  pop?: number;
  /** Room over their heads, in the colour each of them was painted on. */
  air?: number;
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
  const clear = seat ? tipOf(seat).y / height : 0.8;
  const frames = useMemo(
    () => framePair([a.id, b.id], width, height, base, clear, pop, air),
    [a.id, b.id, width, height, base, clear, pop, air],
  );
  const waiting = useRef(2 + frames.filter((f) => f?.figure).length);
  const side = won ?? keen;
  const held = won ? WON : keen ? KEEN : 0.5;
  const at = given ?? (side === 'b' ? 1 - held : held);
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
  const space = (side: MatchupSide, right = -lean / 2): StyleProp<ViewStyle> => {
    // Whoever gets more room fills it.
    const grow = Math.max(1, (side === 'a' ? at : 1 - at) / 0.5);
    return [
      styles.painting,
      {
        width: span,
        transformOrigin: side === 'a' ? 'right 30%' : 'left 30%',
        transform: [{ scale: grow }],
      },
      side === 'a' ? { right } : { left: width / 2 - lean / 2 },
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
            {/* The top of the painting goes into the colour above it. */}
            {frame.top > 0.5 ? (
              <LinearGradient
                colors={[ground, ground, `${ground}00`]}
                locations={[0, frame.top / (frame.top + air), 1]}
                style={[styles.above, { height: frame.top + air }]}
              />
            ) : null}
            {/* But not over an ear or a head of hair: that is laid back on top. */}
            {air > 0 && frame.figure ? (
              <View
                style={[
                  place(side, frame.figure, frame.figure.inset),
                  // Hair the painting ran out of room for: not in a straight line.
                  isWeb && frame.figure.top < frame.top + 1 && TIPS,
                ]}
              >
                <Image
                  source={{ uri: figureUrl(who.id, frame.figure.width) }}
                  style={[StyleSheet.absoluteFill, turned && styles.turned]}
                  contentFit="fill"
                  accessible={false}
                  loading={lazy ? 'lazy' : 'eager'}
                  onLoad={loaded}
                  onError={loaded}
                />
              </View>
            ) : null}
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
  // Where the edge between them would be, half way down a box that starts higher.
  const seam = width / 2 + (lean * pop) / (2 * height);
  /** Whoever it is, lifted off their own painting and laid back in the same place. */
  const figure = (side: MatchupSide) => {
    const frame = frames[side === 'a' ? 0 : 1];
    const spot = frame?.figure;
    if (!spot) return null;
    const out = won !== null && won !== side;
    const dim = out ? 0.4 : won === null && keen !== null && keen !== side ? 0.74 : 1;
    const from = side === 'a' ? seam - reach : seam;
    return (
      <Animated.View style={door(side)}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { transform: [{ translateX: shift }] }, moving(620)]}
        >
          {/* Kept to its own side of the line, and of the line carried on up. */}
          <View
            style={[
              styles.half,
              { top: -pop, left: from, width: reach, transform: [{ skewX: `-${slant}` }] },
            ]}
          >
            <View style={[StyleSheet.absoluteFill, { transform: [{ skewX: slant }] }]}>
              <View style={{ position: 'absolute', top: pop, left: -from, width, height }}>
                <Animated.View
                  style={[
                    space(side, width / 2 - lean / 2),
                    styles.loose,
                    {
                      filter: `brightness(${dim})${isWeb ? ` saturate(${out ? 0.35 : 1})` : ''}`,
                    } as object,
                  ]}
                >
                  <View style={place(side, spot, spot.inset)}>
                    <Image
                      source={{
                        uri: figureUrl((side === 'a' ? a : b).id, spot.width),
                      }}
                      style={[
                        StyleSheet.absoluteFill,
                        (side === 'b') !== frame.leftward && styles.turned,
                      ]}
                      contentFit="fill"
                      accessible={false}
                      loading={lazy ? 'lazy' : 'eager'}
                      onLoad={loaded}
                      onError={loaded}
                    />
                  </View>
                </Animated.View>
              </View>
            </View>
          </View>
        </Animated.View>
      </Animated.View>
    );
  };

  const rim = pop > 0 ? rimOf(seat) : 0;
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
        tip={seat ? tipOf(seat) : { y: height, white: height / 80 }}
        still={still}
      />
    </Animated.View>
  ) : null;
  // The left one is on top, inside a box that ends on the slant.
  const picture = (
    <View
      style={[
        { width, height, overflow: 'hidden' },
        pop > 0 && styles.framed,
        footed && styles.open,
        isWeb && melt && MELT,
      ]}
      pointerEvents="none"
    >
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
      {pop === 0 ? line : null}
      {melt && !isWeb ? (
        <LinearGradient colors={[GROUND, `${GROUND}00`]} style={styles.melt} />
      ) : null}
    </View>
  );
  if (pop === 0) return picture;
  return (
    <View style={{ width, height }} pointerEvents="none">
      {picture}
      {cut ? (
        <Animated.View
          style={[
            styles.rim,
            { borderWidth: rim },
            footed && [styles.open, styles.openRim],
            still ? null : DRAWN,
          ]}
        />
      ) : null}
      {/* Inside the frame everywhere but the top, where they come out over it. */}
      <View
        style={[
          styles.figures,
          isWeb && TIPS,
          { top: -pop, left: rim, right: rim, bottom: footed ? 0 : rim },
          footed && styles.open,
          // Hair that runs off the side comes round to meet the corner of the frame.
          { borderTopLeftRadius: pop + FRAME_RADIUS, borderTopRightRadius: pop + FRAME_RADIUS },
        ]}
      >
        <View style={{ position: 'absolute', top: pop, left: -rim, width, height }}>
          {figure('b')}
          {figure('a')}
          {line}
        </View>
      </View>
    </View>
  );
});

/** The frame, a moment after the line that runs up to it. */
const DRAWN = {
  animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
  animationDuration: 160,
  animationDelay: 120,
  animationTimingFunction: 'ease-out',
  animationFillMode: 'both',
} as object;

/** How thick the frame is: finer than the edge between them. */
export const rimOf = (seat: Box | null): number =>
  Math.max(3, Math.round((seat ? tipOf(seat).white : 8) * 0.6));

export const FRAME_RADIUS = 24;
const styles = StyleSheet.create({
  painting: { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' },
  spare: { position: 'absolute', top: 0, bottom: 0 },
  above: { position: 'absolute', top: 0, left: 0, right: 0 },
  half: { position: 'absolute', bottom: 0, overflow: 'hidden' },
  loose: { overflow: 'visible' },
  framed: { borderRadius: FRAME_RADIUS },
  open: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  openRim: { borderBottomWidth: 0 },
  rim: {
    ...StyleSheet.absoluteFill,
    borderRadius: FRAME_RADIUS,
    borderColor: VS_WHITE,
  },
  figures: {
    position: 'absolute',
    overflow: 'hidden',
    borderBottomLeftRadius: FRAME_RADIUS - 5,
    borderBottomRightRadius: FRAME_RADIUS - 5,
  },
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
  melt: { position: 'absolute', left: 0, right: 0, top: 0, height: '18%' },
});
