// A team battle: take a side, then send somebody out for each of five tests.
//
// The ten stickers are the whole show. They are mounted once and stay for the
// battle, and this works out where each one belongs at any moment: standing in
// its squad, held in your hand, out on the stage, up on the scoreboard for a
// round it won, or on the floor. Everything between those places is a transition
// inside FighterFigure, so there is no sequence to keep in step.
//
// Positions come from lib/clash/clashLayout, the rules from lib/clash/clash, and
// the state from useClash. Shared by the daily battle and drafted ones.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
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
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, INK_TEXT, SURFACE } from '../../constants/colors';
import { useClash, type Side } from '../../hooks/useClash';
import { useGameSound } from '../../hooks/useGameSound';
import { useScreenChrome } from '../../hooks/useScreenChrome';
import { useVisibleArea } from '../../hooks/useVisibleArea';
import { statFor, type Squad } from '../../lib/clash/clash';
import { clashLayout, groupShot, handSlots, type Label } from '../../lib/clash/clashLayout';
import type { Box } from '../../lib/game/packetLayout';
import { figureUrl } from '../../lib/game/figures';
import { shareLink } from '../../lib/share';
import { boxStyle } from '../game/packet/GuessField';
import { BALANCED, Rise } from '../game/packet/Rise';
import { playSound } from '../game/packet/sound';
import { InkEdges } from '../ui/InkEdges';
import { RadialBloom } from '../ui/RadialBloom';
import { Text } from '../ui/Text';
import { ClashEnding } from './ClashEnding';
import { vsOrderFor } from '../../lib/debate/vs';
import { VsClash } from '../vs/VsClash';
import { TEST_ART, faceUrl, hitSticker, testIcon, testSticker } from './clashArt';
import { fitLine } from '../../lib/game/fit';
import { Climb, climbTime } from './Climb';
import { FRAMED, FighterFigure, type Act, type Spot } from './FighterFigure';

/** The floating site header. Native has none, and the page starts at the notch. */
const WEB_NAV = 64;
const isWeb = Platform.OS === 'web';

/** A card leaves the hand and lands on the stage. */
const FLY_MS = 460;
/** Both numbers are in, and nobody has moved yet. */
const HOLD_MS = 180;
/** From leaning back to touching. */
const LUNGE_MS = 380;
/** Long enough to read who won and why, and no longer. */
const AFTER_MS = 1500;

/** Steps inside a round once somebody has been sent. */
const FLYING = 0;
const CLIMBING = 1;
const LUNGING = 2;
const HIT = 3;

const SLAM = {
  '0%': { opacity: 0, transform: [{ scale: 2.4 }, { rotate: '-16deg' }] },
  '55%': { opacity: 1, transform: [{ scale: 0.9 }, { rotate: '-3deg' }] },
  '78%': { opacity: 1, transform: [{ scale: 1.05 }, { rotate: '-7deg' }] },
  '100%': { opacity: 1, transform: [{ scale: 1 }, { rotate: '-6deg' }] },
};
const FLASH = {
  from: { opacity: 0.85, transform: [{ scale: 0.35 }] },
  to: { opacity: 0, transform: [{ scale: 1.25 }] },
};
const SHAKE = {
  '0%': { transform: [{ translateX: 0 }, { translateY: 0 }] },
  '15%': { transform: [{ translateX: -9 }, { translateY: 5 }] },
  '32%': { transform: [{ translateX: 8 }, { translateY: -4 }] },
  '50%': { transform: [{ translateX: -5 }, { translateY: 3 }] },
  '70%': { transform: [{ translateX: 3 }, { translateY: -1 }] },
  '100%': { transform: [{ translateX: 0 }, { translateY: 0 }] },
};
const EXPO = cubicBezier(0.16, 1, 0.3, 1);

const buzz = (kind: 'send' | 'hit' | 'won') => {
  if (isWeb) return;
  if (kind === 'send') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  else if (kind === 'hit') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  else void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
};

export interface ClashGameProps {
  squads: [Squad, Squad];
  /** Where a shared result points, when it is not one of the standing pairs. */
  link?: string;
  /** Back to the builder, for a battle somebody put together themselves. */
  onEdit?: () => void;
}

/** It goes off big, and settles where it is. */
const VS_FROM = { x: 0, y: 0, scale: 1.5 };
const SIDE_OF = ['a', 'b'] as const;

export function ClashGame({ squads, link, onEdit }: ClashGameProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const area = useVisibleArea();
  const reduced = useReducedMotion();
  const { sound, toggleSound } = useGameSound();
  const game = useClash(squads);
  const { set, picks, outcomes, hand, rounds } = game;

  /** Rounds the screen has finished showing, which trails the ones decided. */
  const [seen, setSeen] = useState(0);
  const [step, setStep] = useState(FLYING);
  const [hover, setHover] = useState<number | null>(null);
  const [leaning, setLeaning] = useState<Side | null>(null);

  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });

  // A battle that was already under way opens where it was left. Adjusted while
  // rendering, so the finished rounds are never drawn as if about to happen.
  const [opened, setOpened] = useState(false);
  if (game.loaded && !opened) {
    setOpened(true);
    setSeen(game.restored);
  }

  const fighting = picks.length > seen;
  const over = game.finished && !fighting;
  const order = useMemo(() => vsOrderFor(...squads.map((s) => s.fighters)), [squads]);
  const phase = !set ? 'pick' : over ? 'done' : 'play';
  const round = Math.min(seen, rounds - 1);

  const { width, height } = area;
  const top = insets.top + (isWeb ? WEB_NAV : 4);
  const layout = useMemo(
    () => clashLayout({ width, height, top, bottom: insets.bottom, rounds }),
    [width, height, top, insets.bottom, rounds],
  );
  const { wide } = layout;

  // Upright, you are always the near side. Side by side, you stay on the side you
  // chose, so picking the squad on the right does not make everyone change ends.
  const near = !set || !wide || set.side === 0;
  const field = useMemo(
    () =>
      near
        ? layout
        : {
            mine: layout.theirs,
            theirs: layout.mine,
            mineLabel: layout.theirsLabel,
            theirsLabel: layout.mineLabel,
          },
    [near, layout],
  );
  const endFacing = wide ? -1 : 1;

  const test = set?.plan.tests[round];
  const foe = set ? set.plan.foes[round] : 0;
  const pick = fighting ? picks[round] : null;
  const result = fighting ? outcomes[round] : null;
  const mineNow = set && pick !== null ? set.mine.fighters[pick] : null;
  const foeNow = set?.theirs.fighters[foe] ?? null;
  const mineStat = mineNow && test ? statFor(mineNow, test) : 0;
  const foeStat = foeNow && test ? statFor(foeNow, test) : 0;

  // ── the round, once somebody is sent ──────────────────────────────────────
  useEffect(() => {
    // The lettering has a third of a second to be there, so it is fetched early.
    if (set) void Image.prefetch(set.plan.tests.map(hitSticker));
  }, [set]);

  const slap = useCallback(
    (kind: 'peel' | 'slap', volume = 1) => {
      if (isWeb && sound) playSound(kind, volume);
    },
    [sound],
  );
  // Read when a timer fires, so switching the sound off mid-round does not restart it.
  const slapNow = useRef(slap);
  useEffect(() => {
    slapNow.current = slap;
  }, [slap]);
  const climbs = climbTime(Math.max(mineStat, foeStat));
  useEffect(() => {
    if (!fighting) return;
    const next = () => {
      setSeen((n) => n + 1);
      setStep(FLYING);
    };
    if (reduced) {
      const still = [setTimeout(() => setStep(HIT), 0), setTimeout(next, AFTER_MS + 600)];
      return () => still.forEach(clearTimeout);
    }
    const lunge = FLY_MS + climbs + HOLD_MS;
    const timers = [
      setTimeout(() => {
        setStep(CLIMBING);
        slapNow.current('slap', 0.7);
      }, FLY_MS),
      setTimeout(() => setStep(LUNGING), lunge),
      setTimeout(() => {
        setStep(HIT);
        slapNow.current('slap', 1.4);
        buzz('hit');
      }, lunge + LUNGE_MS),
      setTimeout(next, lunge + LUNGE_MS + AFTER_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [fighting, round, reduced, climbs]);

  const skip = useCallback(() => {
    setSeen(picks.length);
    setStep(FLYING);
  }, [picks.length]);

  const send = (fighter: number) => {
    if (fighting || phase !== 'play') return;
    setHover(null);
    buzz('send');
    slap('peel', 0.8);
    game.send(fighter);
  };
  const take = (side: Side) => {
    setSeen(0);
    setStep(FLYING);
    setLeaning(null);
    buzz('send');
    slap('peel');
    game.take(side);
  };
  const won = game.score.mine > game.score.theirs;
  useEffect(() => {
    if (over && won && game.restored < rounds) buzz('won');
  }, [over, won, game.restored, rounds]);

  // ── where all ten belong ──────────────────────────────────────────────────
  const shots = useMemo(() => {
    const ratios = squads.map((s) => s.fighters.map((f) => f.ar ?? FRAMED));
    return {
      pick: [
        groupShot(layout.pick.shots[0], ratios[0], false),
        groupShot(layout.pick.shots[1], ratios[1], true),
      ],
      end: [
        // Looking in at the score, wherever that is.
        groupShot(layout.end.shot, ratios[0], endFacing < 0),
        groupShot(layout.end.shot, ratios[1], endFacing < 0),
      ],
    };
  }, [squads, layout, endFacing]);
  const slots = useMemo(() => handSlots(layout.hand, Math.max(1, hand.length)), [layout, hand]);
  const base = useMemo(() => {
    const boxes = [layout.mine, ...shots.pick.flat(), ...shots.end.flat()];
    return { w: Math.max(...boxes.map((b) => b.w)), h: Math.max(...boxes.map((b) => b.h)) };
  }, [layout, shots]);

  const floor = (b: Box, lean: number): Spot => ({
    ...b,
    x: b.x + lean * b.w * 0.35,
    y: height + 40,
    rot: lean * 34,
    z: 1,
    move: 'drop',
    ms: 620,
  });

  function spotFor(side: Side, i: number): Spot {
    const shot = shots.pick[side][i];
    if (!set) {
      const out = leaning !== null && leaning !== side;
      const lift = leaning === side ? 1.05 : 1;
      return {
        x: shot.x - (shot.w * (lift - 1)) / 2,
        y: shot.y - shot.h * (lift - 1),
        w: shot.w * lift,
        h: shot.h * lift,
        z: shot.z,
        light: out ? 0.4 : LIT[Math.min(i, LIT.length - 1)],
        ms: 420,
        delay: i * 18,
      };
    }
    const home = side === set.side;
    const lean = home === near ? -1 : 1;
    if (over) {
      const winners = won || game.score.mine === game.score.theirs ? set.side : other(set.side);
      if (side === winners) {
        const light = LIT[Math.min(i, LIT.length - 1)];
        return { ...shots.end[side][i], light, ms: 760, delay: 90 + i * 70 };
      }
      return { ...floor(home ? field.mine : field.theirs, lean), opacity: 0 };
    }
    const stage = home ? field.mine : field.theirs;
    const slot = home ? hand.indexOf(i) : -1;
    const onStage = home ? pick === i : foe === i;
    if (onStage) {
      const beaten = step === HIT && result === (home ? 'loss' : 'win');
      if (beaten) return { ...floor(stage, lean), z: 12, delay: 330 };
      // The next opponent lets the last one leave first.
      const wait = home ? 0 : seen === 0 ? 420 : 160;
      return { ...stage, z: home ? 11 : 10, ms: home ? FLY_MS : 560, delay: wait };
    }
    if (slot >= 0) {
      const up = hover === i ? layout.hand.card.h * 0.09 : 0;
      const dealt = seen === 0 && picks.length === 0;
      return {
        ...slots[slot],
        y: slots[slot].y - up,
        z: 20,
        ms: hover === i || !dealt ? 320 : 620,
        delay: dealt && hover === null ? 60 + slot * 55 : 0,
      };
    }
    // Been and gone: up on the board if they won it, on the floor if not.
    const list = home ? picks : set.plan.foes;
    const last = list.lastIndexOf(i, seen - 1);
    if (last >= 0) {
      const took = outcomes[last] === (home ? 'win' : 'loss');
      if (took) return { ...layout.tests[last], z: 6, ms: 620 };
      return { ...floor(stage, lean), opacity: 0 };
    }
    return { ...shot, x: lean > 0 ? width + 60 : -shot.w - 60, rot: lean * 14, z: 1, ms: 520 };
  }

  const actFor = (side: Side, i: number): Act => {
    if (!set || !fighting) return 'none';
    const home = side === set.side;
    if (home ? pick !== i : foe !== i) return 'none';
    if (step === LUNGING) return 'lunge';
    if (step !== HIT) return 'none';
    if (result === 'draw') return 'reel';
    return result === (home ? 'win' : 'loss') ? 'win' : 'reel';
  };

  // ── the words ─────────────────────────────────────────────────────────────
  const art = test ? TEST_ART[test] : null;
  const victor = result === 'win' ? mineNow : foeNow;
  const line =
    fighting && step === HIT
      ? result === 'draw'
        ? 'Nothing between them'
        : `${victor?.name} ${art?.won}`
      : art?.ask;
  // Always one line, whoever it names.
  const wordSize = fitLine(line ?? '', layout.word.w, layout.word.size);
  const teamSize = Math.min(
    ...squads.map((s) =>
      fitLine(s.name, layout.pick.names[0].w - (wide ? 0 : 88), layout.pick.nameSize),
    ),
  );

  const bigNames = wide && layout.hand.h - layout.hand.card.h > 40;
  /** Somebody will fight twice, so they cannot stay up on the scoreboard. */
  const again = squads.some((s) => s.fighters.length < rounds);

  const frame = { width, height, top: area.top };
  const bloom = Math.max(width, height) * (wide ? 0.95 : 1.15);
  const glow = (b: Box) => ({
    left: b.x + b.w / 2 - bloom / 2,
    top: b.y + b.h / 2 - bloom / 2,
  });
  const centre = {
    x: (layout.mine.x + layout.mine.w / 2 + layout.theirs.x + layout.theirs.w / 2) / 2,
    y: (layout.mine.y + layout.mine.h / 2 + layout.theirs.y + layout.theirs.h / 2) / 2,
  };
  /** Yours is the slot to fill, and on a phone the opponent covers half of it. */
  const slotText = wide
    ? field.mine
    : {
        ...layout.mine,
        y: layout.theirs.y + layout.theirs.h,
        h: layout.mine.y + layout.mine.h - layout.theirs.y - layout.theirs.h,
      };
  const hitW = Math.min(layout.mine.w * (wide ? 0.95 : 1.15), 460);
  const title = `${squads[0].name} against ${squads[1].name}`;

  if (!area.ready) {
    return (
      <View style={[styles.page, isWeb && styles.unmeasured]}>
        {/* Pre-rendered on a different day, so it cannot say who is fighting yet. */}
        <Text role="heading" aria-level={1} style={styles.unseen}>
          Team battle
        </Text>
      </View>
    );
  }

  const lights: { key: string; at: Box; tint: string; on: boolean }[] =
    phase === 'pick'
      ? squads.map((s, i) => ({
          key: `s${s.id}`,
          at: layout.pick.shots[i],
          tint: s.fighters[0].tint,
          on: leaning === null || leaning === i,
        }))
      : phase === 'done'
        ? [
            {
              key: 'end',
              at: layout.end.shot,
              tint: (won || !set ? set?.mine : set.theirs)?.fighters[0].tint ?? SURFACE.ink,
              on: true,
            },
          ]
        : [
            ...(foeNow
              ? [{ key: `t${foeNow.id}`, at: field.theirs, tint: foeNow.tint, on: true }]
              : []),
            ...(mineNow
              ? [{ key: `m${mineNow.id}`, at: field.mine, tint: mineNow.tint, on: true }]
              : []),
          ];

  return (
    <View style={[styles.page, isWeb && styles.pageWeb, frame]}>
      {lights.map((l) => (
        <Animated.View
          key={l.key}
          entering={reduced ? undefined : FadeIn.duration(500)}
          exiting={reduced ? undefined : FadeOut.duration(400)}
          style={[styles.at, glow(l.at)]}
          pointerEvents="none"
        >
          <View style={{ opacity: l.on ? 1 : 0.35 }}>
            <RadialBloom color={l.tint} size={bloom} opacity={0.58} />
          </View>
        </Animated.View>
      ))}
      <InkEdges height={height} />

      <Text role="heading" aria-level={1} style={styles.unseen}>
        {title}
      </Text>

      {/* The running order, and then the score: a round is taken by whoever's face is on it. */}
      {phase === 'play' && set
        ? set.plan.tests.map((t, r) => {
            const now = r === round;
            const taken = r < seen ? outcomes[r] : null;
            const b = layout.tests[r];
            return (
              <View
                key={t}
                accessible
                role="img"
                accessibilityLabel={`Round ${r + 1}, ${TEST_ART[t].label}${
                  taken
                    ? `: ${taken === 'win' ? 'yours' : taken === 'loss' ? 'theirs' : 'a draw'}`
                    : ''
                }`}
                style={[styles.at, styles.test, boxStyle(b)]}
              >
                {taken && taken !== 'draw' ? (
                  <View
                    style={[
                      styles.medal,
                      { backgroundColor: taken === 'win' ? COLORS.orange : COLORS.blue },
                    ]}
                  />
                ) : null}
                <Animated.View
                  style={[
                    styles.fill,
                    {
                      opacity: taken ? (taken === 'draw' ? 0.25 : 0) : now ? 1 : 0.5,
                      transform: [{ scale: now ? 1.12 : 0.84 }],
                      ...({
                        transitionProperty: ['opacity', 'transform'],
                        transitionDuration: reduced ? 0 : 380,
                      } as object),
                    },
                  ]}
                >
                  <Image
                    source={testIcon(t, b.w * 1.12)}
                    style={styles.fill}
                    contentFit="contain"
                    accessible={false}
                  />
                </Animated.View>
                {/* A short side sends people out again, so their round keeps a copy. */}
                {taken && taken !== 'draw' && again ? (
                  <Image
                    source={faceUrl(
                      taken === 'win'
                        ? set.mine.fighters[picks[r]]
                        : set.theirs.fighters[set.plan.foes[r]],
                    )}
                    style={styles.kept}
                    contentFit="cover"
                    contentPosition="top"
                    accessible={false}
                  />
                ) : null}
              </View>
            );
          })
        : null}

      {phase === 'play' && set && !fighting ? (
        <Animated.View
          key={`slot${round}`}
          entering={reduced ? undefined : FadeIn.duration(420).delay(seen === 0 ? 700 : 420)}
          exiting={reduced ? undefined : FadeOut.duration(160)}
          style={[styles.at, boxStyle(field.mine)]}
          pointerEvents="none"
        >
          <View style={styles.slot} />
          {hover !== null && wide && set.mine.fighters[hover].ar !== null ? (
            <Image
              source={figureUrl(set.mine.fighters[hover].id, field.mine.w)}
              style={[StyleSheet.absoluteFill, styles.ghost, near ? null : styles.mirror]}
              contentFit="contain"
              contentPosition="bottom"
              accessible={false}
            />
          ) : null}
        </Animated.View>
      ) : null}

      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.cast,
          fighting && step === HIT && !reduced
            ? ({ animationName: SHAKE, animationDuration: 340 } as StyleProp<ViewStyle>)
            : null,
        ]}
      >
        {squads.map((squad, s) => {
          const side = s as Side;
          const home = set ? side === set.side : side === 0;
          const left = home === near;
          const way = wide ? { x: left ? 1 : -1, y: 0 } : left ? UP_AND_ACROSS : DOWN_AND_BACK;
          const facing = over ? endFacing : left ? 1 : -1;
          return squad.fighters.map((f, i) => (
            <FighterFigure
              key={`${squad.id}${i}`}
              fighter={f}
              spot={spotFor(side, i)}
              base={base}
              facing={facing}
              act={actFor(side, i)}
              way={way}
              still={reduced || !opened}
            />
          ));
        })}

        {fighting && step === HIT && art && test ? (
          <View
            key={`hit${round}`}
            style={[styles.at, styles.hit, { left: centre.x, top: centre.y }]}
          >
            {reduced ? null : (
              <Animated.View
                style={[
                  styles.at,
                  { left: -bloom / 4, top: -bloom / 4 },
                  {
                    animationName: FLASH,
                    animationDuration: 420,
                    animationTimingFunction: EXPO,
                    animationFillMode: 'forwards',
                  } as object,
                ]}
              >
                <RadialBloom color={COLORS.beige} size={bloom / 2} opacity={1} />
              </Animated.View>
            )}
            {result === 'draw' ? null : (
              <Animated.View
                style={[
                  styles.at,
                  { left: -hitW / 2, top: -hitW * 0.36, width: hitW, height: hitW * 0.72 },
                  isWeb && styles.hitShadow,
                  reduced
                    ? null
                    : ({
                        animationName: SLAM,
                        animationDuration: 440,
                        animationTimingFunction: 'ease-out',
                        animationFillMode: 'both',
                      } as object),
                ]}
              >
                <Image
                  source={hitSticker(test, hitW)}
                  style={styles.fill}
                  contentFit="contain"
                  accessible={false}
                />
              </Animated.View>
            )}
          </View>
        ) : null}
      </Animated.View>

      <View style={[StyleSheet.absoluteFill, styles.over]} pointerEvents="box-none">
        {opened && round === 0 && phase !== 'done' && !fighting ? (
          <View
            pointerEvents="none"
            style={[styles.at, { left: layout.pick.vs.x, top: layout.pick.vs.y }]}
          >
            <VsClash
              order={order}
              width={layout.pick.vs.w}
              from={VS_FROM}
              picked={set && SIDE_OF[set.side]}
              keen={leaning === null ? null : SIDE_OF[leaning]}
              delay={420}
              loud
            />
          </View>
        ) : null}
        {phase === 'pick' && opened ? (
          <>
            <View
              style={[styles.at, styles.centre, boxStyle(layout.pick.title)]}
              pointerEvents="none"
            >
              <Rise>
                <Text
                  style={[
                    styles.flame,
                    { fontSize: layout.pick.title.size, lineHeight: layout.pick.title.size * 1.24 },
                  ]}
                >
                  Whose side are you on?
                </Text>
              </Rise>
            </View>
            {squads.map((s, i) => (
              <Pressable
                key={s.id}
                onPress={() => take(i as Side)}
                onHoverIn={() => setLeaning(i as Side)}
                onHoverOut={() => setLeaning((l) => (l === i ? null : l))}
                onFocus={() => setLeaning(i as Side)}
                onBlur={() => setLeaning((l) => (l === i ? null : l))}
                role="button"
                accessibilityLabel={`Play as ${s.name}`}
                style={[styles.at, styles.half, boxStyle(layout.pick.halves[i])]}
              />
            ))}
            {squads.map((s, i) => (
              <View
                key={s.id}
                pointerEvents="none"
                style={[styles.at, styles.centre, boxStyle(layout.pick.names[i])]}
              >
                <Rise delay={140 + i * 80}>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={[
                      styles.flame,
                      {
                        fontSize: teamSize,
                        lineHeight: teamSize * 1.24,
                        opacity: leaning !== null && leaning !== i ? 0.5 : 1,
                      },
                    ]}
                  >
                    {s.name}
                  </Text>
                </Rise>
              </View>
            ))}
          </>
        ) : null}

        {phase === 'play' && set && art ? (
          <>
            <View
              style={[styles.at, styles.centre, boxStyle(layout.word)]}
              pointerEvents="none"
              aria-live="polite"
            >
              <Rise key={line} delay={fighting ? 0 : 120}>
                <Text
                  role="heading"
                  aria-level={2}
                  numberOfLines={1}
                  style={[styles.flame, { fontSize: wordSize, lineHeight: wordSize * 1.24 }]}
                >
                  {line}
                </Text>
              </Rise>
            </View>

            {foeNow ? (
              <Corner
                key={`f${round}`}
                at={field.theirsLabel}
                name={foeNow.name}
                nameSize={layout.nameSize}
                numberSize={layout.numberSize}
                delay={seen === 0 ? 760 : 420}
              >
                <Climb
                  to={foeStat}
                  running={fighting && step >= CLIMBING}
                  done={fighting && step === HIT}
                  style={[
                    styles.number,
                    sizeOf(layout.numberSize),
                    { opacity: fighting && step >= CLIMBING ? 1 : 0 },
                    step === HIT && result === 'loss' && styles.numberTheirs,
                    step === HIT && result === 'win' && styles.numberLost,
                  ]}
                />
              </Corner>
            ) : null}
            {mineNow ? (
              <Corner
                key={`m${round}`}
                at={field.mineLabel}
                name={mineNow.name}
                nameSize={layout.nameSize}
                numberSize={layout.numberSize}
                delay={FLY_MS * 0.6}
              >
                <Climb
                  to={mineStat}
                  running={step >= CLIMBING}
                  done={step === HIT}
                  style={[
                    styles.number,
                    sizeOf(layout.numberSize),
                    { opacity: step >= CLIMBING ? 1 : 0 },
                    step === HIT && result === 'win' && styles.numberMine,
                    step === HIT && result === 'loss' && styles.numberLost,
                  ]}
                />
              </Corner>
            ) : (
              <View pointerEvents="none" style={[styles.at, styles.empty, boxStyle(slotText)]}>
                <Rise key={`e${round}`} delay={seen === 0 ? 900 : 520}>
                  <Text
                    style={[
                      styles.hint,
                      wide && styles.hintWide,
                      wide && hover !== null && styles.gone,
                    ]}
                  >
                    {seen === 0
                      ? again
                        ? 'Send somebody in.'
                        : 'Send somebody in. Each of them fights once.'
                      : hand.length === 1
                        ? `Only ${set.mine.fighters[hand[0]].name} left.`
                        : `Who takes on ${foeNow?.name}?`}
                  </Text>
                </Rise>
              </View>
            )}

            {fighting ? (
              <Pressable
                onPress={skip}
                accessibilityLabel="Next round"
                style={[StyleSheet.absoluteFill, styles.half]}
              />
            ) : null}
            {hand.map((i, k) => {
              const f = set.mine.fighters[i];
              const b = slots[k];
              const badge = set.badges[i];
              return (
                <Animated.View
                  key={i}
                  style={[
                    styles.at,
                    {
                      width: b.w,
                      height: layout.hand.h,
                      transform: [{ translateX: b.x }, { translateY: b.y }],
                      ...({
                        transitionProperty: 'transform',
                        transitionDuration: reduced ? 0 : 320,
                      } as object),
                    },
                  ]}
                >
                  <Rise delay={seen === 0 ? 420 + k * 55 : 0} style={styles.fill}>
                    <Pressable
                      onPress={() => send(i)}
                      onHoverIn={() => setHover(i)}
                      onHoverOut={() => setHover((h) => (h === i ? null : h))}
                      onFocus={() => setHover(i)}
                      onBlur={() => setHover((h) => (h === i ? null : h))}
                      disabled={fighting}
                      role="button"
                      accessibilityLabel={`Send ${f.name}. Best at ${TEST_ART[badge].label.toLowerCase()}`}
                      style={[styles.card, fighting && styles.waiting]}
                    >
                      <Image
                        source={testSticker(badge, wide ? 42 : 28)}
                        style={[styles.badge, wide && styles.badgeWide]}
                        contentFit="contain"
                        accessible={false}
                      />
                      <Text
                        numberOfLines={2}
                        style={[styles.cardName, bigNames && styles.cardNameWide]}
                      >
                        {f.name}
                      </Text>
                    </Pressable>
                  </Rise>
                </Animated.View>
              );
            })}
          </>
        ) : null}

        {phase === 'done' && set ? (
          <ClashEnding
            layout={layout}
            set={set}
            picks={picks}
            outcomes={outcomes}
            score={game.score}
            best={game.best}
            link={link ?? shareLink.clash(game.slug)}
            daily={game.daily}
            still={reduced || game.restored >= rounds}
            onAgain={take}
            onWeek={game.charted ? () => router.push('/notifications') : undefined}
            onBuild={onEdit ?? (() => router.push('/compare/pick'))}
            buildLabel={onEdit ? 'Edit the teams' : 'Build your own'}
          />
        ) : null}

        <Pressable
          onPress={
            isWeb
              ? toggleSound
              : () => (router.canGoBack() ? router.back() : router.replace('/versus'))
          }
          role={isWeb ? 'switch' : 'button'}
          aria-checked={isWeb ? sound : undefined}
          accessibilityLabel={isWeb ? 'Sound' : 'Back'}
          style={[styles.at, styles.tool, boxStyle(layout.tool)]}
        >
          {!isWeb ? (
            <Ionicons name="chevron-back" size={24} color={INK_TEXT.primary} />
          ) : sound ? (
            <Ionicons name="volume-high" size={22} color={INK_TEXT.primary} />
          ) : (
            <Ionicons name="volume-mute" size={22} color={INK_TEXT.primary} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

/** The diagonal between the two on an upright screen. */
const UP_AND_ACROSS = { x: 0.8, y: -0.6 };
const DOWN_AND_BACK = { x: -0.8, y: 0.6 };

/** The captain in full light, and a little less on everybody behind. */
const LIT = [1, 0.94, 0.94, 0.86, 0.86];

const other = (side: Side): Side => (side === 0 ? 1 : 0);
const sizeOf = (size: number) => ({ fontSize: size, lineHeight: size * 1.16 });

/** A fighter's name and number, in the corner the other one leaves free. */
function Corner({
  at,
  name,
  nameSize,
  numberSize,
  delay,
  children,
}: {
  at: Label;
  name: string;
  nameSize: number;
  numberSize: number;
  delay: number;
  children: React.ReactNode;
}) {
  // Two lines are fine. A word broken in half is not.
  const longest = name.split(/[\s-]+/).reduce((a, b) => (b.length > a.length ? b : a), '');
  const size = fitLine(longest, at.w, name.length > 12 ? nameSize * 0.82 : nameSize);
  return (
    <View
      pointerEvents="none"
      style={[
        styles.at,
        styles.corner,
        at.align === 'right' ? styles.cornerRight : null,
        boxStyle(at),
      ]}
    >
      <Rise delay={delay}>
        <Text
          numberOfLines={2}
          style={[
            styles.flame,
            BALANCED,
            { fontSize: size, lineHeight: size * 1.24, textAlign: at.align },
          ]}
        >
          {name}
        </Text>
      </Rise>
      <View style={{ height: numberSize * 1.16 }}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: SURFACE.ink, overflow: 'hidden' },
  // Follows the visible part of the window, so nothing on it ever scrolls.
  pageWeb: { position: 'fixed', left: 0, flex: 0 } as object,
  unmeasured: { minHeight: '100vh' } as object,
  unseen: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  at: { position: 'absolute' },
  fill: { width: '100%', height: '100%' },
  centre: { alignItems: 'center', justifyContent: 'center' },
  cast: { zIndex: 1 },
  over: { zIndex: 2 },
  half: { cursor: 'pointer', outlineStyle: 'none' } as object,
  flame: { fontFamily: 'Flame-Regular', color: INK_TEXT.primary, textAlign: 'center' },
  test: { alignItems: 'center', justifyContent: 'center' },
  medal: { position: 'absolute', width: '100%', height: '100%', borderRadius: 999, opacity: 0.9 },
  kept: { position: 'absolute', left: 3, top: 3, right: 3, bottom: 3, borderRadius: 999 },
  hit: { width: 0, height: 0, zIndex: 30 },
  hitShadow: { filter: 'drop-shadow(0 14px 22px rgba(0,0,0,0.5))' } as object,
  corner: { justifyContent: 'center' },
  cornerRight: { alignItems: 'flex-end' },
  number: { fontFamily: 'Flame-Regular', color: INK_TEXT.primary },
  numberMine: { color: COLORS.orange },
  numberTheirs: { color: COLORS.blue },
  numberLost: { opacity: 0.4 },
  empty: { alignItems: 'center', justifyContent: 'center', padding: 18 },
  // Where a sticker goes: the shape of one, not stuck down yet.
  slot: {
    position: 'absolute',
    left: '5%',
    right: '5%',
    top: '9%',
    bottom: 0,
    borderRadius: 24,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(245,235,220,0.28)',
    backgroundColor: 'rgba(245,235,220,0.04)',
  },
  ghost: { opacity: 0.3 },
  gone: { opacity: 0 },
  mirror: { transform: [{ scaleX: -1 }] },
  hint: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 22,
    color: INK_TEXT.primary,
    textAlign: 'center',
    ...BALANCED,
  },
  hintWide: { fontSize: 18, lineHeight: 25, maxWidth: 230 },
  card: { flex: 1, justifyContent: 'flex-end', cursor: 'pointer', outlineStyle: 'none' } as object,
  waiting: { opacity: 0.55 },
  badge: { position: 'absolute', left: -3, top: -4, width: 28, height: 28 },
  badgeWide: { left: -8, top: -8, width: 42, height: 42 },
  cardName: {
    height: 32,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
    lineHeight: 15,
    color: INK_TEXT.primary,
    textAlign: 'center',
  },
  cardNameWide: { height: 41, fontSize: 15, lineHeight: 18, paddingTop: 5 },
  tool: { alignItems: 'center', justifyContent: 'center' },
});
