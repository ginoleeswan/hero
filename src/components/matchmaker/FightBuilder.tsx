// Put a fight together. One screen and no steps: the fight is always on it, and
// everybody you could put in it is underneath (or, on a wide screen, between the
// two of them). Tap a face and that fighter leaves their card, crosses the page
// and lands. When a side is full the light swings to the other one by itself,
// and when the last seat is taken the roster drops away and it is a poster.
//
// What it knows is in useFightBuilder, who there is to pick is FighterDeck, and
// where everything goes is lib/matchmaker/layout.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { cubicBezier, FadeIn, FadeOut, useReducedMotion } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, INK_TEXT, SURFACE } from '../../constants/colors';
import { useFightBuilder } from '../../hooks/useFightBuilder';
import { useGameSound } from '../../hooks/useGameSound';
import { useScreenChrome } from '../../hooks/useScreenChrome';
import { useVisibleArea } from '../../hooks/useVisibleArea';
import { SQUADS, type Fighter } from '../../lib/clash/clash';
import { vsOrderFor } from '../../lib/debate/vs';
import { figureOf, figureUrl } from '../../lib/game/figures';
import { fitLine } from '../../lib/game/fit';
import type { Box } from '../../lib/game/packetLayout';
import { buildLayout, stand } from '../../lib/matchmaker/layout';
import type { PickedHero, Rect, Side, Size } from '../../lib/matchmaker/types';
import { askFor, sideName } from '../../lib/matchmaker/words';
import { FRAMED, FighterFigure, type Spot } from '../clash/FighterFigure';
import { boxStyle } from '../game/packet/GuessField';
import { Rise } from '../game/packet/Rise';
import { playSound } from '../game/packet/sound';
import { InkEdges } from '../ui/InkEdges';
import { RadialBloom } from '../ui/RadialBloom';
import { Text } from '../ui/Text';
import { VsClash } from '../vs/VsClash';
import { FighterDeck } from './FighterDeck';
import { Ghost } from './Ghost';
import { SizeSwitch } from './SizeSwitch';

const isWeb = Platform.OS === 'web';
/** The site header, which the page runs under. */
const WEB_NAV = 64;
const SIDES: Side[] = ['a', 'b'];
/** A figure is about this wide for its height. */
const TYPICAL = 0.68;

/** From the card to the stage. */
const FLY_MS = 560;
/** Into it, when the feet are down. */
const DOWN_MS = 330;
/** The dice are rolled for at least this long, or it is not a roll. */
const ROLL_MS = 760;
/** Between one landing and the next. */
const BEAT_MS = 130;
const LEAVE_MS = 420;
/** Both sides close in before the VS goes off. */
const CLOSE_MS = 420;
/** The last lean before the bell. */
const GO_MS = 320;

const EXPO = cubicBezier(0.16, 1, 0.3, 1);
const THUD = {
  '0%': { transform: [{ translateY: 0 }] },
  '22%': { transform: [{ translateY: 7 }] },
  '50%': { transform: [{ translateY: -3 }] },
  '76%': { transform: [{ translateY: 1.5 }] },
  '100%': { transform: [{ translateY: 0 }] },
};
/**
 * The same again. An animation only starts over when it changes, and giving the
 * view a new key instead would load everybody standing on it a second time.
 */
const THUD_AGAIN = { ...THUD, '76%': { transform: [{ translateY: 1.4 }] } };
const SHAKE = {
  '0%': { transform: [{ translateX: 0 }, { translateY: 0 }] },
  '15%': { transform: [{ translateX: -9 }, { translateY: 5 }] },
  '32%': { transform: [{ translateX: 8 }, { translateY: -4 }] },
  '50%': { transform: [{ translateX: -5 }, { translateY: 3 }] },
  '70%': { transform: [{ translateX: 3 }, { translateY: -1 }] },
  '100%': { transform: [{ translateX: 0 }, { translateY: 0 }] },
};
const BURST = {
  from: { opacity: 0.9, transform: [{ scale: 0.3 }] },
  to: { opacity: 0, transform: [{ scale: 1.2 }] },
};
const POP = {
  '0%': { opacity: 0, transform: [{ scale: 0.6 }, { translateY: 24 }] },
  '60%': { opacity: 1, transform: [{ scale: 1.06 }, { translateY: -2 }] },
  '100%': { opacity: 1, transform: [{ scale: 1 }, { translateY: 0 }] },
};

/** Whose shape the empty seats take, until somebody real is in them. */
const SHADOWS = SQUADS.flatMap((s) => s.fighters)
  .filter((f) => f.ar !== null)
  .map((f) => f.id)
  .filter((id, i, all) => all.indexOf(id) === i);

const isSomebody = (f: Fighter | null): f is Fighter => f !== null;
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const ratioOf = (f: Fighter | null) => (f ? (f.ar ?? FRAMED) : TYPICAL);

/** Off the page: whoever has been sent home, still falling. */
interface Leaving {
  fighter: Fighter;
  side: Side;
  from: Box;
}
interface Landing {
  key: number;
  side: Side;
  at: Box;
  tint: string;
}

export interface FightBuilderProps {
  initial: { size?: Size; a?: string[]; b?: string[]; turn?: Side };
}

export function FightBuilder({ initial }: FightBuilderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const area = useVisibleArea();
  const still = useReducedMotion();
  const { sound, toggleSound } = useGameSound();
  const fight = useFightBuilder(initial);
  const { build, seats, full, ready, href, restoring } = fight;
  const { size, turn } = build;
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });

  const [rolling, setRolling] = useState(false);
  /** A roll for new opponents happens on the poster, not back at the roster. */
  const [held, setHeld] = useState(false);
  const [going, setGoing] = useState(false);
  const [leaving, setLeaving] = useState<Leaving[]>([]);
  const [landing, setLanding] = useState<Landing | null>(null);
  /** The two halves of the VS have met. */
  const [struck, setStruck] = useState(false);
  const [over, setOver] = useState<string | null>(null);
  /** Where each of them was before they were in a seat, until they set off. */
  const [origins, setOrigins] = useState<Record<string, Spot | undefined>>({});
  const poster = full || held;
  if (struck && !full) setStruck(false);

  const { width, height } = area;
  const top = insets.top + (isWeb ? WEB_NAV : 4);
  const room = useMemo(
    () => ({ width, height, top, bottom: insets.bottom, size, keyboard: area.keyboard }),
    [width, height, top, insets.bottom, size, area.keyboard],
  );
  const layout = useMemo(() => buildLayout({ ...room, turn, full: poster }), [room, turn, poster]);
  const { wide } = layout;
  /** The largest anybody is ever drawn here, so that nothing is ever scaled up. */
  const base = useMemo(() => {
    const one = buildLayout({ ...room, size: 1, turn: 'a', full: true, keyboard: false });
    return { w: one.shots.a.w, h: one.shots.a.h };
  }, [room]);

  const placed = useMemo(
    () => ({
      a: stand(layout.shots.a, seats.a.map(ratioOf), false),
      b: stand(layout.shots.b, seats.b.map(ratioOf), true),
    }),
    [layout, seats],
  );
  const now = useRef({ seats, placed, sound });
  useEffect(() => {
    now.current = { seats, placed, sound };
  });

  /** The very picture the figure will ask for, so that fetching it early counts. */
  const fetchFigure = useCallback(
    ({ id }: PickedHero) => {
      const ar = figureOf(id)?.ar;
      return ar ? Image.prefetch(figureUrl(id, Math.min(base.h * ar, base.w))) : null;
    },
    [base],
  );

  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const later = useCallback((ms: number, run: () => void) => {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      run();
    }, ms);
    timers.current.add(timer);
  }, []);
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);

  // Back from the fight, everybody is where they were left.
  useFocusEffect(
    useCallback(() => {
      setGoing(false);
    }, []),
  );

  // ── coming and going ──────────────────────────────────────────────────────
  const thud = useCallback((volume: number) => {
    if (isWeb && now.current.sound) playSound('slap', volume);
    if (!isWeb) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, []);

  const touchDown = useCallback(
    (id: string, volume = 0.8) => {
      for (const side of SIDES) {
        const i = now.current.seats[side].findIndex((f) => f?.id === id);
        const f = now.current.seats[side][i];
        const at = now.current.placed[side][i];
        if (!f || !at) continue;
        setLanding((was) => ({ key: (was?.key ?? 0) + 1, side, at, tint: f.tint }));
        thud(volume);
      }
    },
    [thud],
  );

  const pick = useCallback(
    (hero: PickedHero, from: Rect) => {
      if (rolling || going) return;
      const h = from.w * 1.35;
      setOrigins((all) => ({
        ...all,
        [hero.id]: {
          x: from.x + from.w / 2 - (h * TYPICAL) / 2,
          y: from.y - area.top + from.h - h,
          w: h * TYPICAL,
          h,
          rot: from.x + from.w / 2 < width / 2 ? -7 : 7,
          z: 60,
        },
      }));
      fight.pick(hero);
      if (isWeb && sound) playSound('peel', 0.5);
      if (!isWeb) void Haptics.selectionAsync();
      const setOff = () => {
        setOrigins((all) => ({ ...all, [hero.id]: undefined }));
        if (!still) later(DOWN_MS, () => touchDown(hero.id));
      };
      // They cross the page as themselves, so their picture has to be here first.
      // Not for ever, though: a slow line gets the move without the picture.
      void Promise.race([fetchFigure(hero), wait(450)])
        .catch(() => {})
        .then(() => wait(still ? 0 : 40))
        .then(setOff);
    },
    [rolling, going, area.top, width, fight, sound, still, later, touchDown, fetchFigure],
  );

  const drop = useCallback(
    (id: string) => {
      if (rolling || going) return;
      for (const side of SIDES) {
        const i = seats[side].findIndex((f) => f?.id === id);
        const f = seats[side][i];
        const from = placed[side][i];
        if (!f || !from || still) continue;
        setLeaving((all) => [
          ...all.filter((l) => l.fighter.id !== id),
          { fighter: f, side, from },
        ]);
        later(LEAVE_MS, () => setLeaving((all) => all.filter((l) => l.fighter.id !== id)));
      }
      setOver(null);
      fight.drop(id);
      if (!isWeb) void Haptics.selectionAsync();
    },
    [rolling, going, seats, placed, still, fight, later],
  );

  /** In over the top of their own seats, one after another. */
  const fallIn = useCallback(
    (side: Side, heroes: PickedHero[], open: number[], start: number) => {
      const at = now.current.placed[side];
      const set: Record<string, Spot | undefined> = {};
      heroes.forEach((h, k) => {
        const b = at[open[k]];
        if (b) set[h.id] = { ...b, y: b.y - b.h * 0.35, opacity: 0, rot: side === 'a' ? -6 : 6, z: 40 }; // prettier-ignore
        later(60 + (start + k) * BEAT_MS, () => {
          setOrigins((all) => ({ ...all, [h.id]: undefined }));
          if (!still) later(DOWN_MS * 0.8, () => touchDown(h.id, 0.55));
        });
      });
      return set;
    },
    [later, still, touchDown],
  );

  const openSeats = (side: Side) =>
    now.current.seats[side].flatMap((f, i) => (f === null ? [i] : []));

  const roll = useCallback(async () => {
    if (rolling || going) return;
    setRolling(true);
    if (isWeb && sound) playSound('peel', 0.8);
    const [dealt] = await Promise.all([fight.deal(), wait(still ? 0 : ROLL_MS)]);
    await Promise.race([Promise.all([...dealt.a, ...dealt.b].map(fetchFigure)), wait(700)]).catch(
      () => {},
    );
    setOrigins((all) => ({
      ...all,
      ...fallIn('a', dealt.a, openSeats('a'), 0),
      ...fallIn('b', dealt.b, openSeats('b'), dealt.a.length),
    }));
    fight.seat(dealt);
    setRolling(false);
    setHeld(false);
  }, [rolling, going, sound, fight, still, fallIn, fetchFigure]);

  const team = useCallback(
    (squadId: string) => {
      const squad = SQUADS.find((s) => s.id === squadId);
      if (!squad || rolling || going) return;
      const taken = new Set([...seats.a, ...seats.b].filter(isSomebody).map((f) => f.id));
      const open = openSeats(turn);
      const heroes = squad.fighters.filter((f) => !taken.has(f.id)).slice(0, open.length);
      setOrigins((all) => ({ ...all, ...fallIn(turn, heroes, open, 0) }));
      fight.pickTeam(squadId);
    },
    [rolling, going, seats, turn, fight, fallIn],
  );

  // New opponents: the old ones leave, and the roll starts as soon as their seats are empty.
  const [again, setAgain] = useState(false);
  const rival = () => {
    if (rolling || going) return;
    setHeld(true);
    setAgain(true);
    seats.b.forEach((f) => f && drop(f.id));
  };
  useEffect(() => {
    if (!again || seats.b.some(isSomebody)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the roll can only start once the reducer has emptied the seats, which is this render
    setAgain(false);
    void roll();
  }, [again, seats.b, roll]);

  const startOver = () => {
    if (rolling || going) return;
    [...seats.a, ...seats.b].forEach((f) => f && drop(f.id));
    fight.clear();
  };

  const go = () => {
    if (!href || going || rolling) return;
    setGoing(true);
    thud(1);
    later(still ? 0 : GO_MS, () => router.push(href as Parameters<typeof router.push>[0]));
  };

  // ── drawing it ────────────────────────────────────────────────────────────
  const frame = { width, height, top: area.top };
  if (!area.ready) {
    return (
      <View style={[styles.page, isWeb && styles.unmeasured]}>
        <Text role="heading" aria-level={1} style={styles.unseen}>
          Build your own fight
        </Text>
      </View>
    );
  }

  const names = {
    a: sideName(seats.a.filter(isSomebody).map((f) => f.name)),
    b: sideName(seats.b.filter(isSomebody).map((f) => f.name)),
  };
  const ask = askFor({
    size,
    turn,
    open: seats[turn].filter((f) => f === null).length,
    captain: {
      a: seats.a.find(isSomebody)?.name ?? null,
      b: seats.b.find(isSomebody)?.name ?? null,
    },
  });
  const dice = build.a.length + build.b.length === 0 ? 'Surprise me' : 'Fill the rest';
  const bloom = Math.max(width, height) * (wide ? 0.8 : poster ? 1.1 : 0.95);
  const order = vsOrderFor(seats.a.filter(isSomebody), seats.b.filter(isSomebody));
  const first = (side: Side) => seats[side].findIndex((f) => f === null);
  const nameFit = Math.min(
    ...SIDES.map((s) => fitLine(names[s] || 'Fighter', layout.names[s].w, layout.nameSize)),
  );

  return (
    <View style={[styles.page, isWeb && styles.pageWeb, frame]}>
      {/* The light on each side: their painting's own colour, once there is somebody. */}
      {SIDES.map((side) => {
        const lead = seats[side].find(isSomebody);
        const s = layout.shots[side];
        const on = poster || turn === side;
        if (!lead && !on) return null;
        const tint = lead?.tint ?? '#2c6173';
        return (
          <Animated.View
            key={`${side}${tint}`}
            entering={still ? undefined : FadeIn.duration(520)}
            exiting={still ? undefined : FadeOut.duration(420)}
            pointerEvents="none"
            style={[
              styles.at,
              {
                width: bloom,
                height: bloom,
                transform: [
                  { translateX: s.x + s.w / 2 - bloom / 2 },
                  { translateY: s.y + s.h * 0.55 - bloom / 2 },
                ],
              },
              moving(still, 620),
            ]}
          >
            <Animated.View style={[{ opacity: on ? 1 : 0.4 }, moving(still, 420, 'opacity')]}>
              <RadialBloom color={tint} size={bloom} opacity={lead ? 0.62 : 0.42} />
            </Animated.View>
          </Animated.View>
        );
      })}
      <InkEdges height={height} />

      <SizeSwitch at={layout.sizes} size={size} onSize={fight.setSize} still={still} />
      <Pressable
        onPress={
          isWeb
            ? toggleSound
            : () => (router.canGoBack() ? router.back() : router.replace('/versus'))
        }
        role="button"
        accessibilityLabel={isWeb ? (sound ? 'Turn sound off' : 'Turn sound on') : 'Back'}
        style={({ pressed }) => [styles.tool, boxStyle(layout.tool), pressed && styles.pressed]}
      >
        <Ionicons
          name={isWeb ? (sound ? 'volume-high' : 'volume-mute') : 'chevron-back'}
          size={22}
          color={INK_TEXT.muted}
        />
      </Pressable>

      {layout.title ? (
        <View
          role="heading"
          aria-level={1}
          aria-live="polite"
          style={[styles.centre, boxStyle(layout.title)]}
        >
          <Rise key={ask} still={still}>
            <Text
              numberOfLines={1}
              style={[styles.flame, line(fitLine(ask, layout.title.w, layout.title.size))]}
            >
              {ask}
            </Text>
          </Rise>
        </View>
      ) : (
        <Text role="heading" aria-level={1} aria-live="polite" style={styles.unseen}>
          {names.a} against {names.b}
        </Text>
      )}

      <Animated.View
        pointerEvents={poster ? 'none' : 'auto'}
        aria-hidden={poster}
        style={[
          styles.at,
          {
            width: layout.deck.w,
            height: layout.deck.h,
            opacity: poster ? 0 : 1,
            transform: [{ translateX: layout.deck.x }, { translateY: layout.deck.y }],
          },
          moving(still, poster ? 460 : 560, ['transform', 'opacity']),
        ]}
      >
        {/* Once it is away nothing in it can be focused, or the browser would scroll to it. */}
        <View style={[styles.fill, isWeb && (poster ? styles.away : styles.back)]}>
          <FighterDeck
            deck={fight.deck}
            build={build}
            columns={layout.columns}
            tile={layout.tile}
            gap={layout.gap}
            inset={layout.inset}
            padBottom={height - layout.bar.y + 20}
            teams={size > 1}
            still={still}
            onPick={pick}
            onDrop={drop}
            onTeam={team}
          />
        </View>
        <LinearGradient
          pointerEvents="none"
          colors={[`${SURFACE.ink}00`, `${SURFACE.ink}d9`, SURFACE.ink]}
          locations={[0, 0.62, 1]}
          style={[styles.melt, { height: height - layout.bar.y + 34 }]}
        />
      </Animated.View>

      {/* Everybody on the page. Over the deck, because that is where they come from. */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          struck && poster && !still
            ? ({ animationName: SHAKE, animationDuration: 340 } as StyleProp<ViewStyle>)
            : null,
        ]}
      >
        {/* A layer of their own, so that nobody who is here is ever behind somebody who is not. */}
        <View style={StyleSheet.absoluteFill}>
          {SIDES.map((side) =>
            seats[side].map((f, i) =>
              f || !placed[side][i] ? null : (
                <Ghost
                  key={`${side}${i}`}
                  at={placed[side][i]}
                  z={placed[side][i].z}
                  people={SHADOWS}
                  first={i * 3 + (side === 'a' ? 1 : 8)}
                  next={turn === side && first(side) === i}
                  rolling={rolling}
                  mirror={side === 'b'}
                  still={still}
                />
              ),
            ),
          )}
        </View>
        {landing && !still ? (
          <Animated.View
            key={`burst${landing.key}`}
            style={[
              styles.at,
              {
                left: landing.at.x + landing.at.w / 2 - landing.at.h * 0.7,
                top: landing.at.y + landing.at.h * 0.5 - landing.at.h * 0.7,
              },
              {
                animationName: BURST,
                animationDuration: 460,
                animationTimingFunction: EXPO,
                animationFillMode: 'forwards',
              } as object,
            ]}
          >
            <RadialBloom color={COLORS.beige} size={landing.at.h * 1.4} opacity={0.8} />
          </Animated.View>
        ) : null}
        {SIDES.map((side) => (
          <Animated.View
            key={side}
            style={[
              StyleSheet.absoluteFill,
              landing?.side === side && !still
                ? ({
                    animationName: landing.key % 2 ? THUD : THUD_AGAIN,
                    animationDuration: 320,
                  } as StyleProp<ViewStyle>)
                : null,
            ]}
          >
            {seats[side].map((f, i) => {
              const at = placed[side][i];
              if (!f || !at) return null;
              const from = origins[f.id];
              const back = !poster && turn !== side;
              const spot: Spot = from ?? {
                ...at,
                light: over === f.id ? 1.12 : back ? 0.62 : 1,
                ms: poster ? CLOSE_MS + 120 : FLY_MS,
              };
              return (
                <FighterFigure
                  key={f.id}
                  fighter={f}
                  spot={spot}
                  base={base}
                  facing={side === 'a' ? 1 : -1}
                  act={going ? 'lunge' : 'none'}
                  way={LEAN[side]}
                  still={still}
                />
              );
            })}
          </Animated.View>
        ))}
        {leaving.map((l) => (
          <Falling key={l.fighter.id} {...l} base={base} floor={height} />
        ))}
      </Animated.View>

      {layout.named
        ? SIDES.map((side) => {
            const empty = names[side] === '';
            const words = empty ? (side === 'a' ? 'You' : 'Them') : names[side];
            return (
              <View
                key={side}
                pointerEvents="none"
                style={[styles.centre, boxStyle(layout.names[side])]}
              >
                <Rise key={`${words}${poster}`} still={still} delay={poster ? 160 : 0}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.flame,
                      line(empty ? Math.min(23, nameFit) : nameFit),
                      (empty || (!poster && turn !== side)) && styles.quiet,
                    ]}
                  >
                    {words}
                  </Text>
                </Rise>
              </View>
            );
          })
        : null}

      {/* What can be touched on the stage: anybody, to send them home, and an empty side. */}
      {SIDES.map((side) => (
        <View key={side} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          {poster ? null : (
            <Pressable
              onPress={() => fight.setTurn(side)}
              disabled={turn === side || first(side) === -1}
              role="button"
              aria-hidden={turn === side || first(side) === -1}
              tabIndex={turn === side || first(side) === -1 ? -1 : 0}
              accessibilityLabel={side === 'a' ? 'Pick for your side' : 'Pick for their side'}
              style={[styles.at, boxStyle(layout.halves[side])]}
            />
          )}
          {placed[side]
            .map((at, i) => ({ at, f: seats[side][i] }))
            .filter((s): s is { at: (typeof placed)['a'][number]; f: Fighter } => s.f !== null)
            .sort((x, y) => x.at.z - y.at.z)
            .map(({ at, f }) => (
              <Pressable
                key={f.id}
                onPress={() => drop(f.id)}
                onHoverIn={() => setOver(f.id)}
                onHoverOut={() => setOver((id) => (id === f.id ? null : id))}
                onFocus={() => setOver(f.id)}
                onBlur={() => setOver((id) => (id === f.id ? null : id))}
                role="button"
                accessibilityLabel={`Swap ${f.name}`}
                style={[styles.at, styles.person, boxStyle(at)]}
              >
                {over === f.id && wide ? (
                  <Animated.View entering={FadeIn.duration(120)} style={styles.swap}>
                    <Ionicons name="close" size={18} color={COLORS.deepNavy} />
                  </Animated.View>
                ) : null}
              </Pressable>
            ))}
        </View>
      ))}

      {full && !rolling && href ? (
        <View
          key={href}
          pointerEvents="none"
          style={[styles.at, { left: layout.vs.x, top: layout.vs.y }]}
        >
          <VsClash
            order={order}
            width={layout.vs.w}
            from={{ x: 0, y: wide ? -height * 0.16 : 0, scale: wide ? 1.7 : 1.5 }}
            apart={going}
            delay={still ? 0 : CLOSE_MS}
            loud
            onStrike={() => setStruck(true)}
          />
        </View>
      ) : null}

      <View pointerEvents="box-none" style={[styles.bar, boxStyle(layout.bar)]}>
        {restoring ? (
          <ActivityIndicator color={COLORS.orange} accessibilityLabel="Finding your fighters" />
        ) : poster ? (
          full ? (
            <Animated.View
              key="go"
              style={[
                styles.row,
                still
                  ? null
                  : ({
                      animationName: POP,
                      animationDuration: 460,
                      animationDelay: CLOSE_MS + 260,
                      animationTimingFunction: EXPO,
                      animationFillMode: 'both',
                    } as object),
              ]}
            >
              <Round
                icon="shuffle"
                label={size === 1 ? 'New rival' : 'New rivals'}
                onPress={rival}
              />
              <Pressable
                onPress={go}
                role="button"
                accessibilityLabel="Fight"
                style={({ pressed }) => [styles.fight, pressed && styles.pressed]}
              >
                <Text style={styles.fightText}>Fight</Text>
              </Pressable>
              <Round icon="refresh" label="Start over" onPress={startOver} />
            </Animated.View>
          ) : null
        ) : area.keyboard ? null : (
          <View style={styles.row}>
            <Pressable
              onPress={() => void roll()}
              disabled={rolling}
              role="button"
              accessibilityLabel={dice}
              style={({ pressed }) => [styles.dice, pressed && styles.pressed]}
            >
              <Ionicons name="shuffle" size={20} color={COLORS.beige} />
              <Text style={styles.diceText}>{dice}</Text>
            </Pressable>
            {ready ? (
              <Pressable
                onPress={go}
                role="button"
                style={({ pressed }) => [styles.dice, styles.early, pressed && styles.pressed]}
              >
                <Text style={[styles.diceText, styles.earlyText]}>
                  Fight {build.a.length} v {build.b.length}
                </Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
}

const LEAN: Record<Side, { x: number; y: number }> = { a: { x: 1, y: 0 }, b: { x: -1, y: 0 } };

/** Everything that moves house here does it the same way. */
const moving = (still: boolean, ms: number, what: string | string[] = 'transform') =>
  ({
    transitionProperty: what,
    transitionDuration: still ? 0 : ms,
    transitionTimingFunction: EXPO,
  }) as object;

const line = (fontSize: number) => ({ fontSize, lineHeight: Math.ceil(fontSize * 1.26) });

/** Sent home: off the bottom of the page, and gone before their card has them back. */
function Falling({
  fighter,
  side,
  from,
  base,
  floor,
}: Leaving & { base: { w: number; h: number }; floor: number }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setGone(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const spot: Spot = gone
    ? {
        ...from,
        y: floor + 40,
        rot: side === 'a' ? -24 : 24,
        opacity: 0,
        z: 70,
        move: 'drop',
        ms: LEAVE_MS,
      }
    : { ...from, z: 70 };
  return (
    <FighterFigure
      fighter={fighter}
      spot={spot}
      base={base}
      facing={side === 'a' ? 1 : -1}
      way={LEAN[side]}
      still={false}
    />
  );
}

function Round({
  icon,
  label,
  onPress,
}: {
  icon: 'shuffle' | 'refresh';
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      role="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.round, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={22} color={COLORS.beige} />
      <Text style={styles.roundText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: SURFACE.ink, overflow: 'hidden' },
  // Follows the visible part of the window, so nothing on it ever scrolls.
  // `clip`, because a page that is only `hidden` can still be scrolled by a script
  // or by focus landing on something below the fold.
  pageWeb: { position: 'fixed', left: 0, flex: 0, overflow: 'clip' } as object,
  unmeasured: { minHeight: '100vh' } as object,
  unseen: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  at: { position: 'absolute' },
  fill: { flex: 1 },
  back: { visibility: 'visible' } as object,
  away: {
    visibility: 'hidden',
    transitionProperty: 'visibility',
    transitionDuration: '0s',
    transitionDelay: '460ms',
  } as object,
  centre: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  flame: { fontFamily: 'Flame-Regular', color: INK_TEXT.primary, textAlign: 'center' },
  quiet: { color: INK_TEXT.muted },
  tool: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  melt: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  person: { alignItems: 'center', outlineStyle: 'none' } as object,
  swap: {
    marginTop: 12,
    width: 36,
    height: 36,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.beige,
  },
  bar: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  dice: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingLeft: 20,
    paddingRight: 24,
    borderRadius: 999,
    backgroundColor: '#21424f',
  },
  diceText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: COLORS.beige },
  early: { paddingLeft: 24, backgroundColor: COLORS.orange },
  earlyText: { color: COLORS.deepNavy },
  fight: {
    height: 60,
    minWidth: 168,
    paddingHorizontal: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.orange,
  },
  fightText: {
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: COLORS.deepNavy,
  },
  round: { width: 84, height: 60, alignItems: 'center', justifyContent: 'center', gap: 3 },
  roundText: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: INK_TEXT.muted },
  pressed: { transform: [{ scale: 0.95 }] },
});
