// Two people on a stage, stood the way they are with each other. Whoever the page is about is
// always there, and moves over. The other one walks on, and the light is the colour of both of
// them when they are facing, and of the other one when they are on the same side.
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { deriveCharacterTheme } from '../../../lib/accent';
import type { Together as Placed } from '../../../lib/character/circle';
import type { RelatedHeroCard } from '../../../lib/db/heroes';
import type { Standing } from '../../../lib/debate/stand';
import { stands } from '../../../lib/debate/stands';
import { groundOf } from '../../../lib/profile/star';
import { faceUri } from '../../film/faceUri';
import { boxStyle } from '../../game/packet/GuessField';
import { HeroImage } from '../../HeroImage';
import { ink } from '../../landing/light';
import { wornOf } from '../../versus/worn';
import { PairLight } from './PairLight';

const SETTLE = cubicBezier(0.16, 1, 0.3, 1);

const from = (x: number) => ({
  animationName: {
    from: { opacity: 0, transform: [{ translateX: x }] },
    to: { opacity: 1, transform: [{ translateX: 0 }] },
  },
  animationDuration: 620,
  animationTimingFunction: SETTLE,
  animationFillMode: 'backwards',
});
function Figure({ id, spot }: { id: string; spot: Standing }) {
  return (
    <Image
      source={{ uri: faceUri(id, spot.w) }}
      contentFit="fill"
      style={[StyleSheet.absoluteFill, spot.flip && styles.flip, wornOf(spot)]}
      accessible={false}
    />
  );
}

export function Together({
  id,
  other,
  facing,
  placed: { head, eyes, hers, theirs, frame, light },
  width,
  height,
}: {
  id: string;
  other: RelatedHeroCard;
  facing: boolean;
  placed: Placed;
  width: number;
  height: number;
}) {
  const still = useReducedMotion();
  const ground = stands(other.id) ? groundOf(other.id) : deriveCharacterTheme(other).accent;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <PairLight
        mine={groundOf(id)}
        theirs={ground}
        facing={facing}
        x={light}
        eyes={eyes}
        head={head}
        width={width}
        height={height}
      />
      <Fragment key={`${other.id}-${facing}`}>
        {theirs ? (
          <Animated.View
            style={[
              styles.at,
              boxStyle(theirs),
              styles.shade,
              still ? null : (from(facing ? head * 1.4 : -head * 0.9) as object),
            ]}
          >
            <Figure id={other.id} spot={theirs} />
          </Animated.View>
        ) : (
          <Animated.View
            style={[
              styles.at,
              styles.window,
              boxStyle(frame),
              still ? null : (from(head * 0.8) as object),
            ]}
          >
            <HeroImage
              id={other.id}
              name={other.name}
              imageUrl={other.image_url}
              portraitUrl={other.portrait_url}
              imageMdUrl={other.image_md_url}
              contentFit="cover"
              contentPosition="top"
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        )}
      </Fragment>
      <View
        style={[
          styles.at,
          styles.shade,
          boxStyle({ ...hers, x: 0 }),
          { transform: [{ translateX: hers.x }] },
          still ? null : styles.moves,
        ]}
      >
        <Figure id={id} spot={hers} />
      </View>
      {/* The floor, which they run out into. */}
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundImage: `linear-gradient(to bottom, ${ink(0)} ${eyes + head * 0.55}px, ${ink(0.72)} ${eyes + head * 1.02}px, ${ink(1)} ${height - 4}px)`,
          } as object,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  flip: { transform: [{ scaleX: -1 }] },
  shade: { filter: 'drop-shadow(0 0 14px rgba(11,24,32,0.5))' } as object,
  moves: { transition: 'transform 560ms cubic-bezier(0.16, 1, 0.3, 1)' } as object,
  window: { borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden' },
});
