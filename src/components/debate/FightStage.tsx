// Any two people, one question, and a tap to answer it.
//
// Each has their name on their own side of the bar under the paintings, which is
// the button that picks them. Picking starts the fight: the six tests come up to
// the edge between them one at a time, the edge is pushed towards whoever loses
// each one, and it is pinned to whoever won it. Whoever has taken most of them then
// takes the picture. A tap skips to that. Votes and the crowd come from
// useMatchupVote, which the page holds; who wins what from lib/debate; where it
// all goes from debateLayout. The Arena's daily debate (DebateStage) and every
// fight page are this, on the web and in the app.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { COLORS, INK_TEXT, SURFACE } from '../../constants/colors';
import { useGameSound } from '../../hooks/useGameSound';
import type { MatchupVoteState } from '../../hooks/useMatchupVote';
import {
  debateWords,
  fighterOf,
  judge,
  leader,
  shareAfter,
  winsFor,
} from '../../lib/debate/debate';
import { debateLayout, type DebateLayout } from '../../lib/debate/debateLayout';
import type { Test } from '../../lib/clash/clash';
import type { Box } from '../../lib/game/packetLayout';
import { crowdSplit, type MatchupSide } from '../../lib/home/matchupVote';
import { vsOrder } from '../../lib/debate/vs';
import type { MatchupHero } from '../../lib/matchup';
import { fitLine } from '../../lib/game/fit';
import { TEST_ART, testIcon, testSticker } from '../clash/clashArt';
import { boxStyle } from '../game/packet/GuessField';
import { BALANCED, Rise } from '../game/packet/Rise';
import { playSound } from '../game/packet/sound';
import { RadialBloom } from '../ui/RadialBloom';
import { Text } from '../ui/Text';
import { VS_TILT, leanOf, tipOf } from '../../lib/debate/painting';
import { deepOf, groundOf, wordsOn } from '../../lib/profile/star';
import { VsClash } from '../vs/VsClash';
import { useVsKind } from '../vs/useVsKind';
import { VS_WHITE } from '../vs/vsLooks';
import { FRAME_RADIUS, FacingPair, JOLT, SETTLE, SLAM_MS, WON, rimOf } from './FacingPair';

const isWeb = Platform.OS === 'web';
const SIDES: MatchupSide[] = ['a', 'b'];

/** Your pick has landed, and the first round is called. */
const CALL_MS = 460;
/** Each round, a little quicker than the last until the one that settles it. */
const ROUND_MS = [700, 640, 590, 550, 530, 680];
/** Into a round: they meet, and one of them has it. */
const HIT_MS = 230;
/** From the last of them to the result. */
const VERDICT_MS = 260;
const FLY_MS = 380;
/** How long to wait to hear whether this device has voted before showing it anyway. */
const PATIENCE_MS = 900;

const FLASH = {
  from: { opacity: 0.8, transform: [{ scale: 0.4 }] },
  to: { opacity: 0, transform: [{ scale: 1.3 }] },
};
/** The same angle the cut between them was worked out for. */
const TILTED = { transform: [{ rotate: `${VS_TILT}deg` }] };
const LAND = cubicBezier(0.3, 1.32, 0.5, 1);
/** In at a run, and stopped dead. */
const CHARGE = cubicBezier(0.5, 0, 0.85, 0.6);

const buzz = (hard: boolean) => {
  if (isWeb) return;
  void Haptics.impactAsync(
    hard ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light,
  );
};

/** Nobody sticks a sticker on straight. */
const TILT = [-7, 5, -3, 8, -5, 4];

type Phase = 'waiting' | 'fought' | 'won' | 'nobody';

function TestCell({
  test,
  size,
  big,
  at,
  rowY,
  phase,
  tilt,
  still,
}: {
  test: Test;
  size: DebateLayout['cell'];
  /** How wide it is at its biggest, which is what it is drawn at. */
  big: number;
  at: Box;
  /** Where the row is, for the label, which never leaves it. */
  rowY: number;
  phase: Phase;
  tilt: number;
  still: boolean;
}) {
  const waiting = phase === 'waiting';
  const width = waiting ? size.art : at.w;
  const [x, y] = [at.x + at.w / 2, at.y + (waiting ? size.art : at.h) / 2];
  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.cell,
          { width: big, height: big, zIndex: phase === 'fought' ? 7 : 4 },
          {
            opacity: phase === 'nobody' ? 0 : 1,
            transform: [
              { translateX: x - big / 2 },
              { translateY: y - big / 2 },
              { rotate: phase === 'won' ? `${tilt}deg` : '0deg' },
              { scale: width / big },
            ],
            transitionProperty: ['transform', 'opacity'],
            transitionDuration: still ? 0 : phase === 'fought' ? HIT_MS : FLY_MS,
            transitionTimingFunction: phase === 'fought' ? CHARGE : LAND,
          } as object,
        ]}
      >
        {/* A label until it is fought over, and then a sticker. Both are there from
            the start, so nothing is fetched while it is in the air. */}
        {[testIcon(test, big), testSticker(test, big)].map((uri, i) => (
          <Animated.View
            key={uri}
            style={[
              StyleSheet.absoluteFill,
              isWeb && styles.cellShadow,
              {
                opacity: waiting === (i === 0) ? 1 : 0,
                transitionProperty: 'opacity',
                transitionDuration: still ? 0 : 140,
              } as object,
            ]}
          >
            <Image
              source={{ uri }}
              style={StyleSheet.absoluteFill}
              contentFit="contain"
              accessible={false}
            />
          </Animated.View>
        ))}
      </Animated.View>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.cell,
          // Wider than its cell: only "Toughness" needs it, and its neighbours are short.
          { width: size.w + 30, top: size.art + 2, zIndex: 4 },
          {
            opacity: waiting ? 1 : 0,
            transform: [{ translateX: x - size.w / 2 - 15 }, { translateY: waiting ? at.y : rowY }],
            transitionProperty: ['transform', 'opacity'],
            transitionDuration: still ? 0 : waiting ? FLY_MS : 120,
            transitionTimingFunction: LAND,
          } as object,
        ]}
      >
        <Text
          style={[
            styles.cellLabel,
            size.w < 58 && styles.cellLabelSmall,
            size.art > 50 && styles.cellLabelWide,
          ]}
          numberOfLines={1}
        >
          {test === 'skill' ? 'Skill' : TEST_ART[test].label}
        </Text>
      </Animated.View>
    </>
  );
}

/** A number beside the edge: a round's score, and at the end how many they took. */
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

type Lit = 'even' | 'keen' | 'won' | 'lost';
const LIT: Record<Lit, { ground: number; dark: number }> = {
  even: { ground: 0.12, dark: 0 },
  keen: { ground: 0.28, dark: 0 },
  won: { ground: 1, dark: 0 },
  lost: { ground: 0, dark: 0.62 },
};
/** One side of the bar: the colour they are painted on, lit up when they win. */
function Half({ id, state, still }: { id: string; state: Lit; still: boolean }) {
  const ground = groundOf(id);
  const fade = {
    transitionProperty: 'opacity',
    transitionDuration: still ? 0 : 320,
  } as object;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: deepOf(ground) }]}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: ground, opacity: LIT[state].ground },
          fade,
        ]}
      />
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.dark, { opacity: LIT[state].dark }, fade]}
      />
    </View>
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
  /** Tapping either of them once it is settled, and what that does. */
  onOpen: (side: MatchupSide) => void;
  opens: string;
  /** Just voted, here and now, and the tests have all gone over. */
  onVoted?: () => void;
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
  onOpen,
  opens,
  onVoted,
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
        ids: [heroA.id, heroB.id],
        names: [heroA.name, heroB.name],
        tests: rounds.length,
        wins: [winsFor(rounds, 'a'), winsFor(rounds, 'b')],
      }),
    [width, height, top, rounds, heroA.id, heroB.id, heroA.name, heroB.name],
  );

  const fight = `${heroA.id}-${heroB.id}`;
  const order = useMemo(
    () => vsOrder(Object.fromEntries(rounds.map((r) => [r.test, r.a + r.b])), fight),
    [rounds, fight],
  );
  const kind = useVsKind(order, fight);
  const { panel, vs, bar } = layout;
  const seat = useMemo(() => ({ ...vs, x: vs.x - panel.x, y: vs.y - panel.y }), [vs, panel]);
  /** It goes off in the middle of the picture and comes to rest below. */
  const from = useMemo(
    () => ({
      x: panel.x + panel.w / 2 - vs.x - vs.w / 2,
      y: panel.y + panel.h * 0.46 - vs.y - vs.h / 2,
      scale: 1.75,
    }),
    [panel, vs],
  );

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
  const share = won ? (won === 'a' ? WON : 1 - WON) : shareAfter(rounds, played);
  const push = (share - 0.5) * panel.w;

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
  const hang = useCallback(() => {
    setHung(true);
    if (sound && !reduced) timers.current.push(setTimeout(() => playSound('slap', 0.5), SLAM_MS));
  }, [sound, reduced]);

  const words =
    picked &&
    debateWords(
      picked,
      names,
      rounds,
      crowdSplit(tally, winsFor(rounds, 'a'), winsFor(rounds, 'b')),
    );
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
    done && words ? words.line : fighting ? `Round ${Math.max(1, at.played)} of ${n}` : ask;
  const ready = loaded || waited;
  const still = reduced || (picked !== null && !live);

  const gone = picked === null ? 0 : Math.max(played, at.round + 1);
  const spread = n > 1 ? (layout.row[1].x - layout.row[0].x) / 2 : 0;
  const cells = rounds.map(({ test, to }, i) => {
    const called = i === at.round;
    if (picked === null || (i >= played && !called)) {
      // Whoever is left closes up, about the middle.
      const spot = layout.row[i];
      return { test, at: { ...spot, x: spot.x - gone * spread }, phase: 'waiting' as const, i };
    }
    if (called) return { test, at: layout.duel, phase: 'fought' as const, i };
    if (to === null) return { test, at: layout.duel, phase: 'nobody' as const, i };
    const before = winsFor(rounds.slice(0, i), to);
    const spot = layout.won[to === 'a' ? 0 : 1][before];
    return { test, at: spot, phase: 'won' as const, i };
  });
  const round = fighting ? (rounds[at.round] ?? last) : null;
  const hit = at.played > at.round;
  const scores =
    done && n > 0
      ? { key: 'result', a: winsFor(rounds, 'a'), b: winsFor(rounds, 'b'), to: leader(rounds) }
      : round
        ? { key: round.test, a: round.a, b: round.b, to: hit ? round.to : null }
        : null;
  const stateOf = (side: MatchupSide): Lit =>
    won
      ? won === side
        ? 'won'
        : 'lost'
      : (fighting ? hit && round?.to === side : hover === side && picked === null)
        ? 'keen'
        : 'even';

  const lean = leanOf(panel.w, panel.h);
  const slant = `-${(Math.atan(lean / panel.h) * 180) / Math.PI}deg`;
  const rim = layout.pop > 0 ? rimOf(seat) : 0;
  const white = tipOf(seat).white;
  const pushed = {
    transitionProperty: 'transform',
    transitionDuration: still ? 0 : 620,
    transitionTimingFunction: SETTLE,
  } as object;

  return (
    <View style={{ height: layout.height }}>
      {/* The colours of both, thrown on the wall behind. */}
      {SIDES.map((side) => {
        const size = panel.w * 0.95;
        const out = won !== null && won !== side;
        return (
          <View
            key={side}
            pointerEvents="none"
            style={[
              styles.bloom,
              isWeb && styles.bloomMove,
              {
                left: panel.x + panel.w * (side === 'a' ? 0.2 : 0.8) - size / 2,
                top: panel.y + panel.h / 2 - size / 2,
                opacity: out ? 0.2 : 0.8,
              },
            ]}
          >
            <RadialBloom color={fighters[side].tint} size={size} opacity={0.55} />
          </View>
        );
      })}

      <Rise key={title} still={!live && !judged} style={[boxStyle(layout.title), styles.centre]}>
        <Text
          role="heading"
          aria-level={1}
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
        style={[boxStyle(layout.line), styles.under]}
      >
        <Text style={[styles.line, layout.wide && styles.lineWide]} numberOfLines={2}>
          {line}
        </Text>
      </Rise>

      <Animated.View
        style={[
          styles.panel,
          boxStyle(panel),
          { borderRadius: panel.radius },
          ready && styles.panelFull,
          struck && !reduced && JOLT,
        ]}
      >
        {ready ? (
          <FacingPair
            a={fighters.a}
            b={fighters.b}
            width={panel.w}
            height={panel.h}
            won={won}
            share={share}
            keen={picked === null ? hover : null}
            apart={!hung}
            still={still}
            footed
            melt={layout.pop === 0}
            pop={layout.pop}
            seat={seat}
            cut={struck || still ? kind : null}
            onReady={hang}
          />
        ) : null}
        {won && live && !reduced ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.bloom,
              {
                left: panel.w * (won === 'a' ? 0.28 : 0.72) - panel.h * 0.7,
                top: panel.h * 0.4 - panel.h * 0.7,
              },
              {
                animationName: FLASH,
                animationDuration: 460,
                animationTimingFunction: 'ease-out',
                animationFillMode: 'both',
              } as object as StyleProp<ViewStyle>,
            ]}
          >
            <RadialBloom color={COLORS.beige} size={panel.h * 1.4} opacity={0.85} />
          </Animated.View>
        ) : null}
      </Animated.View>

      {/* The picture carries on down into this, and so does the edge. */}
      <View
        style={[
          boxStyle(bar),
          styles.bar,
          {
            borderBottomLeftRadius: panel.radius && FRAME_RADIUS,
            borderBottomRightRadius: panel.radius && FRAME_RADIUS,
            backgroundColor: SURFACE.ink,
          },
        ]}
        pointerEvents="none"
      >
        <Half id={fighters.b.id} state={stateOf('b')} still={still} />
        <Animated.View
          style={[
            styles.barLeft,
            { left: layout.seam - bar.w, width: bar.w },
            { transform: [{ translateX: push }, { skewX: slant }] },
            pushed,
          ]}
        >
          <Half id={fighters.a.id} state={stateOf('a')} still={still} />
        </Animated.View>
        <Animated.View
          style={[
            styles.barSeam,
            {
              left: layout.seam - white / 2,
              width: white,
              opacity: struck || still ? 1 : 0,
              transform: [{ translateX: push }, { skewX: slant }],
            },
            pushed,
          ]}
        />
        {rim > 0 ? (
          <View
            style={[
              styles.barRim,
              { borderWidth: rim, borderTopWidth: 0, opacity: struck || still ? 1 : 0 },
            ]}
          />
        ) : null}
      </View>

      {SIDES.map((side, i) => {
        const name = layout.names[i];
        const ink = won === side ? wordsOn(groundOf(fighters[side].id)) : COLORS.beige;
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
                top: panel.y,
                height: panel.h + bar.h,
                width: panel.w / 2,
                left: side === 'a' ? panel.x : panel.x + panel.w / 2,
              },
            ]}
          >
            <View
              style={[
                styles.name,
                { top: name.y - panel.y, width: name.w, height: name.h },
                side === 'a'
                  ? { left: name.x - panel.x }
                  : { right: panel.x + panel.w - name.x - name.w },
                won !== null && won !== side && styles.nameLost,
              ]}
            >
              <Text
                style={[
                  styles.label,
                  layout.wide && styles.labelWide,
                  { height: layout.labelH, color: ink, textAlign: side === 'a' ? 'left' : 'right' },
                  picked !== null && !mine && styles.labelGone,
                ]}
                numberOfLines={1}
              >
                {mine ? 'Your pick' : 'Pick'}
              </Text>
              <Animated.View
                style={
                  {
                    // With nothing over it, it is the name that wants to be in the middle.
                    transform: [{ translateY: picked !== null && !mine ? -layout.labelH / 2 : 0 }],
                    transitionProperty: 'transform',
                    transitionDuration: still ? 0 : 320,
                  } as object
                }
              >
                <Text
                  style={[
                    styles.nameText,
                    {
                      color: ink,
                      lineHeight: Math.floor((name.h - layout.labelH) / layout.nameLines[i]),
                      fontSize: layout.nameSize,
                      textAlign: side === 'a' ? 'left' : 'right',
                    },
                  ]}
                  numberOfLines={layout.nameLines[i]}
                >
                  {names[side]}
                </Text>
              </Animated.View>
            </View>
          </Pressable>
        );
      })}

      {scores ? (
        <Animated.View
          key={done ? 'result' : scores.key}
          pointerEvents="none"
          accessible
          accessibilityLabel={`${names.a} ${scores.a}, ${names.b} ${scores.b}`}
          style={[styles.scores, { transform: [{ translateX: push }] }, pushed]}
        >
          {SIDES.map((side, i) => (
            <Score
              key={side}
              value={scores[side]}
              side={side}
              at={layout.scores[i]}
              size={layout.scoreSize}
              colour={won === side ? wordsOn(groundOf(fighters[side].id)) : COLORS.beige}
              state={scores.to === null ? 'open' : scores.to === side ? 'won' : 'lost'}
              still={still}
            />
          ))}
        </Animated.View>
      ) : null}
      {ready && hung && (picked === null || live) ? (
        <View
          key={fight}
          pointerEvents="none"
          style={[styles.vs, { left: vs.x, top: vs.y }, TILTED]}
        >
          <VsClash
            order={order}
            kind={kind}
            width={vs.w}
            from={from}
            picked={picked}
            keen={hover}
            delay={SLAM_MS - 60}
            loud
            onStrike={onStrike}
          />
        </View>
      ) : null}

      {cells.map(({ test, at: spot, phase, i }) => (
        <TestCell
          key={test}
          test={test}
          size={layout.cell}
          big={layout.duel.w}
          at={spot}
          rowY={layout.row[0].y}
          phase={phase}
          tilt={TILT[i % TILT.length]}
          still={still}
        />
      ))}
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
  bloom: { position: 'absolute' },
  bloomMove: { transitionProperty: 'opacity', transitionDuration: '420ms' } as object,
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
  panel: { position: 'absolute', overflow: 'hidden', backgroundColor: 'rgba(245,235,220,0.05)' },
  panelFull: { backgroundColor: 'transparent', overflow: 'visible' },
  /** Over the paintings and the row under them both. */
  vs: { position: 'absolute', zIndex: 5 },
  touch: { position: 'absolute', zIndex: 3 },
  bar: { position: 'absolute', overflow: 'hidden' },
  barLeft: { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' },
  barSeam: { position: 'absolute', top: -1, bottom: -1, backgroundColor: VS_WHITE },
  barRim: {
    ...StyleSheet.absoluteFill,
    borderColor: VS_WHITE,
    borderBottomLeftRadius: FRAME_RADIUS,
    borderBottomRightRadius: FRAME_RADIUS,
  },
  dark: { backgroundColor: SURFACE.ink },
  name: { position: 'absolute' },
  nameText: { fontFamily: 'Flame-Regular' },
  nameLost: { opacity: 0.6 },
  label: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12, lineHeight: 16 },
  labelWide: { fontSize: 13.5, lineHeight: 18 },
  labelGone: { opacity: 0 },
  beside: { position: 'absolute' },
  scores: { ...StyleSheet.absoluteFill, zIndex: 4 },
  cell: { position: 'absolute', left: 0, top: 0 },
  cellShadow: { filter: 'drop-shadow(0 4px 7px rgba(0,0,0,0.34))' } as object,
  cellLabel: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11,
    lineHeight: 16,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
  cellLabelSmall: { fontSize: 10 },
  cellLabelWide: { marginTop: 4, fontSize: 13, lineHeight: 18 },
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
