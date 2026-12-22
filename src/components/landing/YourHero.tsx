// One of them on the dark stage, at the edge of the screen and looking in, with the light
// behind them the colour they were painted on. The words go in front of them, where they are
// looking. When it is somebody else's turn, one goes as the other comes.
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { lightOf } from '../../lib/debate/light';
import { paintingOf, paintingWidth } from '../../lib/debate/painting';
import { stand } from '../../lib/debate/stand';
import type { Box } from '../../lib/game/packetLayout';
import { groundOf, type Star } from '../../lib/profile/star';
import { boxStyle } from '../game/packet/GuessField';
import { HeroMonogram } from '../HeroImage';
import { pictureOf } from './Crowd';
import { GRAIN, INK, ink, lamp } from './light';

/** From the edge of the screen to just past the nose, in heads. */
export const NOSE = 1.9;
/** From the eyes to where there is nothing left of them. */
export const CHEST = 1.68;
/** Somebody still in their painting: how much of the stage it is, in heads. */
const PAINTING = { w: 2.5, h: 3.4, above: 1.72 };
const SETTLE = cubicBezier(0.16, 1, 0.3, 1);
const LEAVE = cubicBezier(0.5, 0, 0.9, 0.5);

const move = (animationName: object, ms: number, timing: object, fill: string) =>
  ({
    animationName,
    animationDuration: ms,
    animationTimingFunction: timing,
    animationFillMode: fill,
  }) as object;
const slide = (x: number) => ({ transform: [{ translateX: x }] });
const [SEEN, UNSEEN] = [{ opacity: 1 }, { opacity: 0 }];
/** From the edge they are at, and back to it. */
const [IN_LEFT, IN_RIGHT] = [-90, 90].map((x) =>
  move(
    { from: { ...UNSEEN, ...slide(x) }, to: { ...SEEN, ...slide(0) } },
    680,
    SETTLE,
    'backwards',
  ),
);
const [OUT_LEFT, OUT_RIGHT] = [-70, 70].map((x) =>
  move({ from: { ...SEEN, ...slide(0) }, to: { ...UNSEEN, ...slide(x) } }, 240, LEAVE, 'forwards'),
);
const BRIGHTEN = move({ from: UNSEEN, to: SEEN }, 700, SETTLE, 'backwards');

export interface Onstage {
  id: string;
  name: string;
  /** Their painting, for somebody who has not been cut out of it. */
  art?: string | null;
}

export const onstage = ({ id, name, portrait_url, image_url }: Star): Onstage => ({
  id,
  name,
  art: portrait_url ?? image_url ?? null,
});

export function YourHero({
  who,
  side = 'left',
  width,
  head,
  eyes,
  reach,
}: {
  who: Onstage;
  side?: 'left' | 'right';
  width: number;
  /** How big their head is, and how far down their eyes are. */
  head: number;
  eyes: number;
  /** How far the light goes, across and down, in heads. */
  reach: [number, number];
}) {
  const still = useReducedMotion();
  const [on, setOn] = useState<{ now: Onstage; was: Onstage | null }>({ now: who, was: null });
  if (on.now.id !== who.id) setOn({ now: who, was: on.now });
  const place = { side, width, head, eyes };
  const light = (id: string) => ({
    backgroundImage: lamp(
      `${side === 'left' ? head * NOSE : width - head * NOSE}px ${eyes - head * 0.1}px`,
      `${head * reach[0]}px ${head * reach[1]}px`,
      lightOf(groundOf(id)),
    ),
  });
  const [comes, goes] = side === 'left' ? [IN_LEFT, OUT_LEFT] : [IN_RIGHT, OUT_RIGHT];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.stage]}>
      {on.was && !still ? (
        <View style={[StyleSheet.absoluteFill, light(on.was.id) as object]} />
      ) : null}
      <Animated.View
        key={`light ${who.id}`}
        style={[StyleSheet.absoluteFill, light(who.id) as object, still ? null : BRIGHTEN]}
      />
      {on.was && !still ? (
        <Animated.View key={`was ${on.was.id}`} style={[StyleSheet.absoluteFill, goes]}>
          <Figure who={on.was} {...place} />
        </Animated.View>
      ) : null}
      <Animated.View key={who.id} style={[StyleSheet.absoluteFill, still ? null : comes]}>
        <Figure who={who} {...place} />
      </Animated.View>
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundImage: `linear-gradient(to bottom, ${ink(0)} ${eyes + head * 0.6}px, ${ink(0.86)} ${eyes + head * 1.4}px, ${INK} ${eyes + head * CHEST}px)`,
          } as object,
        ]}
      />
      <View style={[StyleSheet.absoluteFill, styles.grain]} />
    </View>
  );
}

function Figure({
  who,
  side,
  width,
  head,
  eyes,
}: {
  who: Onstage;
  side: 'left' | 'right';
  width: number;
  head: number;
  eyes: number;
}) {
  // The straight edge at the back of their head goes off the screen.
  const spot = useMemo(() => {
    const at = stand(who.id, { x: 0, y: eyes, size: head, looks: side === 'left' ? 'right' : 'left' }); // prettier-ignore
    return at && { ...at, x: side === 'left' ? -at.w * 0.015 : width - at.w * 0.985 };
  }, [who.id, side, width, eyes, head]);
  if (spot) {
    return (
      <View style={[styles.figure, boxStyle(spot)]}>
        <Image
          source={{ uri: pictureOf(who.id, spot.w) }}
          // Our own small one is there at once, and the sharp one takes its place.
          placeholder={{ uri: pictureOf(who.id, 0) }}
          placeholderContentFit="fill"
          style={[StyleSheet.absoluteFill, spot.flip && styles.flip]}
          contentFit="fill"
          accessible={false}
        />
      </View>
    );
  }
  const [w, h] = [head * PAINTING.w, head * PAINTING.h];
  const box: Box = {
    x: side === 'left' ? 0 : width - w,
    y: eyes - head * PAINTING.above,
    w,
    h,
  };
  const painting = paintingOf({ art: who.art ?? null }, paintingWidth(w));
  if (!painting) {
    const size = head * 1.5;
    const middle = { x: side === 'left' ? head * 0.4 : width - head * 1.9, y: eyes - size / 2, w: size, h: size }; // prettier-ignore
    return (
      <View style={[styles.at, boxStyle(middle)]}>
        <HeroMonogram seed={who.id} name={who.name} style={StyleSheet.absoluteFill} />
      </View>
    );
  }
  return (
    <View style={[styles.at, boxStyle(box), side === 'left' ? styles.fromLeft : styles.fromRight]}>
      <Image
        source={{ uri: painting }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="top"
        accessible={false}
      />
    </View>
  );
}

/** Their own background goes over into the light, and only the edge of the screen is an edge. */
const melted = (to: string) => {
  const mask = `linear-gradient(to ${to}, #000 48%, transparent 96%), linear-gradient(to bottom, transparent, #000 16%)`;
  return {
    maskImage: mask,
    maskComposite: 'intersect',
    WebkitMaskImage: mask,
    WebkitMaskComposite: 'source-in',
  } as object;
};

const styles = StyleSheet.create({
  stage: { overflow: 'hidden', backgroundColor: INK },
  at: { position: 'absolute' },
  figure: {
    position: 'absolute',
    filter: 'drop-shadow(0 0 1.5px rgba(255,255,255,0.4))',
  } as object,
  flip: { transform: [{ scaleX: -1 }] },
  fromLeft: melted('right'),
  fromRight: melted('left'),
  grain: { opacity: 0.16, backgroundImage: GRAIN, mixBlendMode: 'overlay' } as object,
});
