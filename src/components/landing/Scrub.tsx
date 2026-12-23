// A stage that stays where it is while you scroll, and everything on it moved by the scroll
// and by nothing else: stop, and it stops, go back and it goes back. The browser does the
// moving where it knows how (a view timeline, off the main thread where it can), and where it
// does not the same animations are held still and wound on by hand. With Reduce Motion nothing
// is pinned: each part of it is a picture, one under the other. Web only.
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  drawnOf,
  unrolled,
  framesOf,
  bloomed,
  isGone,
  poseAt,
  transformOf,
  type Key,
} from '../../lib/landing/scroll';

type Animated = Animation & { currentTime: number | null };
interface Reel {
  /** How many screens it goes on for. */
  screens: number;
  /** Not moving: a picture of it, this far in. */
  held: number | null;
  /** Hands an animation to the scroll, and gives back how to let it go. */
  play: (el: HTMLElement, frames: Keyframe[]) => () => void;
}
const ReelContext = createContext<Reel | null>(null);

/** Stands for the whole length of it, wound by hand. */
const WHOLE = 1000;

interface TimelineWindow {
  ViewTimeline?: new (o: { subject: Element; axis: 'block' }) => AnimationTimeline;
}
type Range = 'contain' | 'cover';

/** One scroll listener for everything on one stage. */
function winder(subject: Element, range: Range, far: number | null) {
  const all = new Set<Animated>();
  let asked = 0;
  const wind = () => {
    asked = 0;
    const { top, height } = subject.getBoundingClientRect();
    const seen = window.innerHeight;
    const at =
      range === 'contain'
        ? -top / Math.max(1, far ?? height - seen)
        : (seen - top) / (height + seen);
    const time = Math.min(1, Math.max(0, at)) * WHOLE;
    all.forEach((one) => (one.currentTime = time));
  };
  const ask = () => {
    if (!asked) asked = requestAnimationFrame(wind);
  };
  return (one: Animated) => {
    if (all.size === 0) {
      window.addEventListener('scroll', ask, { passive: true });
      window.addEventListener('resize', ask);
    }
    all.add(one);
    ask();
    return () => {
      all.delete(one);
      if (all.size > 0) return;
      window.removeEventListener('scroll', ask);
      window.removeEventListener('resize', ask);
    };
  };
}

function useReel(
  subject: RefObject<View | null>,
  range: Range,
  screens: number,
  held: number | null,
  /** How far it goes on for, if that is not until the end of it. */
  far: number | null = null,
): Reel {
  const made = useRef<{ timeline: AnimationTimeline | null; add: ReturnType<typeof winder> }>(null);
  return useMemo(
    () => ({
      screens,
      held,
      play: (el, frames) => {
        // RNW renders View as a DOM element at runtime.
        const of = subject.current as unknown as Element | null;
        if (!of || typeof el.animate !== 'function') return () => {};
        const { ViewTimeline } = window as TimelineWindow;
        made.current ??= {
          timeline: ViewTimeline ? new ViewTimeline({ subject: of, axis: 'block' }) : null,
          add: winder(of, range, far),
        };
        const { timeline, add } = made.current;
        if (timeline) {
          const own = el.animate(frames, {
            fill: 'both',
            timeline,
            rangeStart: `${range} 0%`,
            rangeEnd: far === null ? `${range} 100%` : `${range} ${far}px`,
          } as KeyframeAnimationOptions);
          return () => own.cancel();
        }
        const own = el.animate(frames, { fill: 'both', duration: WHOLE }) as Animated;
        own.pause();
        const drop = add(own);
        return () => {
          drop();
          own.cancel();
        };
      },
    }),
    [subject, range, screens, held, far],
  );
}

/** What is in it stays on the screen for this many screens of scrolling. */
export function Pinned({
  screens,
  height,
  stops,
  still,
  style,
  children,
}: {
  screens: number;
  /** Of the screen, with the browser's bars showing. */
  height: number;
  /** Where it is worth a picture, for when it cannot move. */
  stops: number[];
  still: boolean;
  style?: StyleProp<ViewStyle>;
  /** Told how far in it is held, or null when it moves. */
  children: (held: number | null) => ReactNode;
}) {
  const track = useRef<View>(null);
  const reel = useReel(track, 'contain', screens, null);
  if (still) {
    return (
      <View>
        {stops.map((at) => (
          <ReelContext.Provider key={at} value={{ ...reel, held: at }}>
            <View style={[styles.held, { height }, style]}>{children(at)}</View>
          </ReelContext.Provider>
        ))}
      </View>
    );
  }
  return (
    <ReelContext.Provider value={reel}>
      <View
        ref={track}
        style={{ height: `calc(100lvh + ${Math.round(screens * height)}px)` } as object}
      >
        <View style={[styles.stage, style]}>{children(null)}</View>
      </View>
    </ReelContext.Provider>
  );
}

/**
 * The top of it stops at the top of the screen until there has been this much scrolling, which
 * is from 0 to 1 for whatever moves in it. Then it goes on up the page, however long it is.
 */
export function Halted({ far, children }: { far: number; children: ReactNode }) {
  const track = useRef<View>(null);
  const reel = useReel(track, 'contain', 1, null, far);
  return (
    <ReelContext.Provider value={reel}>
      <View ref={track}>
        <View style={styles.halted}>{children}</View>
        {/* It comes up over what has stopped, so it must not be in the way of anybody's finger. */}
        <View pointerEvents="none" style={{ height: far }} />
      </View>
    </ReelContext.Provider>
  );
}

/** Not pinned: what is in it moves as it goes by, from the bottom of the screen to the top. */
export function Passing({
  still,
  rest = 0.66,
  style,
  children,
}: {
  still: boolean;
  /** How far by it is in the picture there is of it when nothing moves. */
  rest?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const track = useRef<View>(null);
  // From 0, when the top of it shows, to 1, when the last of it has gone.
  const reel = useReel(track, 'cover', 1, still ? rest : null);
  return (
    <ReelContext.Provider value={reel}>
      <View ref={track} style={style}>
        {children}
      </View>
    </ReelContext.Provider>
  );
}

/** Something on the stage. */
export function Move({
  keys,
  style,
  children,
  pointerEvents = 'box-none',
}: {
  keys: Key[];
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  pointerEvents?: 'none' | 'box-none' | 'auto';
}) {
  const reel = useContext(ReelContext);
  if (!reel) throw new Error('Move is for something on a stage: put it in Pinned or Passing.');
  const el = useRef<View>(null);
  const { screens, held, play } = reel;
  // They are worked out again with every render, and are nearly always the same.
  const said = JSON.stringify(keys);
  useEffect(() => {
    const own = el.current as unknown as HTMLElement | null;
    if (!own || held !== null) return;
    const { move, seen } = framesOf(JSON.parse(said) as Key[], screens);
    const stop = [play(own, move as unknown as Keyframe[])];
    if (seen) stop.push(play(own, seen as unknown as Keyframe[]));
    return () => stop.forEach((s) => s());
  }, [said, screens, held, play]);
  // Before the first frame, and where it is held.
  const pose = poseAt(keys, held ?? 0);
  if (held !== null && isGone(pose)) return null;
  return (
    <View
      ref={el}
      pointerEvents={pointerEvents}
      style={[
        style,
        { opacity: pose.o, transform: transformOf(pose), willChange: 'transform' } as object,
        isGone(pose) && styles.hidden,
      ]}
    >
      {children}
    </View>
  );
}

/**
 * Lines in a drawing, drawn from one end to the other. Every path in it has to say that it is
 * one long (`pathLength`). Or not drawn at all, and only faded up.
 */
export function Draw({
  span,
  fade,
  children,
}: {
  span: [from: number, to: number] | null;
  fade: Key[] | null;
  children: ReactNode;
}) {
  const reel = useContext(ReelContext);
  if (!reel) throw new Error('Draw is for something on a stage: put it in Pinned or Passing.');
  const el = useRef<SVGGElement>(null);
  const { screens, held, play } = reel;
  const said = JSON.stringify([span, fade]);
  useEffect(() => {
    const own = el.current as unknown as HTMLElement | null;
    if (!own || held !== null) return;
    const [line, light] = JSON.parse(said) as [[number, number] | null, Key[] | null];
    const frames = line
      ? drawnOf(line, screens)
      : framesOf(light ?? [], screens).move.map(({ offset, opacity }) => ({ offset, opacity }));
    return play(own, frames as unknown as Keyframe[]);
  }, [said, screens, held, play]);
  const done = span ? Math.min(1, Math.max(0, ((held ?? 0) - span[0]) / (span[1] - span[0]))) : 1;
  return (
    <g
      ref={el}
      strokeDasharray={span ? '1 2' : undefined}
      strokeDashoffset={span ? 1 - done : undefined}
      opacity={fade ? poseAt(fade, held ?? 0).o : undefined}
    >
      {children}
    </g>
  );
}

/** A drawing that is uncovered from here outwards, all the way round. */
export function Bloom({
  from: [x, y],
  reach,
  span,
  style,
  children,
}: {
  from: [x: number, y: number];
  reach: number;
  span: [from: number, to: number];
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reel = useContext(ReelContext);
  if (!reel) throw new Error('Bloom is for something on a stage: put it in Pinned or Passing.');
  const el = useRef<View>(null);
  const { screens, held, play } = reel;
  const [start, end] = span;
  useEffect(() => {
    const own = el.current as unknown as HTMLElement | null;
    if (!own || held !== null) return;
    return play(own, bloomed([x, y], reach, [start, end], screens) as unknown as Keyframe[]);
  }, [x, y, reach, start, end, screens, held, play]);
  return (
    <View
      ref={el}
      pointerEvents="none"
      style={[style, held === null && ({ clipPath: `circle(0px at ${x}px ${y}px)` } as object)]}
    >
      {children}
    </View>
  );
}

/** A drawing that is uncovered from the top down, at the speed the page goes by. */
export function Unroll({
  span: [from, to],
  style,
  children,
}: {
  span: [from: number, to: number];
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reel = useContext(ReelContext);
  if (!reel) throw new Error('Unroll is for something on a stage: put it in Pinned or Passing.');
  const el = useRef<View>(null);
  const { screens, held, play } = reel;
  useEffect(() => {
    const own = el.current as unknown as HTMLElement | null;
    if (!own || held !== null) return;
    return play(own, unrolled([from, to], screens) as unknown as Keyframe[]);
  }, [from, to, screens, held, play]);
  return (
    <View ref={el} pointerEvents="none" style={style}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { position: 'sticky', top: 0, height: '100lvh', overflow: 'hidden' } as object,
  halted: { position: 'sticky', top: 0 } as object,
  held: { overflow: 'hidden' },
  hidden: { visibility: 'hidden' } as object,
});
