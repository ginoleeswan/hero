// Everybody somebody knows, going round them on fine threads, as something to take hold of
// and turn. Each of them is the icon of their face, which is them at any size. Pick one, and
// the two of them come up out of it as they were painted, face to face or side by side, and the
// web folds up into a row of faces under them, so the next one is always there to go on to. Go
// into theirs, and whoever is in both goes from where they were to where they are.
//
// Everybody has somewhere to be, worked out by lib/character/web, and on every frame they are
// a little nearer to it. That is all of the motion there is: turning it, a different lot of
// them, and going from one person's to the next only change where that is. It stops as soon as
// they have all got there.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { heroNodeTextureSource } from '../../../constants/heroImages';
import { deriveCharacterTheme } from '../../../lib/accent';
import {
  pairOf,
  lineOf,
  placeOf,
  rowOf,
  type Known,
  type Orbit,
  type Pose,
  type Row,
  type Side,
} from '../../../lib/character/web';
import type { NeighborEdge, NeighborNode } from '../../../lib/db/heroes/neighborhood';
import { stands } from '../../../lib/debate/stands';
import { groundOf } from '../../../lib/profile/star';
import { headOf } from '../../../lib/family/heads';
import { cutout } from '../../landing/cutout';
import { warm } from '../../landing/light';
import { PairLight } from '../character/PairLight';
import { Body, type Bare } from './Body';
import { UnknownHead } from '../../ui/Unknown';

/** What each of them is, as the colour of the thread to them. */
export const LIGHTS: Record<Side, string> = { foe: '#d9604a', friend: '#62a5cb', kin: '#dfa755' };
/** The room they are all in is a little lighter in the middle, whoever it is about. */
const ROOM =
  'radial-gradient(closest-side, rgba(58,98,111,0.62) 0%, rgba(48,84,97,0.5) 26%, rgba(35,64,75,0.32) 52%, rgba(22,42,51,0.13) 78%, rgba(11,24,32,0) 100%)';
/** What everybody is drawn at, whatever size they are. */
const DRAWN = 100;
/** The icon there already is of everybody, so that nobody has to make another. */
const ICON = 256;
/** Further than this, and it is being turned and not pressed. */
const SLIP = 6;
/** How much of the way they go in one frame. */
const EASE = 0.14;
/** As far as this across, and it is on to the next of them. */
const PULL = 36;
/** What all of these are for one of, in milliseconds. */
const FRAME = 1000 / 60;
/** It goes round by itself for a little, so that anybody can see it does. */
const DRIFT = { for: 9000, by: 0.0016 };
const NAME_SIZE = 18;
const SMALLEST = 11;
const LINE = 24;

interface Thread {
  at: Now;
  side: Side;
  id: string;
}
interface Now {
  x: number;
  y: number;
  scale: number;
  seen: number;
}

const hueOf = (n: Bare & Partial<NeighborNode>) =>
  warm(stands(n.id) ? groundOf(n.id) : deriveCharacterTheme(n).accent);

export function WebStage({
  me,
  known,
  edges,
  orbit,
  focus,
  facing,
  pair,
  row,
  width,
  height,
  onLook,
  onStep,
  onInto,
}: {
  me: Bare & Partial<NeighborNode>;
  known: Known[];
  edges: NeighborEdge[];
  orbit: Orbit;
  focus: string | null;
  facing: boolean;
  /** Where the two of them stand, when it is two of them. */
  pair: { x: number; y: number; size: number };
  /** Where everybody else goes meanwhile. */
  row: Row;
  width: number;
  height: number;
  onLook: (id: string | null) => void;
  /** On to the next of them, or back to the one before. */
  onStep: (by: number) => void;
  /** Into the web of whoever is being looked at. */
  onInto: () => void;
}) {
  const still = useReducedMotion();
  const other = focus ? known.find((k) => k.node.id === focus) : undefined;
  const poses: [Pose, Pose] | null = useMemo(
    () => (other ? pairOf(me.id, other.node.id, facing, pair) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the three numbers in it
    [me.id, other, facing, pair.x, pair.y, pair.size],
  );
  const [over, setOver] = useState<string | null>(null);
  const seats = useMemo(() => new Map(orbit.seats.map((s) => [s.id, s])), [orbit]);
  const folded = useMemo(
    () => (poses && focus ? rowOf(lineOf(orbit, focus), focus, row) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the numbers in it
    [poses, focus, orbit, row.x, row.y, row.size, row.gap],
  );
  const friendsOf = useMemo(() => {
    if (!over) return null;
    return new Set(
      edges.flatMap((e) => (e.from === over ? [e.to] : e.to === over ? [e.from] : [])),
    );
  }, [edges, over]);

  const canvas = useRef<HTMLCanvasElement>(null);
  const els = useRef(new Map<string, HTMLElement>());
  /** All that changes between one frame and the next, which React does not need to hear about. */
  const live = useRef({
    spin: 0,
    to: 0,
    speed: 0,
    zoom: 1,
    frame: 0,
    held: false,
    now: new Map<string, Now>(),
    fingers: new Map<number, { x: number; y: number }>(),
    moved: 0,
    until: 0,
    /** How wide each of their names is, which is only worth measuring once. */
    wide: new Map<string, number>(),
    /** How much of each name there is just now. */
    said: new Map<string, number>(),
    /** When a finger last moved. */
    last: 0,
    /** How far along the row has been pulled, and where from. */
    along: 0,
    from: { x: 0, y: 0 },
    /** How much of the web there is: all of it, or none while it is a row. */
    open: 1,
  });

  const draw = useRef<(frames: number) => boolean>(() => false);
  const wake = useCallback(() => {
    const l = live.current;
    if (l.frame) return;
    let before = 0;
    const tick = (t: number) => {
      // As fast on a screen that is drawn twice as often, and no leap after one that was missed.
      const frames = before ? Math.min(3, (t - before) / FRAME) : 1;
      before = t;
      l.frame = draw.current(frames) ? requestAnimationFrame(tick) : 0;
    };
    l.frame = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    draw.current = (frames) => {
      const l = live.current;
      /** This much of what is left, however long it has been. */
      const some = (part: number) => 1 - (1 - part) ** frames;
      const ease = still ? 1 : some(poses && l.held ? 0.5 : EASE);
      if (!l.held) l.along += (0 - l.along) * (still ? 1 : some(0.2));
      if (Math.abs(l.along) < 0.3 && !l.held) l.along = 0;
      l.open += ((poses ? 0 : 1) - l.open) * (still ? 1 : some(0.2));
      const roomy = orbit.rx > 400;
      if (!l.held) {
        l.to += l.speed * frames;
        l.speed = Math.abs(l.speed) < 0.0004 || still ? 0 : l.speed * 0.94 ** frames;
      }
      l.spin += (l.to - l.spin) * (still ? 1 : some(l.held ? 0.5 : 0.12));
      const drifting = !still && !l.held && !poses && !over && performance.now() < l.until;
      if (drifting) l.to += DRIFT.by * frames;
      let moving =
        drifting ||
        l.speed !== 0 ||
        l.along !== 0 ||
        Math.abs(l.to - l.spin) > 0.0005 ||
        Math.abs((poses ? 0 : 1) - l.open) > 0.01;
      const names: { id: string; el: HTMLElement; near: number; x: number; y: number; face: number; size: number; half: number; high: number; seen: number }[] = []; // prettier-ignore

      const go = (id: string, x: number, y: number, scale: number, seen: number, near: number) => {
        // They come out of the middle, which is where everybody they know is from.
        const from = { x: orbit.x, y: orbit.y, scale: scale * 0.3, seen: 0 };
        const n = l.now.get(id) ?? (still ? { x, y, scale, seen } : from);
        const next: Now = {
          x: n.x + (x - n.x) * ease,
          y: n.y + (y - n.y) * ease,
          scale: n.scale + (scale - n.scale) * ease,
          seen: n.seen + (seen - n.seen) * ease,
        };
        l.now.set(id, next);
        if (Math.abs(x - next.x) + Math.abs(y - next.y) > 0.2 || Math.abs(seen - next.seen) > 0.01)
          moving = true;
        const el = els.current.get(id);
        if (!el) return next;
        el.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.scale})`;
        el.style.opacity = next.seen.toFixed(3);
        el.style.zIndex = String(Math.round(100 + near * 50));
        el.style.pointerEvents = seen > 0.2 ? 'auto' : 'none';
        const name = el.lastElementChild as HTMLElement | null;
        if (!name || id === me.id) return next;
        // The ones at the back of a phone are only faces, or their names would be in front of
        // others'. A name is never too small to read, and never off the edge of the screen.
        const up = Math.max(1, SMALLEST / (NAME_SIZE * Math.max(0.1, next.scale)));
        if (!l.wide.has(id)) l.wide.set(id, name.offsetWidth);
        const half = ((l.wide.get(id) ?? 0) / 2) * next.scale * up + 6;
        const keep = Math.max(half, Math.min(width - half, next.x)) - next.x;
        name.style.transform = `translateX(-50%) translateX(${keep / next.scale}px) scale(${up})`;
        // Whoever is not in it just now has no name to be in the way.
        if (seen <= 0.2) {
          l.said.delete(id);
          return next;
        }
        names.push({
          id,
          el: name,
          near: id === over ? 2 : near,
          x: next.x + keep,
          y: next.y + (DRAWN / 2) * next.scale,
          face: next.x,
          size: DRAWN * next.scale,
          half,
          high: LINE * next.scale * up,
          // In the row there is only room for the name of whoever is being pointed at.
          seen: poses
            ? Number(id === over)
            : Math.max(roomy ? 0.7 : 0, Math.min(1, (near + 0.62) * 2.2)),
        });
        return next;
      };

      const mine = poses?.[0];
      const centre = go(
        me.id,
        mine?.x ?? orbit.x,
        mine?.y ?? orbit.y,
        ((mine ? mine.size * 1.5 : orbit.mine) / DRAWN) * (mine ? 1 : Math.sqrt(l.zoom)),
        mine ? 0 : 1,
        0,
      );
      const threads: Thread[] = [];
      for (const { node, side } of known) {
        const seat = seats.get(node.id);
        const picked = poses && node.id === focus;
        const p = placeOf(seat ?? { angle: 0, ring: 1.6 }, orbit, l.spin, l.zoom);
        const lit = !friendsOf || node.id === over || friendsOf.has(node.id) ? 1 : 0.24;
        const inRow = folded?.get(node.id);
        if (inRow !== undefined) {
          const x = inRow + l.along;
          // Whoever is off the end of it waits there, and does not cross the whole screen.
          const near = Math.max(-row.gap, Math.min(width + row.gap, x));
          const there = Math.max(0, Math.min(1, (Math.min(x, width - x) + row.size) / row.gap));
          const big = (row.size / DRAWN) * (node.id === over ? 1.16 : 1);
          // Round from one end of it to the other is somewhere else, and not past everybody.
          const was = l.now.get(node.id);
          if (was && l.open < 0.05 && Math.abs(was.x - near) > row.gap * 4)
            l.now.set(node.id, { x: near, y: row.y, scale: big, seen: 0 });
          const at = go(node.id, near, row.y, big, there, 0);
          if (at.seen * l.open > 0.02)
            threads.push({ at: { ...at, seen: at.seen * l.open }, side, id: node.id });
          continue;
        }
        const at = go(
          node.id,
          picked ? poses[1].x : seat ? p.x : (l.now.get(node.id)?.x ?? orbit.x),
          picked ? poses[1].y : seat ? p.y : (l.now.get(node.id)?.y ?? orbit.y),
          picked
            ? (poses[1].size * 1.5) / DRAWN
            : (orbit.size / DRAWN) * p.scale * (seat ? 1 : 0.6),
          poses || !seat ? 0 : (0.72 + (p.near + 1) * 0.14) * lit,
          p.near,
        );
        if (at.seen * l.open > 0.02)
          threads.push({ at: { ...at, seen: at.seen * l.open }, side, id: node.id });
      }
      // No name is written over another. The nearer of the two is the one there is.
      names.sort((a, b) => b.near - a.near);
      const faces = poses ? [] : names;
      const shown: typeof names = [];
      for (const n of names) {
        const was = l.said.get(n.id) ?? 0;
        // One that is there stays until it is well in the way, or two of them side by side would
        // take it in turns all the way round.
        const spare = was > 0.5 ? 14 : 4;
        const under =
          shown.some((o) => Math.abs(o.x - n.x) < o.half + n.half - spare && Math.abs(o.y - n.y) < (o.high + n.high) / 2) || // prettier-ignore
          // Nor behind somebody's face, where half of it is worse than none.
          faces.some(
            (o) =>
              o.id !== n.id &&
              o.near > n.near &&
              Math.abs(o.face - n.x) < o.size * 0.34 + n.half - spare &&
              n.y + n.high > o.y - o.size * 0.9 + spare / 2 &&
              n.y < o.y - o.size * 0.12 - spare / 2,
          );
        if (!under) shown.push(n);
        const to = under ? 0 : n.seen;
        // On the way into a row they would all be on top of each other, so they are gone first.
        const now = still ? to : was + (to - was) * (poses && to < was ? 1 : some(0.2));
        if (Math.abs(to - now) > 0.01) moving = true;
        l.said.set(n.id, now);
        n.el.style.opacity = now.toFixed(3);
      }
      light(canvas.current, width, height, centre, threads, over, friendsOf, l.said);
      return moving;
    };
    wake();
  }, [me.id, known, seats, orbit, poses, focus, folded, row.gap, row.size, row.y, still, over, friendsOf, width, height, wake]); // prettier-ignore

  useEffect(() => {
    // Somebody else's, so it comes round as it opens.
    const l = live.current;
    l.to = 0;
    l.speed = 0;
    if (!still) l.spin = -1.1;
    l.until = performance.now() + DRIFT.for;
    wake();
    for (const id of l.now.keys())
      if (id !== me.id && !known.some((k) => k.node.id === id)) l.now.delete(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when it is somebody else
  }, [me.id]);
  useEffect(
    () => () => {
      cancelAnimationFrame(live.current.frame);
      live.current.frame = 0;
    },
    [],
  );

  /** How far round the middle this is, however wide the ring has been drawn. */
  const angleAt = (x: number, y: number) =>
    Math.atan2((x - orbit.x) / orbit.rx, (y - orbit.y) / orbit.ry);
  const hold = (e: React.PointerEvent) => {
    const l = live.current;
    if (l.fingers.size === 0) {
      l.moved = 0;
      l.from = { x: e.clientX, y: e.clientY };
    }
    l.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    l.held = true;
    l.speed = 0;
    l.until = 0;
  };
  const turn = (e: React.PointerEvent) => {
    const l = live.current;
    const was = l.fingers.get(e.pointerId);
    if (!was) return;
    const at = { x: e.clientX, y: e.clientY };
    const [far, others] = [Math.hypot(at.x - was.x, at.y - was.y), [...l.fingers.entries()].find(([k]) => k !== e.pointerId)?.[1]]; // prettier-ignore
    l.moved += far;
    l.fingers.set(e.pointerId, at);
    if (l.moved <= SLIP) return;
    if (poses) {
      // The row goes with the finger, wherever on the screen that is.
      l.along = at.x - l.from.x;
      wake();
      return;
    }
    if (others) {
      const apart = (p: { x: number; y: number }) => Math.hypot(p.x - others.x, p.y - others.y);
      l.zoom = Math.max(0.8, Math.min(2.2, (l.zoom * apart(at)) / Math.max(20, apart(was))));
    } else {
      let by = angleAt(at.x, at.y) - angleAt(was.x, was.y);
      if (Math.abs(by) > Math.PI) by -= Math.sign(by) * Math.PI * 2;
      // Right by the middle a small move is a long way round.
      by = Math.max(-0.22, Math.min(0.22, by));
      l.to += by;
      // How fast it has been going, and not only how far the last of it was.
      l.speed = l.speed * 0.6 + by * 0.7 * 0.4;
      l.last = e.timeStamp;
    }
    wake();
  };
  const leave = (e: React.PointerEvent) => {
    const l = live.current;
    l.fingers.delete(e.pointerId);
    if (l.fingers.size === 0) {
      // Held where it is and then let go of is not thrown.
      if (l.held && e.timeStamp - l.last > 90) l.speed = 0;
      if (l.held && poses && Math.abs(l.along) > PULL) {
        // As many along as it was pulled in the row, and one if it was the two of them.
        const by =
          l.from.y > row.y - row.size ? Math.round(-l.along / row.gap) : -Math.sign(l.along);
        if (by !== 0) {
          l.along += by * row.gap;
          onStep(by);
        }
      }
      l.held = false;
    }
    wake();
  };

  /** Whoever a keyboard has got to comes round to the front. */
  const bring = (id: string) => {
    const seat = seats.get(id);
    const l = live.current;
    if (!seat) return;
    const by = (((-seat.angle - l.to) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2);
    l.to += by - Math.PI;
    wake();
  };

  const hue = hueOf(me);
  const word = (k: Known) =>
    k.word ?? (k.side === 'foe' ? 'enemy' : k.side === 'kin' ? 'family' : 'friend');
  return (
    <div
      style={{ position: 'absolute', inset: 0, overflow: 'clip', touchAction: 'none', cursor: poses ? 'default' : 'grab', userSelect: 'none' }} // prettier-ignore
      onPointerDown={hold}
      onPointerMove={turn}
      onPointerUp={leave}
      onPointerCancel={leave}
      onPointerLeave={leave}
      onWheel={(e) => {
        const l = live.current;
        if (poses) return;
        l.zoom = Math.max(0.8, Math.min(2.2, l.zoom * Math.exp(-e.deltaY * 0.0016)));
        wake();
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: orbit.x - orbit.rx * 1.12,
          top: orbit.y - orbit.ry * 1.24,
          width: orbit.rx * 2.24,
          height: orbit.ry * 2.48,
          backgroundImage: ROOM,
          opacity: poses ? 0 : 1,
          transition: 'opacity 320ms ease',
        }}
      />
      <canvas ref={canvas} aria-hidden style={{ position: 'absolute', inset: 0, width, height }} />
      {/* Always in the same order, or the browser starts them all again. */}
      {[{ node: me, k: null as Known | null }, ...known.map((k) => ({ node: k.node as Bare, k }))]
        .sort((a, b) => (a.node.id < b.node.id ? -1 : 1))
        .map(({ node, k }) => (
          <Icon
            key={node.id}
            who={node}
            side={k?.side ?? null}
            label={k ? `${node.name}, ${word(k)}` : null}
            word={k?.word ?? null}
            here={!k || seats.has(node.id)}
            off={!!poses && !folded?.has(node.id)}
            quiet={!!poses}
            hold={(el) => {
              if (el) els.current.set(node.id, el);
              else els.current.delete(node.id);
            }}
            onOver={(on) => setOver(on ? node.id : null)}
            onReach={() => {
              if (!poses) bring(node.id);
            }}
            onPick={() => {
              if (live.current.moved <= SLIP) onLook(node.id);
            }}
          />
        ))}
      {other && poses ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <PairLight
            mine={stands(me.id) ? groundOf(me.id) : hue}
            theirs={stands(other.node.id) ? groundOf(other.node.id) : hueOf(other.node)}
            facing={facing}
            x={pair.x}
            eyes={pair.y}
            head={pair.size}
            width={width}
            height={height}
          />
          {/* The one in front is them, whoever they are with. */}
          <Come key={other.node.id} who={other.node} pose={poses[1]} />
          <Come key={me.id} who={me} pose={poses[0]} />
        </View>
      ) : null}
      {/* It is their face anybody would press, so that goes where the button does. */}
      {other && poses ? (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={() => {
            if (live.current.moved <= SLIP) onInto();
          }}
          style={{
            ...PRESS,
            left: poses[1].x - pair.size * 0.8,
            top: poses[1].y - pair.size,
            width: pair.size * 1.6,
            height: pair.size * 2.1,
          }}
        />
      ) : null}
    </div>
  );
}

/** Up out of their icon. */
function Come({ who, pose: { x, y, size, looks } }: { who: Bare; pose: Pose }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  useEffect(() => {
    if (still) return;
    const going = ref.current?.animate?.(
      [
        { transform: 'scale(0.55)', opacity: 0 },
        { opacity: 1, offset: 0.45 },
        { transform: 'scale(1)', opacity: 1 },
      ],
      { duration: 620, delay: 120, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' },
    );
    return () => going?.cancel();
  }, [still]);
  return (
    <div ref={ref} style={{ position: 'absolute', left: x, top: y, width: 0, height: 0 }}>
      <Body who={who} size={size} looks={looks} />
    </div>
  );
}

function Icon({
  who,
  side,
  label,
  word,
  here,
  off,
  quiet,
  hold,
  onOver,
  onReach,
  onPick,
}: {
  who: Bare;
  /** Nothing, for whoever it is all about. */
  side: Side | null;
  label: string | null;
  word: string | null;
  /** Whether they are in it just now. There is no need for a picture of them before that. */
  here: boolean;
  off: boolean;
  /** In the row, where it is only just enough to say which of them they are. */
  quiet: boolean;
  hold: (el: HTMLElement | null) => void;
  onOver: (on: boolean) => void;
  onReach: () => void;
  onPick: () => void;
}) {
  const [met, setMet] = useState(here);
  const [lost, setLost] = useState(0);
  if (here && !met) setMet(true);
  // Looking straight out if they have been drawn like that, the same as in the family tree. Then
  // from the side, cut out of their painting, then as much of the painting as there is, and then
  // nobody knows what they look like.
  const all = [
    heroNodeTextureSource(who.avatar_url, null, ICON)?.uri,
    headOf(who.id),
    stands(who.id) ? cutout(who.id) : null,
    heroNodeTextureSource(null, who.portrait_url, ICON)?.uri,
  ].filter((u): u is string => !!u);
  const uri = all[lost];
  const whole = !!who.portrait_url && lost === all.length - 1 && !uri?.startsWith('/');
  const face = (
    <>
      {uri && met ? (
        <img
          key={uri}
          src={uri}
          alt=""
          draggable={false}
          onError={() => setLost((n) => n + 1)}
          style={whole ? PAINTED : FACE}
        />
      ) : met ? (
        <span style={FACE}>
          <UnknownHead />
        </span>
      ) : null}
    </>
  );
  if (!side || !label)
    return (
      <div ref={hold} style={AT}>
        {face}
        <span />
      </div>
    );
  return (
    <button
      ref={hold}
      type="button"
      aria-label={label}
      tabIndex={here && !off ? 0 : -1}
      aria-hidden={!here || off || undefined}
      onClick={onPick}
      onFocus={(e) => {
        if (e.currentTarget.matches(':focus-visible')) onReach();
      }}
      // Moved on to them, and not that they have come round to where it was left.
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) onOver(true);
      }}
      onPointerLeave={(e) => e.pointerType === 'mouse' && onOver(false)}
      style={{ ...AT, cursor: 'pointer' }}
    >
      {face}
      {/* There are no names in the row, so what they are is under their face. */}
      <span style={{ ...UNDER, backgroundColor: LIGHTS[side], opacity: quiet ? 1 : 0 }} />
      <span style={NAMES}>
        <span style={NAME}>{who.name}</span>
        {word ? <span style={WORD}>{word}</span> : null}
      </span>
    </button>
  );
}

/** The threads, from them out to everybody: fine ones, and the nearer the front, the clearer. */
function light(
  canvas: HTMLCanvasElement | null,
  width: number,
  height: number,
  from: Now,
  threads: Thread[],
  over: string | null,
  friends: Set<string> | null,
  /** How much of each of their names there is. */
  said: Map<string, number>,
) {
  const g = canvas?.getContext?.('2d');
  if (!canvas || !g) return;
  const by = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(width * by) || canvas.height !== Math.round(height * by)) {
    canvas.width = Math.round(width * by);
    canvas.height = Math.round(height * by);
  }
  g.setTransform(by, 0, 0, by, 0, 0);
  g.clearRect(0, 0, width, height);
  g.lineCap = 'round';
  const line = (a: Now, b: Now, colour: string, strength: number, bend: number, name = 0) => {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const [mx, my] = [(a.x + b.x) / 2 - dy * bend, (a.y + b.y) / 2 + dx * bend];
    // Up to their face and no further, or it is seen through whoever is at the back. Where it
    // comes from under them, it is their name it stops at.
    const far = Math.hypot(mx - b.x, my - b.y) || 1;
    const [ux, uy] = [(mx - b.x) / far, (my - b.y) / far];
    const short = Math.min(far, b.scale * (DRAWN * 0.5 + Math.max(0, uy) * name * LINE * 1.9));
    g.strokeStyle = colour;
    g.lineWidth = 1.5;
    g.globalAlpha = Math.max(0, Math.min(1, strength));
    g.beginPath();
    g.moveTo(a.x, a.y);
    g.quadraticCurveTo(mx, my, b.x + ux * short, b.y + uy * short);
    g.stroke();
  };
  for (const { at, side, id } of threads)
    line(from, at, LIGHTS[side], at.seen * from.seen * (id === over ? 1 : 0.62), at.x < from.x ? -0.1 : 0.1, said.get(id) ?? 0); // prettier-ignore
  // And who they know themselves, for as long as somebody is pointing at them.
  const one = over ? threads.find((t) => t.id === over) : undefined;
  if (one && friends)
    for (const t of threads)
      if (friends.has(t.id)) line(one.at, t.at, '#f5ebdc', 0.34 * from.seen, 0.14);
  g.globalAlpha = 1;
}

const AT: React.CSSProperties = {
  position: 'absolute',
  left: -DRAWN / 2,
  top: -DRAWN / 2,
  width: DRAWN,
  height: DRAWN,
  padding: 0,
  border: 0,
  background: 'none',
  opacity: 0,
  willChange: 'transform, opacity',
};
const PRESS: React.CSSProperties = {
  position: 'absolute',
  zIndex: 200,
  padding: 0,
  border: 0,
  background: 'none',
  cursor: 'pointer',
};
const UNDER: React.CSSProperties = {
  position: 'absolute',
  left: DRAWN / 2 - 6,
  top: DRAWN * 1.1,
  width: 12,
  height: 12,
  borderRadius: 8,
  transition: 'opacity 320ms ease',
};
const FACE: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'contain',
  // Batman is nearly as dark as the dark.
  filter: 'drop-shadow(0 0 1.2px rgba(245,235,220,0.75)) drop-shadow(0 3px 6px rgba(0,0,0,0.4))',
};
/** All of a painting, for whoever has not been cut out of theirs: a small one of the windows. */
const PAINTED: React.CSSProperties = {
  ...FACE,
  inset: '6%',
  width: '88%',
  height: '88%',
  objectFit: 'cover',
  objectPosition: '50% 0',
  borderRadius: '26%',
};
const NAMES: React.CSSProperties = {
  position: 'absolute',
  top: '100%',
  left: '50%',
  transform: 'translateX(-50%)',
  transformOrigin: '50% 0',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  whiteSpace: 'nowrap',
  textShadow: '0 1px 8px rgba(11,24,32,1), 0 0 3px rgba(11,24,32,0.9)',
  pointerEvents: 'none',
  transition: 'opacity 180ms linear',
};
const NAME: React.CSSProperties = {
  maxWidth: 178,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  fontFamily: 'Nunito_800ExtraBold',
  fontSize: NAME_SIZE,
  lineHeight: `${LINE}px`,
  color: COLORS.beige,
};
const WORD: React.CSSProperties = {
  fontFamily: 'Nunito_700Bold',
  fontSize: 15,
  lineHeight: '19px',
  color: INK_TEXT.muted,
};
