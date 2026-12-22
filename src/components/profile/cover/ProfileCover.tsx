// The cover of your profile. On a phone everything is under the picture, in the order
// you would want it. With room, it is laid out as a magazine is: them in the middle,
// who you are on the left, and what you have done on the right.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { SURFACE } from '../../../constants/colors';
import type { CoverStar } from '../../../hooks/useCoverStar';
import { useScreenFocused } from '../../../hooks/useScreenFocused';
import { crownAt, titleSpot } from '../../../lib/profile/star';
import { Bench } from './Bench';
import { StarPicker } from './StarPicker';
import { StarStage, type Depth } from './StarStage';

const isWeb = Platform.OS === 'web';
/** Wide enough for something on each side of them. */
export const WIDE = 900;
/** How much of the picture goes on below their collar, into the dark. */
const UNDER = 64;
/** Long enough to nearly tell who it is. */
const SHAPE_MS = 1900;

export function ProfileCover({
  cover,
  title,
  width,
  top,
  scroll,
  left,
  right,
}: {
  cover: CoverStar;
  title: string;
  width: number;
  /** How much of the top belongs to the phone, or to the bar across the page. */
  top: number;
  scroll: Depth['scroll'];
  /** Who you are. */
  left: ReactNode;
  /** What you have done. */
  right: ReactNode;
}) {
  const still = useReducedMotion();
  const focused = useScreenFocused();
  const [searching, setSearching] = useState(false);
  const { star, bench, ready, choose } = cover;

  const wide = width >= WIDE;
  const tablet = !wide && width >= 600;
  /** From the top of their head to their collar. */
  const tall = wide ? 436 : tablet ? 440 : Math.min(380, Math.max(290, width * 0.92));
  const inset = wide ? 40 : 20;
  const largest = wide ? 240 : tablet ? 170 : 118;
  const spot = useMemo(
    () =>
      titleSpot(title, {
        width: width - inset * 2 - 8,
        top: top + (wide ? 18 : 10),
        largest,
        worth: wide ? 1.7 : 1.15,
      }),
    [title, width, inset, top, wide, largest],
  );
  const collar = Math.round(crownAt(spot) + tall);
  const height = collar + UNDER;

  // Nobody yet: somebody else's shape every couple of seconds.
  const [turn, setTurn] = useState(0);
  const guessing = ready && !star && !still && focused && !searching;
  useEffect(() => {
    if (!guessing) return;
    const timer = setInterval(() => setTurn((n) => n + 1), SHAPE_MS);
    return () => clearInterval(timer);
  }, [guessing]);
  const hint = ready && !star ? bench[turn % bench.length]?.id : null;

  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const depth = useMemo(() => ({ x, y, scroll }), [x, y, scroll]);
  const look = useCallback(
    (to: { x: number; y: number }) => {
      /* eslint-disable react-hooks/immutability -- a shared value is written by
         assigning to it, and this is the one place the pointer moves them */
      x.value = withTiming(to.x, { duration: 420 });
      y.value = withTiming(to.y, { duration: 420 });
      /* eslint-enable react-hooks/immutability */
    },
    [x, y],
  );
  const pointer =
    isWeb && wide && !still
      ? {
          onPointerMove: (e: { nativeEvent: { clientX?: number; clientY?: number } }) =>
            look({
              x: ((e.nativeEvent.clientX ?? 0) / width) * 2 - 1,
              y: ((e.nativeEvent.clientY ?? 0) / height) * 2 - 1,
            }),
          onPointerLeave: () => look({ x: 0, y: 0 }),
        }
      : null;

  return (
    <View style={styles.cover} {...pointer}>
      <StarStage
        star={ready ? star : null}
        shapes={ready ? bench : []}
        turn={turn}
        title={title}
        spot={spot}
        width={width}
        height={height}
        floor={wide ? 150 : 124}
        collar={collar}
        flush={!wide && !tablet}
        still={still}
        depth={depth}
      />
      {wide ? (
        <View
          style={[styles.sides, { top: spot.foot, height: height - spot.foot - 40, paddingHorizontal: Math.max(48, (width - 1240) / 2) }]} // prettier-ignore
          pointerEvents="box-none"
        >
          <View style={styles.side}>{left}</View>
          <View style={[styles.side, styles.end]}>{right}</View>
        </View>
      ) : (
        <View style={[styles.under, { paddingHorizontal: inset, marginTop: 6 - UNDER }]}>
          {left}
          {right}
        </View>
      )}
      <View style={wide ? styles.benchWide : styles.bench}>
        <Bench
          stars={bench}
          star={star}
          hint={hint}
          size={wide ? 72 : 60}
          inset={inset}
          width={width}
          still={still}
          onPick={choose}
          onSearch={() => setSearching(true)}
        />
      </View>
      <StarPicker
        visible={searching}
        onClose={() => setSearching(false)}
        onPick={(s) => {
          setSearching(false);
          choose(s);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { width: '100%', backgroundColor: SURFACE.ink, paddingBottom: 52 },
  sides: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  side: { width: 290 },
  // A long name, and Save beside it.
  end: { width: 350, alignItems: 'flex-end' },
  under: { gap: 18 },
  bench: { marginTop: 16 },
  benchWide: { marginTop: -46 },
});
