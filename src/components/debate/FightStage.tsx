// Any two people, one question, and a tap to answer it.
//
// They are face to face on a dark stage with the VS between them, and the light comes from
// there: each side of it is the colour that one was painted on. Tapping either picks them,
// and starts the fight. The VS breaks, and the six tests come up where it was one at a
// time, each with its two scores, while the line between the two of them gives way to
// whoever is ahead. Then all the light is the winner's. A tap skips to that. Only ever one
// of those things is on show, and everything else has left by the time it is. Votes and the
// crowd come from useMatchupVote, which the page holds; who wins what from lib/debate;
// where it all goes from debateLayout. The Arena's daily debate (DebateStage), every fight
// page and the landing page are this, on the web and in the app.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS, INK_TEXT, SURFACE } from '../../constants/colors';
import { useGameSound } from '../../hooks/useGameSound';
import type { MatchupVoteState } from '../../hooks/useMatchupVote';
import { debateWords, fighterOf, judge, leader, leadAfter, winsFor } from '../../lib/debate/debate';
import { PUSH, debateLayout } from '../../lib/debate/debateLayout';
import { lightsFor } from '../../lib/debate/light';
import { crownOf, frontOf, stand } from '../../lib/debate/stand';
import type { Test } from '../../lib/clash/clash';
import type { Box } from '../../lib/game/packetLayout';
import { crowdSplit, type MatchupSide } from '../../lib/home/matchupVote';
import { vsOrder } from '../../lib/debate/vs';
import type { MatchupHero } from '../../lib/matchup';
import { fitLine } from '../../lib/game/fit';
import { TEST_ART, testSticker } from '../clash/clashArt';
import { boxStyle } from '../game/packet/GuessField';
import { BALANCED, Rise } from '../game/packet/Rise';
import { playSound } from '../game/packet/sound';
import { Text } from '../ui/Text';
import { boltOf, tipOf } from '../../lib/debate/painting';
import { groundOf } from '../../lib/profile/star';
import { VsClash } from '../vs/VsClash';
import { vsTint } from '../vs/vsLooks';
import { useVsKind } from '../vs/useVsKind';
import { JOLT, SETTLE, SLAM_MS } from './FacingPair';
import { StageFighter, type Stance } from './StageFighter';
import { StageLight } from './StageLight';
import { StageShade } from './StageShade';

const isWeb = Platform.OS === 'web';
const SIDES: MatchupSide[] = ['a', 'b'];

/** Your pick has landed, and the first round is called. */
const CALL_MS = 460;
/** Each round: long enough to read who has it, and a little quicker as they go. */
const ROUND_MS = [980, 860, 800, 760, 760, 900];
/** Into a round: they meet, and one of them has it. */
const HIT_MS = 230;
/** From the last of them to the result. */
const VERDICT_MS = 260;
const FLY_MS = 340;
/** How long to wait to hear whether this device has voted before showing it anyway. */
const PATIENCE_MS = 900;

/** A painting, in heads, and where in one most people's eyes and noses are. */
const PAINTING = { w: 2.42, h: 3.56, eyes: 0.381, nose: 0.877 };
/** It goes off bigger than it stays. */
const BANG = { x: 0, y: 0, scale: 1.35 };
/** The same angle the cut between them was worked out for. */
const LAND = cubicBezier(0.3, 1.32, 0.5, 1);
const LEAVE = cubicBezier(0.4, 0, 0.7, 0.2);
/** In at a run, and stopped dead. */
const CHARGE = cubicBezier(0.5, 0, 0.85, 0.6);

const buzz = (hard: boolean) => {
  if (isWeb) return;
  void Haptics.impactAsync(
    hard ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light,
  );
};

/**
 * A test. It comes up out of its round's dot to be fought over, and goes back into it.
 * All of them are there from the start, so nothing is fetched while it is in the air.
 */
function TestSticker({
  test,
  duel,
  dot,
  up,
  still,
}: {
  test: Test;
  /** Where it is fought over, and as big as it gets. */
  duel: Box;
  dot: Box;
  up: boolean;
  still: boolean;
}) {
  const to = {
    x: dot.x + dot.w / 2 - duel.x - duel.w / 2,
    y: dot.y + dot.h / 2 - duel.y - duel.h / 2,
  };
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.test,
        isWeb && styles.testShadow,
        boxStyle(duel),
        {
          opacity: up ? 1 : 0,
          transform: [
            { translateX: up ? 0 : to.x },
            { translateY: up ? 0 : to.y },
            { scale: up ? 1 : 0.12 },
          ],
          transitionProperty: ['transform', 'opacity'],
          transitionDuration: still ? 0 : up ? HIT_MS : FLY_MS,
          transitionTimingFunction: up ? CHARGE : LEAVE,
        } as object,
      ]}
    >
      <Image
        source={{ uri: testSticker(test, duel.w) }}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        accessible={false}
      />
    </Animated.View>
  );
}

/** A round's score, beside the edge. */
function Score({
  value,
  side,
  at,
  size,
  colour,
  state,
  still,
}: {
  value: number;
  side: MatchupSide;
  at: Box;
  size: number;
  colour: string;
  /** Nobody has it yet, they do, or the other one does. */
  state: 'open' | 'won' | 'lost';
  still: boolean;
}) {
  const from = side === 'a' ? -1 : 1;
  return (
    <Animated.View
      style={[
        styles.beside,
        boxStyle(at),
        still
          ? null
          : ({
              animationName: {
                from: { opacity: 0, transform: [{ translateX: from * at.w * 0.5 }] },
                to: { opacity: 1, transform: [{ translateX: 0 }] },
              },
              animationDuration: HIT_MS,
              animationTimingFunction: CHARGE,
              animationFillMode: 'backwards',
            } as object),
      ]}
    >
      <Animated.View
        style={
          {
            opacity: state === 'lost' ? 0.5 : 1,
            // About the end nearest the edge, so that it stays beside it.
            transformOrigin: side === 'a' ? 'right' : 'left',
            transform: [{ scale: state === 'won' ? 1.12 : state === 'lost' ? 0.8 : 1 }],
            transitionProperty: ['transform', 'opacity'],
            transitionDuration: still ? 0 : 220,
            transitionTimingFunction: LAND,
          } as object
        }
      >
        <Text
          style={[
            styles.nameText,
            styles.scoreText,
            {
              color: colour,
              fontSize: size,
              lineHeight: at.h,
              textAlign: side === 'a' ? 'right' : 'left',
            },
          ]}
          numberOfLines={1}
        >
          {value}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

/** A button under a settled fight. */
export function StageButton({
  label,
  onPress,
  role = 'link',
  quiet = false,
}: {
  label: string;
  onPress: () => void;
  role?: 'link' | 'button';
  /** The second of two. */
  quiet?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      role={role}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.button,
        hovered && styles.buttonOver,
        quiet && styles.buttonQuiet,
        quiet && hovered && styles.buttonQuietOver,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.buttonText, quiet && styles.buttonTextQuiet]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export interface FightStageProps {
  heroA: MatchupHero;
  heroB: MatchupHero;
  vote: MatchupVoteState;
  /** Under the question, until it is answered. */
  ask: string;
  width: number;
  /** The window's height. */
  height: number;
  top: number;
  /** What to do next, once a side has been picked. */
  foot: ReactNode;
  /** In the same place until then, if there is anything. */
  before?: ReactNode;
  /** Tapping either of them once it is settled, and what that does. */
  onOpen: (side: MatchupSide) => void;
  opens: string;
  /** Just voted, here and now, and the tests have all gone over. */
  onVoted?: () => void;
  /** They only scrolled to it: nobody makes a sound until they have picked. */
  hushed?: boolean;
  /** Which heading the question is: not the first, further down a page. */
  level?: 1 | 2;
}

export function FightStage({
  heroA,
  heroB,
  vote: { pickedId, tally, loaded, castVote },
  ask,
  width,
  height,
  top,
  foot,
  before,
  onOpen,
  opens,
  onVoted,
  hushed = false,
  level = 1,
}: FightStageProps) {
  const reduced = useReducedMotion();
  const { sound } = useGameSound();
  const [hover, setHover] = useState<MatchupSide | null>(null);
  /** Voted while we watched, so it is acted out. Otherwise it is simply how things are. */
  const [live, setLive] = useState(false);
  const [judged, setJudged] = useState(false);
  /** The round being fought, and how many have been settled. */
  const [at, setAt] = useState({ round: -1, played: 0 });
  const [waited, setWaited] = useState(false);
  /** The paintings are in, so there is something to bring together. */
  const [hung, setHung] = useState(false);
  const [struck, setStruck] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const patience = setTimeout(() => setWaited(true), PATIENCE_MS);
    const pending = timers.current;
    return () => {
      clearTimeout(patience);
      pending.forEach(clearTimeout);
    };
  }, []);

  const fighters = useMemo(() => ({ a: fighterOf(heroA), b: fighterOf(heroB) }), [heroA, heroB]);
  const rounds = useMemo(() => judge(heroA, heroB), [heroA, heroB]);
  const layout = useMemo(
    () =>
      debateLayout({
        width,
        height,
        top,
        names: [heroA.name, heroB.name],
        crown: Math.max(crownOf(heroA.id), crownOf(heroB.id)),
        tests: rounds.length,
      }),
    [width, height, top, rounds.length, heroA.id, heroB.id, heroA.name, heroB.name],
  );

  const fight = `${heroA.id}-${heroB.id}`;
  const order = useMemo(
    () => vsOrder(Object.fromEntries(rounds.map((r) => [r.test, r.a + r.b])), fight),
    [rounds, fight],
  );
  const kind = useVsKind(order, fight);
  const { vs, head, eyes, noses, light } = layout;
  const spots = useMemo(
    () => ({
      // It is the front of them that is the same way back, and that is not always a nose.
      a: stand(heroA.id, {
        x: noses[0] - head * frontOf(heroA.id),
        y: eyes,
        size: head,
        looks: 'right',
      }),
      b: stand(heroB.id, {
        x: noses[1] + head * frontOf(heroB.id),
        y: eyes,
        size: head,
        looks: 'left',
      }),
    }),
    [heroA.id, heroB.id, noses, eyes, head],
  );
  /** For anybody still in their painting: where most people's faces are in theirs. */
  const places = useMemo(() => {
    const [w, h] = [head * PAINTING.w, head * PAINTING.h];
    const y = eyes - h * PAINTING.eyes;
    return {
      a: { x: noses[0] - w * PAINTING.nose, y, w, h },
      b: { x: noses[1] - w * (1 - PAINTING.nose), y, w, h },
    };
  }, [noses, eyes, head]);
  const colours = useMemo(
    () => lightsFor(groundOf(heroA.id), groundOf(heroB.id)),
    [heroA.id, heroB.id],
  );
  const bolt = useMemo(() => boltOf(vs), [vs]);
  const lit = useMemo(() => [vsTint(colours[0][0]), vsTint(colours[1][0])] as const, [colours]);

  // Moving from one fight to the next, the last one's pick is there for a moment.
  const picked: MatchupSide | null =
    pickedId === heroA.id ? 'a' : pickedId === heroB.id ? 'b' : null;
  const names = { a: heroA.name, b: heroB.name };
  const done = picked !== null && (!live || judged);
  const fighting = picked !== null && !done;
  const n = rounds.length;
  /** When the numbers cannot say, whoever you say. */
  const winner = leader(rounds) ?? picked;
  const won = done ? winner : null;
  const played = done ? n : at.played;
  const push = won ? 0 : leadAfter(rounds, played) * PUSH * head;

  const finish = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current.length = 0;
    setAt({ round: -1, played: n });
    setJudged(true);
    buzz(true);
    onVoted?.();
  }, [n, onVoted]);

  const vote = useCallback(
    (side: MatchupSide) => {
      const later = (ms: number, run: () => void) => timers.current.push(setTimeout(run, ms));
      setLive(true);
      setHover(null);
      castVote(side);
      buzz(true);
      if (sound) playSound('slap');
      let t = reduced ? 0 : CALL_MS;
      for (let i = 0; i < n && !reduced; i++) {
        later(t, () => setAt({ round: i, played: i }));
        later(t + HIT_MS, () => {
          setAt({ round: i, played: i + 1 });
          buzz(false);
          if (sound) playSound('slap', 0.45);
        });
        t += i === n - 1 ? ROUND_MS[5] : ROUND_MS[i];
      }
      later(reduced ? 0 : t + VERDICT_MS, () => {
        finish();
        if (sound) playSound('slap');
      });
      if (!reduced) later(t, () => setAt({ round: -1, played: n }));
    },
    [castVote, sound, reduced, n, finish],
  );

  const onStrike = useCallback(() => setStruck(true), []);
  const inYet = useRef(new Set<MatchupSide>());
  const arrived = useCallback(
    (side: MatchupSide) => {
      if (inYet.current.has(side)) return;
      inYet.current.add(side);
      if (inYet.current.size < 2) return;
      setHung(true);
      if (sound && !hushed && !reduced)
        timers.current.push(setTimeout(() => playSound('slap', 0.5), SLAM_MS));
    },
    [sound, hushed, reduced],
  );

  const words =
    picked &&
    debateWords(
      picked,
      names,
      rounds,
      crowdSplit(tally, winsFor(rounds, 'a'), winsFor(rounds, 'b')),
    );
  /** From under the question down. */
  const reachFrom = layout.line.y + layout.line.h;
  /** The round everybody is looking at: it stays up until the next has been settled. */
  const last = fighting && at.played > 0 ? rounds[at.played - 1] : null;
  const title =
    done && words
      ? words.title
      : last
        ? last.to
          ? `${names[last.to]} ${TEST_ART[last.test].won}`
          : 'Nothing in it'
        : fighting && n > 0
          ? TEST_ART[rounds[0].test].ask
          : 'Who wins?';
  const line =
    done && words
      ? words.line
      : fighting && n > 0
        ? // What the two numbers under it are.
          `${TEST_ART[(last ?? rounds[0]).test].label}, out of 100`
        : ask;
  /** With no button at the bottom until there is a pick, what to do about it is there. */
  const low = picked === null && !before;
  const under = Math.max(...layout.names.map((n) => n.y + n.h));
  /** Close under the names, and not where the button will be, which has room for longer ones. */
  const asking = { ...layout.foot, y: Math.min(layout.foot.y, under - layout.labelH) };
  const ready = loaded || waited;
  const still = reduced || (picked !== null && !live);

  const round = fighting ? (rounds[at.round] ?? last) : null;
  const hit = at.played > at.round;
  /** Whoever has the light just now: being pointed at, or taking this round. */
  const ahead = picked === null ? hover : hit ? (round?.to ?? null) : null;
  const stanceOf = (side: MatchupSide): Stance =>
    won ? (won === side ? 'won' : 'lost') : !ahead ? 'even' : ahead === side ? 'keen' : 'behind';
  const there = struck || still;
  const pushed = {
    transitionProperty: 'transform',
    transitionDuration: still ? 0 : 620,
    transitionTimingFunction: SETTLE,
  } as object;

  return (
    <View style={{ height: layout.height }}>
      <StageLight
        width={width}
        height={layout.height}
        spot={light}
        colours={colours}
        bolt={bolt}
        reach={[
          Math.max(0, bolt.top.y - layout.line.y - layout.line.h - 8),
          Math.max(0, layout.foot.y - 10 - bolt.bottom.y),
        ]}
        thick={tipOf(vs).white}
        words={{ from: layout.title.y + layout.title.h * 0.5, to: reachFrom + head * 0.55 }}
        push={push}
        won={won}
        keen={ahead}
        struck={there}
        joined={picked !== null}
        still={still}
      />
      {/* Behind their heads, so that whoever it is, it is never over a face. */}
      {ready && hung && (picked === null || live) ? (
        <View key={fight} pointerEvents="none" style={[styles.vs, { left: vs.x, top: vs.y }]}>
          <VsClash
            order={order}
            kind={kind}
            width={vs.w}
            from={BANG}
            picked={picked}
            keen={hover}
            delay={SLAM_MS - 60}
            loud={!hushed}
            lit={lit}
            onStrike={onStrike}
          />
        </View>
      ) : null}
      {ready ? (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.pair, struck && !reduced && JOLT]}
        >
          {/* Whoever has it is in front. */}
          {(won === 'a' ? (['b', 'a'] as const) : SIDES).map((side) => (
            <StageFighter
              key={side}
              who={fighters[side]}
              side={side}
              head={head}
              spot={spots[side]}
              place={places[side]}
              stance={stanceOf(side)}
              win={layout.win.by}
              apart={!hung}
              arriving={!struck}
              still={still}
              onReady={arrived}
            />
          ))}
        </Animated.View>
      ) : null}
      <StageShade
        width={width}
        from={eyes + head * 0.92}
        to={layout.floor}
        end={layout.height}
        left={spots.a ? spots.a.x : 0}
        right={spots.b ? width - spots.b.x - spots.b.w : 0}
        soft={head * 0.95}
      />

      <Rise key={title} still={!live && !judged} style={[boxStyle(layout.title), styles.centre]}>
        <Text
          role="heading"
          aria-level={level}
          // Not a round at a time, which is quicker than it can be read out.
          aria-live={fighting ? 'off' : 'polite'}
          style={[
            styles.title,
            {
              fontSize: fitLine(title, layout.title.w, layout.titleSize),
              lineHeight: layout.title.h,
            },
          ]}
          numberOfLines={1}
        >
          {title}
        </Text>
      </Rise>
      <Rise
        key={fighting ? 'rounds' : line}
        still={!live && !judged}
        delay={90}
        style={[boxStyle(low ? asking : layout.line), low ? styles.centre : styles.under]}
      >
        <Text style={[styles.line, layout.wide && styles.lineWide]} numberOfLines={2}>
          {line}
        </Text>
      </Rise>

      {SIDES.map((side, i) => {
        const name = layout.names[i];
        const mine = picked === side;
        return (
          <Pressable
            key={side}
            role="button"
            accessibilityLabel={
              picked === null
                ? `${names[side]} wins`
                : fighting
                  ? 'Skip to the result'
                  : `${names[side]}, ${opens}`
            }
            onPress={() => (picked === null ? vote(side) : fighting ? finish() : onOpen(side))}
            onHoverIn={() => setHover(side)}
            onHoverOut={() => setHover((h) => (h === side ? null : h))}
            disabled={!ready}
            style={[
              styles.touch,
              {
                top: reachFrom,
                height: layout.foot.y - reachFrom,
                width: width / 2,
                left: side === 'a' ? 0 : width / 2,
              },
            ]}
          >
            <Animated.View
              style={[
                styles.name,
                {
                  top: name.y - reachFrom,
                  width: name.w,
                  height: name.h,
                  left: name.x - (side === 'a' ? 0 : width / 2),
                },
                {
                  opacity: won !== null && won !== side ? 0.55 : 1,
                  transform: [
                    {
                      translateX: won === side ? layout.win.names[i] * (side === 'a' ? 1 : -1) : 0,
                    },
                  ],
                  transitionProperty: ['transform', 'opacity'],
                  transitionDuration: still ? 0 : 620,
                  transitionTimingFunction: SETTLE,
                } as object,
              ]}
            >
              <Text
                style={[
                  styles.nameText,
                  styles.nameCentred,
                  {
                    lineHeight: Math.floor((name.h - layout.labelH) / layout.nameLines[i]),
                    fontSize: layout.nameSize,
                  },
                ]}
                numberOfLines={layout.nameLines[i]}
              >
                {names[side]}
              </Text>
              {/* Under it, so that neither name has to move. */}
              <Text
                style={[
                  styles.label,
                  layout.wide && styles.labelWide,
                  { height: layout.labelH },
                  (!mine || done) && styles.labelGone,
                ]}
                numberOfLines={1}
              >
                Your pick
              </Text>
            </Animated.View>
          </Pressable>
        );
      })}

      {round ? (
        <Animated.View
          key={round.test}
          pointerEvents="none"
          accessible
          accessibilityLabel={`${names.a} ${round.a}, ${names.b} ${round.b}`}
          style={[styles.scores, { transform: [{ translateX: push }] }, pushed]}
        >
          {SIDES.map((side, i) => (
            <Score
              key={side}
              value={round[side]}
              side={side}
              at={layout.scores[i]}
              size={layout.scoreSize}
              colour={COLORS.beige}
              state={!hit || round.to === null ? 'open' : round.to === side ? 'won' : 'lost'}
              still={still}
            />
          ))}
        </Animated.View>
      ) : null}
      {rounds.map(({ test }, i) => (
        <TestSticker
          key={test}
          test={test}
          duel={layout.duel}
          dot={layout.dots[i]}
          up={fighting && i === at.round}
          still={still}
        />
      ))}
      {rounds.map(({ test }, i) => (
        <Animated.View
          key={test}
          pointerEvents="none"
          style={[
            styles.dot,
            boxStyle(layout.dots[i]),
            i < at.played ? styles.dotFought : i === at.round && styles.dotNow,
            {
              // Not until the VS has fallen past them.
              opacity: fighting && at.round >= 0 ? 1 : 0,
              transform: [{ scale: i === at.round ? 1.5 : 1 }],
              transitionProperty: ['transform', 'opacity', 'backgroundColor'],
              transitionDuration: still ? 0 : 220,
            } as object,
          ]}
        />
      ))}
      {before && picked === null && struck ? (
        <Rise still={still} delay={500} style={[boxStyle(layout.foot), styles.foot]}>
          {before}
        </Rise>
      ) : null}
      {done ? (
        <Rise still={!live} delay={160} style={[boxStyle(layout.foot), styles.foot]}>
          {foot}
        </Rise>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  centre: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  /** A second line goes down into the gap, not up into the title. */
  under: { position: 'absolute', alignItems: 'center' },
  foot: {
    position: 'absolute',
    zIndex: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  title: { fontFamily: 'Flame-Regular', color: INK_TEXT.primary, textAlign: 'center' },
  line: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 20,
    color: INK_TEXT.muted,
    textAlign: 'center',
    ...BALANCED,
  },
  lineWide: { fontSize: 18, lineHeight: 26 },
  /** Over both of them. */
  vs: { position: 'absolute' },
  // Some of them go down further than the stage does, and there may be something under it.
  pair: (isWeb ? { clipPath: 'inset(-600px -600px 0 -600px)' } : {}) as object,
  touch: { position: 'absolute', zIndex: 3 },
  name: { position: 'absolute' },
  nameText: { fontFamily: 'Flame-Regular' },
  nameCentred: { color: COLORS.beige, textAlign: 'center' },
  label: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
    lineHeight: 16,
    color: COLORS.beige,
    textAlign: 'center',
  },
  labelWide: { fontSize: 13.5, lineHeight: 18 },
  labelGone: { opacity: 0 },
  beside: { position: 'absolute' },
  /** They can land on armour. */
  scoreText: {
    textShadowColor: 'rgba(11,24,32,0.75)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  scores: { ...StyleSheet.absoluteFill, zIndex: 4 },
  test: { position: 'absolute', zIndex: 7 },
  testShadow: { filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.38))' } as object,
  dot: { position: 'absolute', borderRadius: 4, backgroundColor: 'rgba(245,235,220,0.24)' },
  dotNow: { backgroundColor: COLORS.orange },
  dotFought: { backgroundColor: COLORS.beige },
  button: {
    height: '100%',
    paddingHorizontal: 30,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.orange,
  },
  buttonOver: { backgroundColor: '#f08a4b' },
  buttonQuiet: { backgroundColor: 'rgba(245,235,220,0.12)' },
  buttonQuietOver: { backgroundColor: 'rgba(245,235,220,0.2)' },
  pressed: { transform: [{ scale: 0.97 }] },
  buttonText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: SURFACE.ink },
  buttonTextQuiet: { color: COLORS.beige },
});
