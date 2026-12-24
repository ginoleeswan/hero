// A stage that stays where it is while you scroll, and everything on it moved by the scroll
// and by nothing else: stop, and it stops, go back and it goes back. The browser does the
// moving where it knows how (a view timeline, off the main thread where it can), and where it
// does not the same animations are held still and wound on by hand. With Reduce Motion nothing
// is pinned: each part of it is a picture, one under the other. Web only.
//
// Under a finger only `Pinned` is any of that. The rest is the same moves by the clock, once
// somebody has got to them, and nothing stops (lib/landing/clock): a phone scrolls ahead of
// whatever a page moves, and anything going against the scroll shakes.
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { playerOf, type Cue, type Player } from '../../lib/landing/clock';
import { partAt, partsOf, type Parts } from '../../lib/landing/parts';
import {
  drawnOf,
  framesOf,
  isGone,
  poseAt,
  transformOf,
  uncovered,
  upTo,
  type Key,
  type Pose,
} from '../../lib/landing/scroll';

type Animated = Animation & { currentTime: number | null };
interface Reel {
  /** How many screens it goes on for. */
  screens: number;
  /** Not moving: a picture of it, this far in. */
  held: number | null;
  /** By the clock, so there is an end to it. */
  timed?: boolean;
  /** Hands an animation to the scroll, and gives back how to let it go. */
  play: (el: HTMLElement, frames: Keyframe[]) => () => void;
}
/** Which part of the story it is, or the one it is a picture of. */
const PartContext = createContext<Parts | number>(0);
const ReelContext = createContext<Reel | null>(null);

/** Stands for the whole length of it, wound by hand. */
const WHOLE = 1000;

interface TimelineWindow {
  ViewTimeline?: new (o: { subject: Element; axis: 'block' }) => AnimationTimeline;
}
type Range = 'contain' | 'cover';

/** How long it takes to be most of the way to where the page has got to, in milliseconds. */
const CATCHES_UP = 70;

/**
 * One scroll listener for everything on one stage. The page only says where it has got to every
 * so often, and not as evenly as it moves, so this catches up with it and does not jump.
 */
function winder(subject: Element, range: Range, far: number | null) {
  const all = new Set<Animated>();
  let asked = 0;
  let now: number | null = null;
  let before = 0;
  const wind = (t: number) => {
    asked = 0;
    const { top, height } = subject.getBoundingClientRect();
    const seen = window.innerHeight;
    const at =
      range === 'contain'
        ? -top / Math.max(1, far ?? height - seen)
        : (seen - top) / (height + seen);
    const there = Math.min(1, Math.max(0, at)) * WHOLE;
    const since = Math.min(64, before ? t - before : 16);
    const next: number = now === null ? there : now + (there - now) * (1 - Math.exp(-since / CATCHES_UP)); // prettier-ignore
    const done = Math.abs(there - next) < 0.05;
    now = done ? there : next;
    before = done ? 0 : t;
    all.forEach((one) => (one.currentTime = now));
    if (!done) ask();
  };
  function ask() {
    if (!asked) asked = requestAnimationFrame(wind);
  }
  return (one: Animated) => {
    if (all.size === 0) {
      window.addEventListener('scroll', ask, { passive: true });
      window.addEventListener('resize', ask);
    }
    all.add(one);
    if (now !== null) one.currentTime = now;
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

/** Whether there is a finger on it. Nobody knows until the page is on something. */
const FINGER = '(pointer: coarse)';
const useFinger = () =>
  useSyncExternalStore(
    (then) => {
      const asked = window.matchMedia?.(FINGER);
      asked?.addEventListener?.('change', then);
      return () => asked?.removeEventListener?.('change', then);
    },
    () => window.matchMedia?.(FINGER).matches === true,
    () => false,
  );

/** The same, by the clock. */
function useClock(
  subject: RefObject<View | null>,
  screens: number,
  held: number | null,
  { long, at, back }: Cue,
): Reel {
  const made = useRef<{ player: Player; of: number } | null>(null);
  return useMemo(
    () => ({
      screens,
      held,
      timed: true,
      play: (el, frames) => {
        const of = subject.current as unknown as Element | null;
        if (!of || typeof el.animate !== 'function') return () => {};
        made.current ??= { player: playerOf(of, { long, at, back }), of: 0 };
        const mine = made.current;
        mine.of++;
        const drop = mine.player.add(el.animate(frames, { fill: 'both', duration: long }));
        return () => {
          drop();
          if (--mine.of > 0) return;
          mine.player.stop();
          if (made.current === mine) made.current = null;
        };
      },
    }),
    [subject, screens, held, long, at, back],
  );
}

/** What is in it stays on the screen for this many screens of scrolling. */
export function Pinned({
  screens,
  height,
  stops,
  starts,
  still,
  style,
  children,
}: {
  screens: number;
  /** Of the screen, with the browser's bars showing. */
  height: number;
  /** Where it is worth a picture, for when it cannot move. */
  stops: number[];
  /** When each part of it starts, for whatever is only there for one of them (`While`). */
  starts: number[];
  still: boolean;
  style?: StyleProp<ViewStyle>;
  /** Told how far in it is held, or null when it moves. */
  children: (held: number | null) => ReactNode;
}) {
  const track = useRef<View>(null);
  const reel = useReel(track, 'contain', screens, null);
  const [parts] = useState(partsOf);
  const marks = useRef<(View | null)[]>([]);
  useEffect(() => {
    if (still || typeof IntersectionObserver === 'undefined') return;
    const eye = new IntersectionObserver(
      (seen) => {
        for (const { target, isIntersecting } of seen) {
          const part = marks.current.indexOf(target as unknown as View);
          if (part >= 0) parts.see(part, isIntersecting);
        }
      },
      // A line along the top of the screen.
      { rootMargin: '0px 0px -99% 0px' },
    );
    marks.current.forEach((mark) => mark && eye.observe(mark as unknown as Element));
    return () => eye.disconnect();
  }, [still, parts, starts, height]);
  if (still) {
    return (
      <View>
        {stops.map((at) => (
          <ReelContext.Provider key={at} value={{ ...reel, held: at }}>
            <PartContext.Provider value={partAt(starts, at)}>
              <View style={[styles.held, { height }, style]}>{children(at)}</View>
            </PartContext.Provider>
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
        {starts.map((from, i) => (
          <View
            key={from}
            ref={(mark) => {
              marks.current[i] = mark;
            }}
            pointerEvents="none"
            style={[
              styles.mark,
              {
                top: Math.round(from * height),
                // The last of them is all the rest of it.
                height: Math.round(((starts[i + 1] ?? screens + 2) - from) * height),
              },
            ]}
          />
        ))}
        <PartContext.Provider value={parts}>
          <View style={styles.stage}>
            <View style={[styles.onStage, style]}>{children(null)}</View>
          </View>
        </PartContext.Provider>
      </View>
    </ReelContext.Provider>
  );
}

/**
 * The top of it stops at the top of the screen until there has been this much scrolling, which
 * is from 0 to 1 for whatever moves in it. Then it goes on up the page, however long it is.
 * Under a finger it does not stop, and all of it happens on its cue.
 */
export function Halted({ far, cue, children }: { far: number; cue: Cue; children: ReactNode }) {
  const track = useRef<View>(null);
  const finger = useFinger();
  const wound = useReel(track, 'contain', 1, null, far);
  const timed = useClock(track, 1, null, cue);
  if (finger) {
    return (
      <ReelContext.Provider value={timed}>
        <View ref={track}>{children}</View>
      </ReelContext.Provider>
    );
  }
  return (
    <ReelContext.Provider value={wound}>
      <View ref={track}>
        <View style={styles.halted}>{children}</View>
        {/* It comes up over what has stopped, so it must not be in the way of anybody's finger. */}
        <View pointerEvents="none" style={{ height: far }} />
      </View>
    </ReelContext.Provider>
  );
}

/** How long it would take to go all the way by, by the clock. */
const BY = 2300;
/** It starts with this much of the screen under the top of it. */
const COMES = 0.82;

/**
 * Not pinned: what is in it moves as it goes by, from the bottom of the screen to the top. Under
 * a finger, or where the browser would need the page's help with that, it only comes in.
 */
export function Passing({
  still,
  rest = 0.66,
  opens = false,
  style,
  children,
}: {
  still: boolean;
  /** How far by it is in the picture there is of it when nothing moves, and where it ends. */
  rest?: number;
  /** It is what the page opens on, so there is nothing for it to come in from. */
  opens?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const track = useRef<View>(null);
  // From 0, when the top of it shows, to 1, when the last of it has gone.
  const finger = useFinger();
  const byItself = typeof window !== 'undefined' && !('ViewTimeline' in window);
  const clocked = finger || byItself;
  const wound = useReel(track, 'cover', 1, still ? rest : null);
  const timed = useClock(track, rest, still || opens ? rest : null, { long: BY * rest, at: COMES });
  return (
    <ReelContext.Provider value={clocked ? timed : wound}>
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
  const { screens, held, play, timed = false } = reel;
  // They are worked out again with every render, and are nearly always the same.
  const said = JSON.stringify(keys);
  useEffect(() => {
    const own = el.current as unknown as HTMLElement | null;
    if (!own || held !== null) return;
    const all = JSON.parse(said) as Key[];
    const { move, seen } = framesOf(timed ? upTo(all, screens) : all, screens);
    const stop = [play(own, move as unknown as Keyframe[])];
    if (seen) stop.push(play(own, seen as unknown as Keyframe[]));
    return () => stop.forEach((s) => s());
  }, [said, screens, held, play, timed]);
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

const never = () => () => {};
function usePart(): number {
  const parts = useContext(PartContext);
  const held = typeof parts === 'number';
  return useSyncExternalStore(held ? never : parts.watch, held ? () => parts : parts.now, () =>
    held ? parts : 0,
  );
}

type Off = Partial<Pick<Pose, 'x' | 'y' | 's'>>;
const placed = ({ x = 0, y = 0, s = 1 }: Off) => `translate3d(${x}px, ${y}px, 0px) scale(${s})`;
/** What was there is nearly gone before what is next comes: they are in the same place. */
const GOES = 170;
const COMES_AFTER = 110;
const LANDS = 'cubic-bezier(0.16, 1, 0.3, 1)';

/**
 * On the stage for one part of the story and not for the rest of it. It comes and goes by the
 * clock and not by the scroll, so that it is all there wherever somebody stops, however fast
 * they got there, and it cannot shake under a thumb.
 */
export function While({
  part,
  until = part,
  from = { y: 26 },
  to = { y: -22 },
  after = 0,
  over = 420,
  drawn = false,
  style,
  pointerEvents = 'box-none',
  children,
}: {
  part: number;
  until?: number;
  /** Where it comes in from, and where it goes. The other way about if they turn round. */
  from?: Off;
  to?: Off;
  /** Behind the first of them, in milliseconds, and how long it takes. */
  after?: number;
  over?: number;
  /** A big picture and nothing to press: kept painted, so that it is there the moment it is wanted. */
  drawn?: boolean;
  style?: StyleProp<ViewStyle>;
  pointerEvents?: 'none' | 'box-none';
  children?: ReactNode;
}) {
  const now = usePart();
  const held = typeof useContext(PartContext) === 'number';
  const on = now >= part && now <= until;
  if (held) return on ? <View style={style}>{children}</View> : null;
  return (
    <View
      pointerEvents={on ? pointerEvents : 'none'}
      style={[
        style,
        {
          opacity: on ? 1 : 0,
          visibility: on || drawn ? 'visible' : 'hidden',
          transform: placed(on ? {} : now < part ? from : to),
          transitionProperty: 'opacity, transform, visibility',
          transitionDuration: `${on ? over : GOES}ms`,
          transitionDelay: `${on ? COMES_AFTER + after : 0}ms`,
          transitionTimingFunction: on ? LANDS : 'ease-out',
          willChange: 'transform, opacity',
        } as object,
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

/** How far out past the sides of it there may be something to see. */
const PAST = 60;

/** A drawing that is uncovered from the top of it down, or from the bottom of it up. */
export function Uncover({
  way,
  height,
  span,
  steady = false,
  style,
  children,
}: {
  way: 'up' | 'down';
  height: number;
  span: [from: number, to: number];
  /** At the speed the page goes by, all the way. */
  steady?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const { window, inside } = uncovered(way, height, span, steady);
  return (
    <Move pointerEvents="none" style={[styles.window, { height }, style]} keys={window}>
      <Move pointerEvents="none" style={styles.inside} keys={inside}>
        {children}
      </Move>
    </Move>
  );
}

const styles = StyleSheet.create({
  /**
   * Never any taller than what there is to see of the page. With its bars out there is less than
   * 100lvh, and Safari moves whatever is pinned and too tall for it up and down as they come and
   * go (webkit.org/b/301616). The stage in it is as tall as the page ever is.
   */
  stage: {
    position: 'sticky',
    top: 0,
    height: '100svh',
    marginBottom: 'calc(100lvh - 100svh)',
  } as object,
  onStage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '100lvh',
    overflow: 'hidden',
  } as object,
  mark: { position: 'absolute', left: 0, width: 1, visibility: 'hidden' } as object,
  halted: { position: 'sticky', top: 0 } as object,
  held: { overflow: 'hidden' },
  hidden: { visibility: 'hidden' } as object,
  window: { position: 'absolute', left: -PAST, right: -PAST, overflow: 'hidden' },
  inside: { position: 'absolute', left: PAST, right: PAST, top: 0, bottom: 0 },
});
