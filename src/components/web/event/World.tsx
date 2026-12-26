// The top of the events page: what is on next, how long there is to go, and where in the world it
// is. Whichever is picked, the globe turns to it. It can be turned by hand as well, and then it
// comes to rest on whatever is nearest.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { formatWindow } from '../../../hooks/useEventDossier';
import { lightOf, type Light } from '../../../lib/debate/light';
import { apart, between, heavy, under, type Place } from '../../../lib/events/globe';
import { untilWords, type Coming } from '../../../lib/events/schedule';
import { CallButton } from '../../landing/CallButton';
import { INK, ink } from '../../landing/light';
import { Text } from '../../ui/Text';
import type { Column } from '../character/parts';
import { TOPBAR_HEIGHT } from '../TopBar';
import { paintGlobe, type Globe } from './paintGlobe';
import { Sign } from './Sign';

export interface Next extends Coming {
  headline: string;
  accent: string;
}

const mix = (a: string, b: string, t: number) =>
  `#${[1, 3, 5]
    .map((i) => [parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16)])
    .map(([p, q]) =>
      Math.round(p + (q - p) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
const mixed = (a: Light, b: Light, t: number) => a.map((v, i) => mix(v, b[i], t)) as unknown as Light; // prettier-ignore

interface Pose {
  looking: Place;
  lit: Place;
  light: Light;
}

function Planet({
  w,
  h,
  globe,
  up,
  coming,
  at,
  onPick,
}: {
  w: number;
  h: number;
  globe: Globe;
  /** How far up from the middle whatever is picked comes to rest. */
  up: number;
  coming: Next[];
  at: number;
  onPick: (i: number) => void;
}) {
  const still = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const goal = useMemo<Pose>(() => {
    const it = coming[at];
    return { looking: under(it, up), lit: it, light: lightOf(it.accent) };
  }, [coming, at, up]);
  const now = useRef<Pose>(goal);
  const frame = useRef(0);

  const paint = useCallback(() => {
    const el = canvas.current;
    const g = el?.getContext('2d');
    if (!el || !g || w === 0) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
    }
    const { looking, lit, light } = now.current;
    paintGlobe(g, { w, h, dpr }, globe, looking, lit, light, coming);
  }, [w, h, globe, coming]);

  const settle = useCallback(() => {
    cancelAnimationFrame(frame.current);
    const from = now.current;
    const far = Math.max(apart(from.looking, goal.looking), apart(from.lit, goal.lit));
    if (still || far < 0.01) {
      now.current = goal;
      paint();
      return;
    }
    const long = Math.min(1500, 620 + far * 7);
    let began = 0;
    const step = (t: number) => {
      began ||= t;
      const p = Math.min(1, (t - began) / long);
      const k = heavy(p);
      now.current = p === 1 ? goal : { looking: between(from.looking, goal.looking, k), lit: between(from.lit, goal.lit, k), light: mixed(from.light, goal.light, k) }; // prettier-ignore
      paint();
      if (p < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [goal, paint, still]);

  useEffect(() => {
    settle();
    return () => cancelAnimationFrame(frame.current);
  }, [settle]);

  // By hand: only from side to side, so that a thumb going up the page still goes up the page.
  const held = useRef<{ x: number; from: Place; moved: boolean } | null>(null);
  const down = (e: React.PointerEvent) => {
    held.current = { x: e.clientX, from: now.current.looking, moved: false };
  };
  const move = (e: React.PointerEvent) => {
    const h = held.current;
    if (!h) return;
    const dx = e.clientX - h.x;
    if (!h.moved && Math.abs(dx) < 8) return;
    if (!h.moved) {
      h.moved = true;
      cancelAnimationFrame(frame.current);
      canvas.current?.setPointerCapture(e.pointerId);
      h.x = e.clientX;
      h.from = now.current.looking;
      return;
    }
    const turned = (dx / (globe.r * 0.8)) * (180 / Math.PI);
    now.current = { ...now.current, looking: { lat: h.from.lat, lon: h.from.lon - turned } };
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(paint);
  };
  const up_ = (e: React.PointerEvent) => {
    const h = held.current;
    held.current = null;
    if (!h) return;
    const box = canvas.current?.getBoundingClientRect();
    if (!box) return;
    // Let go of, it goes to whatever is nearest; pressed, to what was pressed.
    const { lon } = now.current.looking;
    const turned = (place: Place) => Math.abs((((place.lon - lon + 180) % 360) + 360) % 360 - 180); // prettier-ignore
    if (!h.moved) {
      const across = ((e.clientX - box.left - globe.x) / globe.r) * (180 / Math.PI) * 1.2;
      if (Math.abs(e.clientY - box.top - (globe.y - globe.r * up)) > 90) return;
      const off = (p: Place) => Math.abs((((p.lon - lon - across + 180) % 360) + 360) % 360 - 180); // prettier-ignore
      const [near] = coming.map((p, i) => [i, off(p)] as const).sort((a, b) => a[1] - b[1]);
      if (near[1] < 14 && near[0] !== at) onPick(near[0]);
      return;
    }
    const [near] = coming.map((p, i) => [i, turned(p)] as const).sort((a, b) => a[1] - b[1]);
    if (near[0] === at) settle();
    else onPick(near[0]);
  };

  return (
    <canvas
      ref={canvas}
      aria-hidden
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up_}
      onPointerCancel={() => {
        if (held.current?.moved) settle();
        held.current = null;
      }}
      style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, touchAction: 'pan-y', cursor: 'grab' }} // prettier-ignore
    />
  );
}

const short = (from: string) =>
  new Date(`${from}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }); // prettier-ignore

/** All of them, the soonest first. The one that is picked is kept where the others are to be seen. */
function Dates({
  coming,
  at,
  onPick,
  c,
}: {
  coming: Next[];
  at: number;
  onPick: (i: number) => void;
  c: Column;
}) {
  const rail = useRef<ScrollView>(null);
  const cells = useRef<({ x: number; w: number } | undefined)[]>([]);
  const still = useReducedMotion();
  useEffect(() => {
    const cell = cells.current[at];
    if (cell) rail.current?.scrollTo({ x: Math.max(0, cell.x + cell.w / 2 - c.width / 2), animated: !still }); // prettier-ignore
  }, [at, c.width, still]);
  return (
    <ScrollView
      ref={rail}
      horizontal
      role="tablist"
      aria-label="What is coming up"
      showsHorizontalScrollIndicator={false}
      style={styles.rail}
      contentContainerStyle={[styles.railIn, { paddingHorizontal: c.edge }]}
    >
      {coming.map((e, i) => (
        <Pressable
          key={`${e.slug}-${e.edition}`}
          role="tab"
          aria-selected={i === at}
          aria-label={`${e.called ?? e.headline}, ${short(e.from)}`}
          onPress={() => onPick(i)}
          onLayout={({ nativeEvent: { layout } }) => {
            cells.current[i] = { x: layout.x, w: layout.width };
          }}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
            styles.date,
            c.wide && styles.dateWide,
            hovered && i !== at && styles.dateOver,
            i === at && styles.dateOn,
          ]}
        >
          <View style={styles.which} aria-hidden>
            <Sign
              slug={e.slug}
              name={e.called ?? e.headline}
              area={c.wide ? 4300 : 3300}
              maxW={c.wide ? 116 : 98}
              maxH={c.wide ? 50 : 42}
              color={i === at ? COLORS.deepNavy : COLORS.beige}
            />
          </View>
          <Text style={[styles.day, i === at && styles.dayOn]}>{short(e.from)}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function World({
  coming,
  today,
  area: { width, height },
  c,
  onOpen,
}: {
  coming: Next[];
  today: string;
  area: { width: number; height: number };
  c: Column;
  onOpen: (slug: string) => void;
}) {
  const { wide } = c;
  const [at, setAt] = useState(0);
  const it = coming[at];
  const tall = Math.round(wide ? Math.min(900, Math.max(750, height - 36)) : Math.min(780, Math.max(630, height - 30))); // prettier-ignore
  const { globe, up } = useMemo(() => {
    const r = wide ? Math.min(660, width * 0.46) : Math.max(300, width * 0.88);
    // The top of it is under the last of the words, and where it is on it is over the strip.
    const crown = wide ? Math.max(482, tall * 0.57) : Math.max(384, tall * 0.5);
    const deep = Math.min(wide ? 118 : 84, tall - crown - (wide ? 190 : 184));
    return { globe: { x: width / 2, y: crown + r, r }, up: (r - deep) / r };
  }, [wide, width, tall]);
  const name = it.called ?? it.headline;
  return (
    <View style={[styles.stage, { height: tall }]}>
      <Planet w={width} h={tall} globe={globe} up={up} coming={coming} at={at} onPick={setAt} />
      <View pointerEvents="none" style={styles.dark} />
      <View style={[styles.words, { paddingTop: TOPBAR_HEIGHT + (wide ? 34 : 18) }]}>
        <Text role="heading" aria-level={1} style={[styles.title, wide && styles.titleWide]}>
          What’s coming up
        </Text>
        <View key={at} aria-live="polite" style={styles.one}>
          <View style={[styles.mark, { height: wide ? 136 : 98 }]}>
            <Sign
              slug={it.slug}
              name={name}
              area={wide ? 46000 : 18500}
              maxW={wide ? 520 : 290}
              maxH={wide ? 136 : 98}
            />
          </View>
          <Text style={[styles.until, wide && styles.untilWide]}>
            {untilWords(it.from, it.to, today)}
          </Text>
          <Text style={[styles.when, wide && styles.whenWide]}>
            {`${name}  ·  ${formatWindow(it.from, it.to)}`}
          </Text>
        </View>
        <CallButton label="See past years" quiet onPress={() => onOpen(it.slug)} />
      </View>
      <View
        key={`at-${at}`}
        pointerEvents="none"
        style={[styles.where, { top: globe.y - globe.r * up + 14 }]}
      >
        <Text style={styles.city}>{it.city}</Text>
      </View>
      <View style={[styles.foot, { bottom: 24 + (wide ? 26 : 18) }]}>
        <Dates coming={coming} at={at} onPick={setAt} c={c} />
      </View>
    </View>
  );
}

const IN = {
  animationKeyframes: { from: { opacity: 0 }, to: { opacity: 1 } },
  animationDuration: '420ms',
  animationTimingFunction: 'ease-out',
} as object;

const styles = StyleSheet.create({
  stage: { backgroundColor: INK, overflow: 'hidden' },
  dark: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 250,
    backgroundImage: `linear-gradient(to bottom, ${ink(0)}, ${ink(0.72)} 46%, ${ink(0.96)})`,
  } as object,
  words: { alignItems: 'center', pointerEvents: 'box-none' },
  title: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 24, color: INK_TEXT.muted },
  titleWide: { fontSize: 23, lineHeight: 30 },
  one: { alignItems: 'center', marginTop: 14, ...IN },
  mark: { alignItems: 'center', justifyContent: 'center' },
  until: {
    marginTop: 10,
    fontFamily: 'Flame-Regular',
    fontSize: 38,
    lineHeight: 47,
    color: COLORS.beige,
  },
  untilWide: { marginTop: 12, fontSize: 68, lineHeight: 83 },
  when: {
    marginTop: 2,
    marginBottom: 16,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: INK_TEXT.muted,
  },
  whenWide: { fontSize: 18, lineHeight: 25, marginBottom: 20 },
  where: { position: 'absolute', left: 0, right: 0, alignItems: 'center', ...IN, animationDelay: '500ms', animationFillMode: 'backwards' } as object, // prettier-ignore
  city: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: ink(0.86),
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13.5,
    lineHeight: 19,
    color: COLORS.beige,
  },
  foot: { position: 'absolute', left: 0, right: 0 },
  rail: { flexGrow: 0 },
  railIn: { gap: 8, marginHorizontal: 'auto' } as object,
  date: {
    width: 122,
    height: 82,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(38,56,64,0.94)',
    transitionProperty: 'background-color',
    transitionDuration: '180ms',
  } as object,
  dateWide: { width: 142, height: 96 },
  dateOver: { backgroundColor: 'rgba(58,78,87,0.96)' },
  dateOn: { backgroundColor: COLORS.beige },
  day: {
    marginBottom: 8,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
    lineHeight: 17,
    color: INK_TEXT.muted,
  },
  dayOn: { color: 'rgba(29,45,51,0.78)' },
  which: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
});
