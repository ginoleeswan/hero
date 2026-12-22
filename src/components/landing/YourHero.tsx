// One of them on the dark stage, looking right, with the light behind them the colour they
// were painted on. The words go in front of them, where they are looking.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { lightOf } from '../../lib/debate/light';
import { stand } from '../../lib/debate/stand';
import { FAMOUS_STARS, groundOf } from '../../lib/profile/star';
import { boxStyle } from '../game/packet/GuessField';
import { pictureOf } from './Crowd';
import { GRAIN, INK, ink, lamp } from './light';

/** Storm, until they say otherwise. */
export const FIRST = FAMOUS_STARS.find((s) => s.id === '638') ?? FAMOUS_STARS[0];
/** From the edge of the screen to just past the nose, in heads. */
export const NOSE = 1.9;
/** From the eyes to where there is nothing left of them. */
export const CHEST = 1.68;
const SETTLE = cubicBezier(0.16, 1, 0.3, 1);

const arrive = (still: boolean, animationName: object, ms: number) =>
  still
    ? null
    : ({
        animationName,
        animationDuration: ms,
        animationTimingFunction: SETTLE,
        animationFillMode: 'backwards',
      } as object);
const STEP_IN = {
  from: { opacity: 0, transform: [{ translateX: -60 }] },
  to: { opacity: 1, transform: [{ translateX: 0 }] },
};
const FADE = { from: { opacity: 0 }, to: { opacity: 1 } };

export function YourHero({
  id: asked,
  head,
  eyes,
  reach,
}: {
  id: string;
  /** How big their head is, and how far down their eyes are. */
  head: number;
  eyes: number;
  /** How far the light goes, across and down, in heads. */
  reach: [number, number];
}) {
  const still = useReducedMotion();
  // The straight edge at the back of their head goes off the screen. Somebody there is no
  // cut-out of has nobody standing in for them but the first one.
  const { id, spot } = useMemo(() => {
    const at = (who: string) => stand(who, { x: 0, y: eyes, size: head, looks: 'right' });
    const own = at(asked);
    const placed = own ?? at(FIRST.id);
    return { id: own ? asked : FIRST.id, spot: placed && { ...placed, x: -placed.w * 0.015 } };
  }, [asked, eyes, head]);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.stage]}>
      <Animated.View
        key={`light ${id}`}
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundImage: lamp(
              `${head * NOSE}px ${eyes - head * 0.1}px`,
              `${head * reach[0]}px ${head * reach[1]}px`,
              lightOf(groundOf(id)),
            ),
          } as object,
          arrive(still, FADE, 700),
        ]}
      />
      {spot ? (
        <Animated.View
          key={id}
          style={[styles.figure, boxStyle(spot), arrive(still, STEP_IN, 620)]}
        >
          <Image
            source={{ uri: pictureOf(id, spot.w) }}
            style={[StyleSheet.absoluteFill, spot.flip && styles.flip]}
            contentFit="fill"
            accessible={false}
          />
        </Animated.View>
      ) : null}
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

const styles = StyleSheet.create({
  stage: { overflow: 'hidden', backgroundColor: INK },
  figure: {
    position: 'absolute',
    filter: 'drop-shadow(0 0 1.5px rgba(255,255,255,0.4))',
  } as object,
  flip: { transform: [{ scaleX: -1 }] },
  grain: { opacity: 0.16, backgroundImage: GRAIN, mixBlendMode: 'overlay' } as object,
});
