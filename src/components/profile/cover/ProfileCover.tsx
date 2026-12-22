// The cover of your profile: one painting, and your name in it. On a phone they fill the
// screen. With room, they stand at the left of it and look at your name.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { COLORS } from '../../../constants/colors';
import type { CoverStar } from '../../../hooks/useCoverStar';
import { useCoverShade } from '../../../hooks/useCoverShade';
import { useScreenFocused } from '../../../hooks/useScreenFocused';
import { crownAt, deepOf, groundOf, starSpot, titleSpot, wordsOn } from '../../../lib/profile/star';
import { PAPER_SHEET_RADIUS } from '../../ui/PaperSheet';
import { Bench } from './Bench';
import { StarPicker } from './StarPicker';
import { StarStage, type Depth } from './StarStage';

const isWeb = Platform.OS === 'web';
/** Wide enough for two columns under it. */
export const WIDE = 900;
/** Wide enough for your name to be next to them. */
export const BESIDE = 600;
/** How far across a painting most faces are, for the height of the head. */
const FACE = 0.79;
/** Long enough to nearly tell who it is. */
const SHAPE_MS = 1900;

export function ProfileCover({
  cover,
  title,
  width,
  top,
  scroll,
  credit,
}: {
  cover: CoverStar;
  title: string;
  width: number;
  /** How much of the top belongs to the phone, or to the bar across the page. */
  top: number;
  scroll: Depth['scroll'];
  /** Who that is, where there is room for it. */
  credit: (color: string) => ReactNode;
}) {
  const still = useReducedMotion();
  const focused = useScreenFocused();
  const { star, bench, ready } = cover;

  const beside = width >= BESIDE;
  const wide = width >= WIDE;
  const { spot, start, crown, tall, height } = useMemo(() => {
    if (!beside) {
      const at = { width: width - 40, top: top + 8, largest: width * 0.38, worth: 1.15 };
      const name = titleSpot(title, at);
      const head = crownAt(name);
      // Nearly all of them fit in a little more than that, so the page under them stays put.
      const shown = width * 1.2;
      const foot = star
        ? starSpot(star.id, { width, crown: head, tall: shown, fill: true }).foot
        : 0;
      return { spot: name, start: null, crown: head, tall: shown, height: Math.round(Math.max(head + width * 1.25, foot)) + PAPER_SHEET_RADIUS }; // prettier-ignore
    }
    const head = Math.min(720, Math.max(400, width * 0.4));
    const from = Math.round(head * FACE);
    const crownY = top + (wide ? 14 : 6);
    const name = titleSpot(title, {
      width: width - from - (wide ? 56 : 28),
      top: 0,
      largest: head * 0.64,
      worth: 1.5,
    });
    // The name, who it is and the line-up are one block, in the middle of the height.
    const under = wide ? 158 : 138;
    const down = Math.round(crownY + (head - name.foot - under) / 2);
    const moved = { ...name, y: name.y + down, base: name.base + down, foot: name.foot + down };
    return { spot: moved, start: from, crown: crownY, tall: head, height: Math.round(crownY + head * 0.985) + PAPER_SHEET_RADIUS }; // prettier-ignore
  }, [title, width, top, beside, wide, star]);

  // Nobody yet: somebody else's shape every couple of seconds.
  const [turn, setTurn] = useState(0);
  const guessing = ready && !star && !still && focused;
  useEffect(() => {
    if (!guessing) return;
    const timer = setInterval(() => setTurn((n) => n + 1), SHAPE_MS);
    return () => clearInterval(timer);
  }, [guessing]);
  const hint = ready && !star ? (bench[turn % bench.length]?.id ?? null) : null;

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

  const ground = groundOf(star?.id ?? hint ?? undefined);
  const color = wordsOn(ground);
  useCoverShade(deepOf(ground));
  return (
    <View style={styles.cover} {...pointer}>
      <StarStage
        star={ready ? star : null}
        shapes={ready ? bench : []}
        turn={turn}
        title={title}
        spot={spot}
        beside={start}
        width={width}
        height={height}
        crown={crown}
        tall={tall}
        bar={top}
        still={still}
        depth={depth}
      />
      {start === null ? null : (
        <View
          style={[styles.beside, { left: start, top: spot.foot + 14 }]}
          pointerEvents="box-none"
        >
          <View style={styles.credit}>{credit(color)}</View>
          <LineUp
            cover={cover}
            hint={hint}
            size={wide ? 68 : 58}
            inset={4}
            width={width - start}
            color={color}
          />
        </View>
      )}
    </View>
  );
}

/** Who else it could be. On a phone it is under the picture, on the paper. */
export function LineUp({
  cover,
  hint = null,
  size = 60,
  inset,
  width,
  color = COLORS.deepNavy,
}: {
  cover: CoverStar;
  hint?: string | null;
  size?: number;
  inset: number;
  width: number;
  color?: string;
}) {
  const still = useReducedMotion();
  const [searching, setSearching] = useState(false);
  return (
    <>
      <Bench
        stars={cover.bench}
        star={cover.star}
        hint={hint}
        size={size}
        inset={inset}
        width={width}
        color={color}
        still={still}
        onPick={cover.choose}
        onSearch={() => setSearching(true)}
      />
      <StarPicker
        visible={searching}
        onClose={() => setSearching(false)}
        onPick={(s) => {
          setSearching(false);
          cover.choose(s);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  cover: { width: '100%' },
  beside: { position: 'absolute', right: 0, gap: 4 },
  credit: { alignItems: 'flex-start' },
});
