// Two people in the light of a fight: each side of the line is the colour that one was
// painted on, and it runs out into the dark before it gets to any edge.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { lightsFor } from '../../lib/debate/light';
import type { LitPair as Placed } from '../../lib/debate/litPair';
import type { MatchupSide } from '../../lib/home/matchupVote';
import { groundOf } from '../../lib/profile/star';
import { faceUri } from '../film/faceUri';
import { boxStyle } from '../game/packet/GuessField';
import { ink, lamp } from '../landing/light';
import { wornOf } from './worn';

const SETTLE = cubicBezier(0.16, 1, 0.3, 1);
const walkOn = (from: number) => ({
  from: { opacity: 0, transform: [{ translateX: from }] },
  to: { opacity: 1, transform: [{ translateX: 0 }] },
});
/** As steep as the line in the VS. */
const LEAN = 0.26;

export function LitPair({
  a,
  b,
  pair: { heads, eyes, spots },
  width,
  height,
  lean = false,
  keen = null,
  apart = false,
  enter = false,
  children,
}: {
  a: string;
  b: string;
  pair: Placed;
  width: number;
  height: number;
  /** Closer, for somebody pointing at them. */
  lean?: boolean;
  /** Which one of them is being pointed at. */
  keen?: MatchupSide | null;
  /** On their way off. */
  apart?: boolean;
  /** They walk on, rather than having been there. */
  enter?: boolean;
  /** Behind their heads and in front of the light. */
  children?: ReactNode;
}) {
  const lights = lightsFor(groundOf(a), groundOf(b));
  const head = heads[1];
  const at = `${width / 2}px ${eyes + head * 0.1}px`;
  const reach = `${width / 2}px ${Math.min(height - eyes, eyes + head * 0.1)}px`;
  const [high, low] = [width / 2 + eyes * LEAN, width / 2 - (height - eyes) * LEAN];
  const cuts = [
    `polygon(0 0, ${high}px 0, ${low}px 100%, 0 100%)`,
    `polygon(${high}px 0, 100% 0, 100% 100%, ${low}px 100%)`,
  ];
  const floor = Math.round(((eyes + head * 0.72) / height) * 100);
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, spots.some((s) => s.y < 0) && styles.tall]}
    >
      {lights.map((light, i) => (
        <View
          key={i}
          style={[
            StyleSheet.absoluteFill,
            styles.light,
            {
              backgroundImage: lamp(at, reach, light),
              clipPath: cuts[i],
              opacity: apart ? 0.4 : lean || keen === (i ? 'b' : 'a') ? 1 : 0.88,
            } as object,
          ]}
        />
      ))}
      {children}
      {[a, b].map((id, i) => {
        const spot = spots[i];
        const out = i === 0 ? -1 : 1;
        const near = lean || keen === (i ? 'b' : 'a');
        const move = apart ? out * width * 0.4 : near ? -out * head * 0.05 : 0;
        return (
          <Animated.View
            key={id}
            style={[
              styles.at,
              boxStyle(spot),
              enter
                ? ({
                    animationName: walkOn(out * width * 0.4),
                    animationDuration: 620,
                    animationTimingFunction: SETTLE,
                    animationFillMode: 'backwards',
                  } as object)
                : null,
            ]}
          >
            <View
              style={[
                StyleSheet.absoluteFill,
                styles.move,
                { transform: [{ translateX: move }], opacity: apart ? 0 : 1 },
              ]}
            >
              <Image
                source={{ uri: faceUri(id, spot.w) }}
                contentFit="fill"
                style={[StyleSheet.absoluteFill, spot.flip && styles.flip, wornOf(spot)]}
                accessible={false}
              />
            </View>
          </Animated.View>
        );
      })}
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundImage: `linear-gradient(to bottom, ${ink(0)} ${floor}%, ${ink(0.72)} ${Math.round(floor + (100 - floor) * 0.6)}%, ${ink(1)})`,
          } as object,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  light: { transition: 'opacity 260ms ease' } as object,
  move: {
    transition: 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease',
    filter: 'drop-shadow(0 0 14px rgba(11,24,32,0.5))',
  } as object,
  /** Ears that go up out of it. They fade, or they would be cut off. */
  tall: { maskImage: 'linear-gradient(to bottom, transparent, #000 22%)' } as object,
  flip: { transform: [{ scaleX: -1 }] },
});
