// A seat nobody has taken: the shape of somebody, in the dark. It keeps changing
// its mind about who, which is the whole invitation. While the dice are rolling
// the lights are on and it goes past far too fast to read.
import { memo, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier, FadeIn } from 'react-native-reanimated';
import type { Box } from '../../lib/game/packetLayout';
import { figureUrl } from '../../lib/game/figures';

const IDLE_MS = 1700;
const REEL_MS = 80;
const EXPO = cubicBezier(0.16, 1, 0.3, 1);

/** The one to fill next breathes. */
const BREATHE = {
  from: { opacity: 0.72, transform: [{ scale: 1 }] },
  to: { opacity: 1, transform: [{ scale: 1.025 }] },
};

export const Ghost = memo(function Ghost({
  at,
  z,
  people,
  first,
  next,
  rolling,
  mirror,
  still,
}: {
  at: Box;
  z: number;
  /** Ids of cut-out figures to take the shape of. */
  people: string[];
  /** Which of them to start on, so that two seats are not the same person. */
  first: number;
  next: boolean;
  rolling: boolean;
  mirror: boolean;
  still: boolean;
}) {
  const [turn, setTurn] = useState(0);
  const moving = !still && (rolling || next);
  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => setTurn((n) => n + 1), rolling ? REEL_MS : IDLE_MS);
    return () => clearInterval(timer);
  }, [moving, rolling]);
  const who = people[(first + turn) % people.length];

  return (
    <Animated.View
      pointerEvents="none"
      entering={still ? undefined : FadeIn.duration(420)}
      style={[
        styles.at,
        { zIndex: z, width: at.w, height: at.h, transform: [{ translateX: at.x }, { translateY: at.y }] }, // prettier-ignore
        {
          transitionProperty: ['transform', 'width', 'height'],
          transitionDuration: still ? 0 : 520,
          transitionTimingFunction: EXPO,
        } as object,
      ]}
    >
      <Animated.View
        style={[
          styles.fill,
          next && !rolling && !still
            ? ({
                animationName: BREATHE,
                animationDuration: 1500,
                animationIterationCount: 'infinite',
                animationDirection: 'alternate',
                animationTimingFunction: 'ease-in-out',
              } as object)
            : null,
        ]}
      >
        <Image
          source={figureUrl(who, 160)}
          style={[styles.fill, mirror && styles.mirror]}
          contentFit="contain"
          contentPosition="bottom"
          tintColor={rolling ? undefined : next ? NEXT : OPEN}
          transition={rolling || still ? 0 : 320}
          accessible={false}
        />
      </Animated.View>
    </Animated.View>
  );
});

const NEXT = '#2b5666';
const OPEN = '#173240';

const styles = StyleSheet.create({
  at: { position: 'absolute', left: 0, top: 0, transformOrigin: 'bottom' },
  fill: { width: '100%', height: '100%', transformOrigin: 'bottom' },
  mirror: { transform: [{ scaleX: -1 }] },
});
