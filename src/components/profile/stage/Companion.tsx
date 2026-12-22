// Your character, at the right of a dark stage and looking at you, with the light behind
// them the colour they were painted on. When it is somebody else's turn, one goes as the
// other comes. With nobody chosen it is a shape in the light that keeps being somebody new.
import { memo, useEffect, useId, useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier } from 'react-native-reanimated';
import Svg, { Defs, Rect } from 'react-native-svg';
import { SURFACE } from '../../../constants/colors';
import { useScreenFocused } from '../../../hooks/useScreenFocused';
import { paintingOf, paintingWidth } from '../../../lib/debate/painting';
import { figureUrl } from '../../../lib/game/figures';
import { companion, lampOf, type StageSpot } from '../../../lib/profile/stage';
import { groundOf, type Star } from '../../../lib/profile/star';
import { Melted } from '../../debate/StageFighter';
import { Lamp } from '../../debate/StageLight';
import { StageShade } from '../../debate/StageShade';
import { boxStyle } from '../../game/packet/GuessField';
import { HeroMonogram } from '../../HeroImage';
import { GRAIN } from '../../landing/light';

const isWeb = Platform.OS === 'web';
/** Long enough to nearly tell who it is. */
const SHAPE_MS = 2200;
const SETTLE = cubicBezier(0.16, 1, 0.3, 1);
const LEAVE = cubicBezier(0.5, 0, 0.9, 0.5);

const move = (animationName: object, ms: number, timing: object, fill: string) =>
  ({
    animationName,
    animationDuration: ms,
    animationTimingFunction: timing,
    animationFillMode: fill,
  }) as object;
const COMES = move(
  {
    '0%': { opacity: 0, transform: [{ translateX: 90 }] },
    '35%': { opacity: 1 },
    '100%': { opacity: 1, transform: [{ translateX: 0 }] },
  },
  720,
  SETTLE,
  'backwards',
);
/** Once whoever was there has gone. Two faces seen through each other are nobody's. */
const NEXT = { animationDelay: 170 } as object;
const GOES = move(
  {
    from: { opacity: 1, transform: [{ translateX: 0 }] },
    to: { opacity: 0, transform: [{ translateX: 70 }] },
  },
  180,
  LEAVE,
  'forwards',
);
const BRIGHTENS = move({ from: { opacity: 0 }, to: { opacity: 1 } }, 800, SETTLE, 'backwards');

/** Somebody still in their painting: how much of the stage it is, in heads. */
const PAINTING = { w: 2.5, h: 3.4, above: 1.6 };

interface Place {
  spot: StageSpot;
  width: number;
}

const Light = memo(function Light({ id, spot, width }: Place & { id: string }) {
  const key = `lamp${useId().replace(/:/g, '')}`;
  const at = {
    x: width - spot.head * 1.5,
    y: spot.eyes - spot.head * 0.08,
    rx: spot.head * (spot.beside ? 3.5 : 2.95),
    ry: spot.head * 2.1,
  };
  return (
    <Svg width={width} height={spot.foot}>
      <Defs>
        <Lamp id={key} colours={lampOf(groundOf(id))} at={at} />
      </Defs>
      <Rect width={width} height={spot.foot} fill={`url(#${key})`} />
    </Svg>
  );
});

const Figure = memo(function Figure({
  star,
  spot,
  width,
  shape = false,
}: Place & { star: Star; shape?: boolean }) {
  const at = useMemo(() => companion(star.id, spot, width), [star.id, spot, width]);
  if (at) {
    return (
      <View style={[styles.at, boxStyle(at), isWeb && !shape && styles.rim]}>
        <Image
          source={{ uri: figureUrl(star.id, at.w) }}
          style={[StyleSheet.absoluteFill, at.flip && styles.flip]}
          contentFit="fill"
          tintColor={shape ? SURFACE.ink : undefined}
          priority="high"
          accessible={false}
        />
      </View>
    );
  }
  if (shape) return null;
  const { head, eyes } = spot;
  const [w, h] = [head * PAINTING.w, head * PAINTING.h];
  const uri = paintingOf({ art: star.portrait_url ?? star.image_url ?? null }, paintingWidth(w));
  if (!uri) {
    const size = head * 1.5;
    const box = { x: width - size - head * 0.3, y: eyes - size / 2, w: size, h: size };
    return (
      <View style={[styles.at, boxStyle(box)]}>
        <HeroMonogram seed={star.id} name={star.name} style={StyleSheet.absoluteFill} />
      </View>
    );
  }
  return (
    <View
      style={[styles.at, boxStyle({ x: width - w * 0.96, y: eyes - head * PAINTING.above, w, h })]}
    >
      <Melted from="round">
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition="top"
          accessible={false}
        />
      </Melted>
    </View>
  );
});

export const Companion = memo(function Companion({
  star,
  shapes,
  spot,
  width,
  still,
}: Place & {
  star: Star | null;
  /** Whose shape it could be while there is nobody. */
  shapes: Star[];
  still: boolean;
}) {
  const focused = useScreenFocused();
  const [turn, setTurn] = useState(0);
  const guessing = !star && shapes.length > 1 && !still && focused;
  useEffect(() => {
    if (!guessing) return;
    const timer = setInterval(() => setTurn((n) => n + 1), SHAPE_MS);
    return () => clearInterval(timer);
  }, [guessing]);

  const who = star ?? shapes[turn % Math.max(1, shapes.length)] ?? null;
  const [on, setOn] = useState<{ now: Star | null; was: Star | null }>({ now: who, was: null });
  if (on.now?.id !== who?.id) setOn({ now: who, was: on.now });
  const was = still ? null : on.was;
  // A shape only fades. Somebody walking on every two seconds is a crowd.
  const [comes, goes] = star ? [COMES, GOES] : [BRIGHTENS, null];

  // Before a page has been measured there is no stage for anybody to stand on.
  if (width < 1) return null;
  return (
    <View pointerEvents="none" style={[styles.stage, { height: spot.foot }]}>
      {was && who && was.id !== who.id ? (
        <View key={`under ${was.id}`} style={StyleSheet.absoluteFill}>
          <Light id={was.id} spot={spot} width={width} />
        </View>
      ) : null}
      {who ? (
        <Animated.View
          key={`light ${who.id}`}
          style={[StyleSheet.absoluteFill, still ? null : BRIGHTENS]}
        >
          <Light id={who.id} spot={spot} width={width} />
        </Animated.View>
      ) : null}
      {was && star && was.id !== star.id ? (
        <Animated.View key={`was ${was.id}`} style={[StyleSheet.absoluteFill, goes]}>
          <Figure star={was} spot={spot} width={width} />
        </Animated.View>
      ) : null}
      {who ? (
        <Animated.View
          key={`${star ? '' : 'shape '}${who.id}`}
          style={[StyleSheet.absoluteFill, still ? null : [comes, was && star ? NEXT : null]]}
        >
          <Figure star={who} spot={spot} width={width} shape={!star} />
        </Animated.View>
      ) : null}
      <StageShade
        width={width}
        from={spot.eyes + spot.head * 0.55}
        to={spot.foot}
        end={spot.foot + 2}
        left={0}
        right={0}
        soft={0}
      />
      {isWeb ? <View style={[StyleSheet.absoluteFill, styles.grain]} /> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  // Cut off where they have faded out, and not at the end of whatever is said under them.
  stage: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    overflow: 'hidden',
    // The grain is mixed with this. With nothing under it, it is grey.
    backgroundColor: SURFACE.ink,
  },
  at: { position: 'absolute' },
  flip: { transform: [{ scaleX: -1 }] },
  /** Lit from behind. */
  rim: { filter: 'drop-shadow(0 0 1.5px rgba(255,255,255,0.4))' } as object,
  grain: { opacity: 0.16, backgroundImage: GRAIN, mixBlendMode: 'overlay' } as object,
});
