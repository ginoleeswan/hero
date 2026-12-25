// The whole of a family, opened up, to walk about in. It is one tree, with what each generation
// is written down the side. Press somebody and it is their family: whoever
// is in both goes from where they were to where they are, and the line comes out from the new
// one of them. Go further off and all of it is there at once. What it is drawn with is
// FamilyTree, where everybody is is lib/family/tree, and whose it is is hooks/useFamilyWalk.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, PAPER_TEXT, SURFACE } from '../../../constants/colors';
import { useBackSteps } from '../../../hooks/useBackSteps';
import { useFamilyWalk, type Walker } from '../../../hooks/useFamilyWalk';
import { treeOf, type Seat } from '../../../lib/family/tree';
import type { FamilyMember } from '../../../lib/family/types';
import { fitLine } from '../../../lib/game/fit';
import { UniverseTrail } from '../../character/UniverseTrail';
import { CallButton } from '../../landing/CallButton';
import { Text } from '../../ui/Text';
import { Generations, LEAVES, Person, Vine } from './FamilyTree';

const PAPER = SURFACE.paper;
const HEADER = 84;
/** How far down the screen whoever it is about is, where there is more than fits on it. */
const EYES = 0.44;
/** Long enough to see who was pressed, before everybody goes. */
const PRESSED = 140;
const OPENED = 520;
const STEP = 1.4;
const GLIDE = { duration: 780, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' };
const MOVES =
  LEAVES +
  '.kin{transition:transform 160ms ease}.kin:active{transform:scale(.95)}' +
  '@media (hover:hover) and (prefers-reduced-motion:no-preference){.kin:hover{transform:scale(1.06)}}';

const keyOf = (s: Seat, whose: string) => (s.member ? (s.member.heroId ?? s.member.id) : whose);
const clear = (hex: string, a: number) => `${hex}${Math.round(a * 255).toString(16).padStart(2, '0')}`; // prettier-ignore

interface Tool {
  icon: 'add' | 'remove' | 'contract' | 'locate-outline';
  label: string;
  off: boolean;
}

export function FamilyWalk({
  start,
  family,
  first,
  onClose,
  onMeet,
}: {
  start: Walker;
  family: FamilyMember[];
  /** Whoever was pressed to get here: it opens on whose family it is, and goes to them. */
  first?: Walker | null;
  /** With whoever it had got to. */
  onClose: (at: Walker) => void;
  onMeet: (who: Walker) => void;
}) {
  const still = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const wide = width >= 900;
  const { who, members, trail, back, coming, near, walk } = useFamilyWalk(start, family);
  /** Everybody there has been, for going back to them, and on again. */
  const been = useRef<Walker[]>([]);
  useEffect(() => {
    been.current[trail.length] = who;
  }, [who, trail.length]);
  const leave = useBackSteps(
    trail.length + 1,
    (to) => been.current[to - 1] && walk(been.current[to - 1]),
    () => onClose(who),
  );
  const meet = useCallback((to: Walker) => leave(() => onMeet(to)), [leave, onMeet]);
  const column = Math.min(width - (wide ? 64 : 24), 1240);
  const tree = useMemo(() => treeOf(members, { width: column, wide }), [members, column, wide]);
  const { height: tall, seats, rows, listed } = tree;
  const me = seats.find((s) => !s.member);
  const foot = who.id === start.id && trail.length > 0 ? 24 : 92;

  // As near as it can be read, or as far off as it takes for all of it to be there.
  const room = height - HEADER - foot - 36;
  const fit = Math.min(1, room / tall);
  const [zoom, setZoom] = useState({ of: who.id, z: 1 });
  const z = zoom.of === who.id ? Math.max(fit, zoom.z) : 1;
  const bare = z < 0.62;
  // With nothing under them there is room for them to be bigger, and the lines with them.
  const thick = bare ? Math.min(2.6, 0.7 / z) : 0;
  const over = Math.max(0, room - tall * z - (listed.length > 0 && !bare ? 150 : 0));
  const top = HEADER + 20 + over / 2;
  const at = me ? (over > 0 ? top + me.y * z : Math.min(top + me.y * z, Math.max(height * EYES, height - foot - 16 - (tall - me.y) * z))) : height * EYES; // prettier-ignore

  const scroller = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLDivElement>(null);
  const els = useRef(new Map<string, HTMLElement>());
  /** Where the top of the tree is on the screen, how big it is, and who is in it. */
  const was = useRef<{ y: number; z: number; seats: Map<string, Seat> } | null>(null);
  /** What is to stay where it is on the screen while the rest gets bigger or smaller. */
  const hold = useRef<{ on: number; at: number; glide: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [lost, setLost] = useState(false);
  const [touched, setTouched] = useState<Seat | null>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  // From where each of them was on the screen to where they are now.
  useLayoutEffect(() => {
    const page = scroller.current;
    if (!page || !me) return;
    const before = was.current;
    page.scrollTop = top + me.y * z - at;
    const y0 = top - page.scrollTop;
    const now = new Map(seats.map((s) => [keyOf(s, who.id), s]));
    was.current = { y: y0, z, seats: now };
    if (still) return;
    for (const [key, s] of now) {
      const el = els.current.get(key);
      const old = before?.seats.get(key);
      if (!el?.animate) continue;
      if (old && before) {
        const x = column / 2 + (old.x - column / 2) * before.z - s.x;
        const y = before.y + old.y * before.z - (y0 + s.y);
        el.animate(
          [
            { transform: `translate(${x}px, ${y}px) scale(${(old.w * before.z) / s.w})` },
            { transform: 'none' },
          ],
          GLIDE,
        );
        continue;
      }
      el.animate(
        [
          { transform: `translate(${(me.x - s.x) * 0.25}px, ${(me.y - s.y) * 0.25}px)`, opacity: 0 }, // prettier-ignore
          { transform: 'none', opacity: 1 },
        ],
        { ...GLIDE, delay: Math.min(460, 80 + Math.abs(s.y - me.y) * 0.6), fill: 'backwards' },
      );
    }
    light.current?.animate?.(
      [
        { clipPath: `inset(${me.y}px -200px ${tall - me.y}px)` },
        { clipPath: 'inset(-60px -200px -60px)' },
      ],
      { duration: 1200, delay: 120, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', fill: 'backwards' },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when it is somebody else's
  }, [who.id]);

  /** Nearer or further off, with whatever is at this height on the screen staying there. */
  const go = useCallback(
    (to: number, from: number, glide: boolean, on?: number) => {
      const now = was.current;
      if (!now) return;
      hold.current = { on: on ?? (from - now.y) / now.z, at: from, glide };
      setZoom({ of: who.id, z: Math.min(1, Math.max(fit, to)) });
    },
    [who.id, fit],
  );
  useLayoutEffect(() => {
    const page = scroller.current;
    const now = was.current;
    const held = hold.current;
    if (!page || !now || !held) return;
    hold.current = null;
    const before = { ...now };
    page.scrollTop = top + held.on * z - held.at;
    was.current = { ...now, y: top - page.scrollTop, z };
    if (still || !held.glide) return;
    sheet.current?.animate?.(
      [
        { transform: `translateY(${before.y - was.current.y}px) scale(${before.z})` },
        { transform: `scale(${z})` },
      ],
      GLIDE,
    );
  }, [zoom, z, top, still]);
  const centre = () => {
    if (!me) return;
    const mine = HEADER + 20 + Math.max(0, room - tall) / 2 + me.y;
    go(1, Math.min(mine, height * EYES), true, me.y);
    setLost(false);
  };

  // Two fingers, or the wheel with a key held, which is what a trackpad says two fingers are.
  const live = useRef({ z, go });
  useEffect(() => {
    live.current = { z, go };
  });
  useEffect(() => {
    const page = scroller.current;
    if (!page) return;
    let apart: { d: number; z: number } | null = null;
    const span = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); // prettier-ignore
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      live.current.go(live.current.z * Math.exp(-e.deltaY * 0.008), e.clientY, false);
    };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      const d = span(e.touches);
      apart ??= { d, z: live.current.z };
      live.current.go((apart.z * d) / apart.d, (e.touches[0].clientY + e.touches[1].clientY) / 2, false); // prettier-ignore
    };
    const end = () => {
      apart = null;
    };
    // And taken hold of with a mouse, the way anybody moves a map.
    let held: { y: number; from: number; moved: boolean } | null = null;
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button === 0) held = { y: e.clientY, from: page.scrollTop, moved: false }; // prettier-ignore
    };
    const drag = (e: PointerEvent) => {
      if (!held || (!held.moved && Math.abs(e.clientY - held.y) < 5)) return;
      held.moved = true;
      page.scrollTop = held.from + held.y - e.clientY;
    };
    const up = () => {
      const moved = held?.moved;
      held = null;
      // It was let go of on top of somebody, and that is not pressing them.
      if (moved) window.addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', stop, true));
    };
    const stop = (e: Event) => e.stopPropagation();
    page.addEventListener('wheel', wheel, { passive: false });
    page.addEventListener('touchmove', move, { passive: false });
    page.addEventListener('touchend', end);
    page.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', drag);
    window.addEventListener('pointerup', up);
    return () => {
      page.removeEventListener('wheel', wheel);
      page.removeEventListener('touchmove', move);
      page.removeEventListener('touchend', end);
      page.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', drag);
      window.removeEventListener('pointerup', up);
    };
  }, []);

  const [pressed, setPressed] = useState<string | null>(null);
  const press = useCallback(
    (to: Walker) => {
      if (to.id === who.id) return meet(who);
      setPressed(to.id);
      near(to.id);
      clearTimeout(timer.current);
      timer.current = setTimeout(
        () => {
          walk(to);
          setTouched(null);
        },
        still ? 0 : PRESSED,
      );
    },
    [who, meet, near, walk, still],
  );
  // It has to be seen whose it was, or going to them is not going anywhere.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !first || first.id === start.id) return;
    opened.current = true;
    near(first.id);
    timer.current = setTimeout(() => press(first), still ? 0 : OPENED);
  }, [first, start.id, near, press, still]);
  const toward = pressed && pressed !== who.id && !coming?.lost ? pressed : null;

  const title = `${who.name}’s family`;
  const size = Math.floor(fitLine(title, width - (wide ? 260 : 130), wide ? 30 : 23));
  const act = ({ icon }: Tool) => {
    if (icon === 'add') go(z * STEP, height / 2, true);
    else if (icon === 'remove') go(z / STEP, height / 2, true);
    else if (icon === 'contract') go(fit, height / 2, true);
    else centre();
  };
  const tools: Tool[] = [
    { icon: 'add', label: 'Come closer', off: z > 0.99 },
    { icon: 'remove', label: 'Go further off', off: z <= fit * 1.01 },
    { icon: 'contract', label: 'See the whole tree', off: z <= fit * 1.01 },
    { icon: 'locate-outline', label: `Back to ${who.name}`, off: !lost && z > 0.99 },
  ];
  // On a phone it is one button, up out of the way of them all: all of it, or back to who it is.
  const far = lost || z <= fit * 1.01;
  const controls =
    tall > room || lost
      ? tools
          .filter((_, i) => wide || i === (far ? 3 : 2))
          .map((tool) => <Button key={tool.icon} tool={tool} onUse={act} />)
      : null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => leave()}>
      <View style={styles.paper} aria-label={title}>
        <style>{MOVES}</style>
        <div
          ref={scroller}
          onScroll={(e) => {
            if (!was.current || !me) return;
            const y = top - e.currentTarget.scrollTop;
            was.current.y = y;
            const mine = y + me.y * z;
            setLost(mine < HEADER || mine > height - foot);
          }}
          style={{ position: 'absolute', inset: 0, isolation: 'isolate', overflowY: 'auto', overflowX: 'clip', overscrollBehavior: 'contain', touchAction: 'pan-y', cursor: 'grab', userSelect: 'none' }} // prettier-ignore
        >
          <div
            style={{
              position: 'relative',
              height: tall * z,
              marginTop: top,
              marginBottom: listed.length > 0 && !bare ? 48 : foot + 16 + over / 2,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: `calc(50% - ${column / 2}px)`,
                top: 0,
                width: column,
              }}
            >
              <Generations rows={rows} width={column} wide={wide || bare} z={z} />
            </div>
            <div
              ref={sheet}
              style={{ position: 'absolute', left: `calc(50% - ${column / 2}px)`, top: 0, width: column, height: tall, transform: `scale(${z})`, transformOrigin: '50% 0' }} // prettier-ignore
            >
              <div
                ref={light}
                aria-hidden
                style={{ position: 'absolute', inset: 0, opacity: toward ? 0.25 : 1, transition: 'opacity 200ms ease' }} // prettier-ignore
              >
                <Vine tree={tree} width={column} wide={wide} thick={thick} near={touched} />
              </div>
              {seats.map((s) => {
                const key = keyOf(s, who.id);
                return (
                  <div
                    key={key}
                    ref={(el) => {
                      if (el) els.current.set(key, el);
                      else els.current.delete(key);
                    }}
                    style={{ position: 'absolute', left: s.x - s.w / 2, top: s.y - s.w / 2, opacity: toward && toward !== key ? 0.3 : 1, transition: 'opacity 200ms ease', zIndex: s.member ? 1 : 2 }} // prettier-ignore
                  >
                    <div
                      style={{
                        transform: bare ? 'scale(1.3)' : undefined,
                        transition: 'transform 240ms ease',
                      }}
                      onPointerEnter={() => setTouched(s)}
                    >
                      <Person
                        seat={s}
                        looks={s.x > column / 2 ? 'left' : 'right'}
                        who={who}
                        bare={bare}
                        onNear={near}
                        onPress={press}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {listed.length > 0 && !bare ? (
            <View style={[styles.also, { marginBottom: foot + 72 }]}>
              <Text role="heading" aria-level={3} style={styles.alsoTitle}>
                And also
              </Text>
              <View style={styles.names}>
                {listed.map((member) => (
                  <View key={member.id} style={styles.one}>
                    <Person
                      seat={{ member, w: 64, room: 108 }}
                      who={who}
                      onNear={near}
                      onPress={press}
                    />
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </div>

        <View pointerEvents="box-none" style={styles.header}>
          <Pressable
            role="button"
            accessibilityLabel="Close the family tree"
            onPress={() => leave()}
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.tool, hovered && styles.over]} // prettier-ignore
          >
            <Ionicons name="close" size={22} color={COLORS.deepNavy} />
          </Pressable>
          <View style={styles.titles}>
            <Text
              role="heading"
              aria-level={2}
              aria-live="polite"
              numberOfLines={1}
              style={[styles.title, { fontSize: size, lineHeight: Math.ceil(size * 1.26) }]}
            >
              {title}
            </Text>
            <UniverseTrail
              trail={trail}
              current={who.name}
              max={wide ? 4 : 1}
              onJump={back}
              paper
            />
          </View>
          {wide ? null : controls}
        </View>

        {wide && controls ? <View style={styles.tools}>{controls}</View> : null}

        <View pointerEvents="box-none" style={[styles.foot, { minHeight: foot }]}>
          {who.id !== start.id ? (
            <CallButton label={`Meet ${who.name}`} onPress={() => meet(who)} />
          ) : null}
          {coming?.lost || seats.length === 0 || trail.length === 0 ? (
            <Text style={styles.hint} aria-live="polite">
              {coming?.lost
                ? `Couldn’t get to ${coming.name}. Tap them again.`
                : seats.length === 0
                  ? 'Nobody has written their family down yet.'
                  : 'Tap anybody to see the family from where they stand.'}
            </Text>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function Button({ tool, onUse }: { tool: Tool; onUse: (tool: Tool) => void }) {
  const { icon, label, off } = tool;
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      aria-disabled={off}
      onPress={off ? undefined : () => onUse(tool)}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [styles.tool, hovered && !off && styles.over, off && styles.off]} // prettier-ignore
    >
      <Ionicons name={icon} size={20} color={COLORS.deepNavy} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Clipped and not hidden: hidden can still be scrolled to, by going to somebody at the edge.
  paper: { flex: 1, backgroundColor: PAPER, overflow: 'clip' } as object,
  header: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    minHeight: HEADER,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 12,
    paddingTop: 'calc(12px + env(safe-area-inset-top))',
    backgroundImage: `linear-gradient(${PAPER} 74%, ${clear(PAPER, 0)})`,
  } as object,
  titles: { flex: 1, minWidth: 0, minHeight: 44, justifyContent: 'center' },
  title: { fontFamily: 'Flame-Regular', color: PAPER_TEXT.primary },
  tools: { position: 'absolute', top: HEADER + 8, right: 20, gap: 8 },
  tool: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fbf5ea',
    boxShadow: '0 1px 3px rgba(41,60,67,0.16)',
  } as object,
  over: { backgroundColor: '#fffdf8' },
  off: { opacity: 0.4 },
  foot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 20,
    paddingBottom: 'calc(16px + env(safe-area-inset-bottom))',
    backgroundImage: `linear-gradient(${clear(PAPER, 0)}, ${PAPER} 52%)`,
  } as object,
  hint: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: PAPER_TEXT.muted,
    textAlign: 'center',
  },
  also: { alignItems: 'center', gap: 20, paddingHorizontal: 12 },
  alsoTitle: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 24, color: PAPER_TEXT.primary }, // prettier-ignore
  names: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', maxWidth: 900 },
  one: { width: 118, height: 134, alignItems: 'center' },
});
