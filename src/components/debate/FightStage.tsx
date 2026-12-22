// Any two people, one question, and a tap to answer it.
//
// Before you pick, the six tests wait underneath. Picking slaps your choice
// forward and sends each test over to whoever wins it, so the argument against
// you (or for you) arrives a piece at a time. Votes and the crowd come from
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
import { debateWords, fighterOf, judge, winsFor } from '../../lib/debate/debate';
import { debateLayout, type DebateLayout } from '../../lib/debate/debateLayout';
import type { Test } from '../../lib/clash/clash';
import type { Box } from '../../lib/game/packetLayout';
import { crowdSplit, type MatchupSide } from '../../lib/home/matchupVote';
import type { MatchupHero } from '../../lib/matchup';
import { TEST_ART, fitLine, testIcon } from '../clash/clashArt';
import { FighterSticker, type Spot } from '../clash/FighterSticker';
import { boxStyle } from '../game/packet/GuessField';
import { BALANCED, Rise } from '../game/packet/Rise';
import { playSound } from '../game/packet/sound';
import { RadialBloom } from '../ui/RadialBloom';
import { Text } from '../ui/Text';

const isWeb = Platform.OS === 'web';
const SIDES: MatchupSide[] = ['a', 'b'];

/** Your pick has landed, and the tests start to go over. */
const JUDGE_MS = 520;
const EACH_MS = 130;
const FLY_MS = 480;
/** How long to wait to hear whether this device has voted before showing it anyway. */
const PATIENCE_MS = 900;
/** A name that would have to be smaller than this goes on two lines. */
const SMALLEST_NAME = 16;

const FLASH = {
  from: { opacity: 0.8, transform: [{ scale: 0.4 }] },
  to: { opacity: 0, transform: [{ scale: 1.3 }] },
};
const LAND = cubicBezier(0.3, 1.32, 0.5, 1);

const buzz = (hard: boolean) => {
  if (isWeb) return;
  void Haptics.impactAsync(
    hard ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light,
  );
};

/** The same box, scaled about the middle of its floor and moved along. */
const standing = (b: Box, k: number, dx = 0): Box => ({
  x: b.x + dx + (b.w * (1 - k)) / 2,
  y: b.y + b.h * (1 - k),
  w: b.w * k,
  h: b.h * k,
});

function TestCell({
  test,
  size,
  at,
  spare,
  delay,
  still,
}: {
  test: Test;
  size: DebateLayout['cell'];
  at: Box;
  /** Level on this one, so it goes to nobody. */
  spare: boolean;
  delay: number;
  still: boolean;
}) {
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.cell,
        { width: size.w, height: size.h, opacity: spare ? 0 : 1 },
        {
          transform: [{ translateX: at.x + (at.w - size.w) / 2 }, { translateY: at.y }],
          transitionProperty: ['transform', 'opacity'],
          transitionDuration: still ? 0 : FLY_MS,
          transitionDelay: still ? 0 : delay,
          transitionTimingFunction: LAND,
        } as object,
      ]}
    >
      <Image
        source={{ uri: testIcon(test) }}
        style={[{ width: size.art, height: size.art }, isWeb && styles.cellShadow]}
        contentFit="contain"
        accessible={false}
      />
      <Text
        style={[
          styles.cellLabel,
          // Wider than its cell: only "Toughness" needs it, and its neighbours are short.
          { width: size.w + 30 },
          size.w < 56 && styles.cellLabelSmall,
          size.art > 50 && styles.cellLabelWide,
        ]}
        numberOfLines={1}
      >
        {test === 'skill' ? 'Skill' : TEST_ART[test].label}
      </Text>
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
  const [waited, setWaited] = useState(false);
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
        shapes: [fighters.a.ar, fighters.b.ar],
        tests: rounds.length,
        wins: [winsFor(rounds, 'a'), winsFor(rounds, 'b')],
      }),
    [width, height, top, fighters, rounds],
  );

  // Moving from one fight to the next, the last one's pick is there for a moment.
  const picked: MatchupSide | null =
    pickedId === heroA.id ? 'a' : pickedId === heroB.id ? 'b' : null;
  const names = { a: heroA.name, b: heroB.name };
  const done = picked !== null && (!live || judged);

  const vote = useCallback(
    (side: MatchupSide) => {
      const later = (ms: number, run: () => void) => timers.current.push(setTimeout(run, ms));
      setLive(true);
      setHover(null);
      castVote(side);
      buzz(true);
      if (sound) playSound('slap');
      const n = rounds.length;
      for (let i = 0; i < n && !reduced; i++) {
        later(JUDGE_MS + i * EACH_MS + FLY_MS * 0.6, () => {
          buzz(false);
          if (sound) playSound('slap', 0.3);
        });
      }
      later(reduced ? 0 : JUDGE_MS + n * EACH_MS + FLY_MS, () => {
        setJudged(true);
        onVoted?.();
      });
    },
    [castVote, sound, reduced, rounds.length, onVoted],
  );

  const words =
    picked &&
    debateWords(
      picked,
      names,
      rounds,
      crowdSplit(tally, winsFor(rounds, 'a'), winsFor(rounds, 'b')),
    );
  const title = done && words ? words.title : 'Who wins?';
  const line = done && words ? words.line : ask;
  const oneLine = Math.min(
    ...SIDES.map((s, i) => fitLine(names[s], layout.names[i].w, layout.nameSize)),
  );
  // "Contessa Erica Alexandra Del Portenza" is two lines, not one tiny one.
  const nameLines = oneLine < SMALLEST_NAME ? 2 : 1;
  const nameHeight = layout.names[0].h / nameLines;
  const nameSize = nameLines === 1 ? oneLine : Math.min(18, Math.floor(nameHeight / 1.22));
  const ready = loaded || waited;
  const still = reduced || (picked !== null && !live);

  const cells = rounds.map(({ test, to }, i) => {
    const waiting = layout.row[i];
    if (picked === null || to === null) {
      return { test, at: waiting, spare: picked !== null, i };
    }
    const before = winsFor(rounds.slice(0, i), to);
    return { test, at: layout.won[to === 'a' ? 0 : 1][before], spare: false, i };
  });

  return (
    <View style={{ height: layout.height }}>
      {SIDES.map((side, i) => {
        const shot = layout.shots[i];
        const size = shot.h * 2.1;
        const out = picked !== null && picked !== side;
        return (
          <View
            key={side}
            pointerEvents="none"
            style={[
              styles.bloom,
              isWeb && styles.bloomMove,
              {
                left: shot.x + shot.w / 2 - size / 2,
                top: shot.y + shot.h / 2 - size / 2,
                opacity: out ? 0.3 : hover === side ? 1 : 0.8,
              },
            ]}
          >
            <RadialBloom color={fighters[side].tint} size={size} opacity={0.62} />
          </View>
        );
      })}

      <Rise key={title} still={!live && !judged} style={[boxStyle(layout.title), styles.centre]}>
        <Text
          role="heading"
          aria-level={1}
          aria-live="polite"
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
        key={line}
        still={!live && !judged}
        delay={90}
        style={[boxStyle(layout.line), styles.under]}
      >
        <Text style={[styles.line, layout.wide && styles.lineWide]} numberOfLines={2}>
          {line}
        </Text>
      </Rise>

      {picked && live && !reduced ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.bloom,
            {
              left: layout.shots[picked === 'a' ? 0 : 1].x - layout.shots[0].h * 0.3,
              top: layout.shots[picked === 'a' ? 0 : 1].y - layout.shots[0].h * 0.1,
            },
            {
              animationName: FLASH,
              animationDuration: 460,
              animationTimingFunction: 'ease-out',
              animationFillMode: 'both',
            } as object as StyleProp<ViewStyle>,
          ]}
        >
          <RadialBloom color={COLORS.beige} size={layout.shots[0].h * 1.2} opacity={0.9} />
        </Animated.View>
      ) : null}

      {ready
        ? SIDES.map((side, i) => {
            const shot = layout.shots[i];
            const inward = side === 'a' ? 1 : -1;
            const won = picked === side;
            const lost = picked !== null && !won;
            const keen = picked === null && hover === side;
            const wary = picked === null && hover !== null && !keen;
            const spot: Spot = won
              ? { ...standing(shot, live ? 0.98 : 1.03), rot: 0, z: 3 }
              : lost
                ? { ...standing(shot, 0.9, -inward * shot.w * 0.03), rot: -inward * 5, dim: true }
                : keen
                  ? { ...standing(shot, 1.04, inward * shot.w * 0.015), rot: inward * 2.5, z: 3 }
                  : {
                      ...standing(shot, wary ? 0.98 : 1),
                      rot: inward * (wary ? -2.5 : -1.5),
                      z: 2,
                    };
            return (
              <FighterSticker
                key={side}
                fighter={fighters[side]}
                spot={spot}
                base={shot}
                facing={side === 'a' ? 1 : -1}
                way={{ x: inward, y: 0 }}
                act={won && live ? 'win' : 'none'}
                still={still}
              />
            );
          })
        : null}

      {SIDES.map((side, i) => {
        const shot = layout.shots[i];
        const name = layout.names[i];
        const x = side === 'a' ? Math.min(shot.x, name.x) : width / 2;
        const right = side === 'a' ? width / 2 : Math.max(shot.x + shot.w, name.x + name.w);
        return (
          <Pressable
            key={side}
            role="button"
            accessibilityLabel={
              picked === null ? `${names[side]} wins` : `${names[side]}, ${opens}`
            }
            onPress={() => (picked === null ? vote(side) : onOpen(side))}
            onHoverIn={() => setHover(side)}
            onHoverOut={() => setHover((h) => (h === side ? null : h))}
            disabled={!ready}
            style={[
              styles.touch,
              { left: x, width: right - x, top: shot.y, height: name.y + name.h - shot.y },
            ]}
          >
            <Text
              style={[
                styles.name,
                {
                  left: name.x - x,
                  top: name.y - shot.y,
                  width: name.w,
                  height: name.h,
                  lineHeight: nameHeight,
                  fontSize: nameSize,
                },
                picked === side && styles.namePicked,
                picked !== null && picked !== side && styles.nameLost,
              ]}
              numberOfLines={nameLines}
            >
              {names[side]}
            </Text>
          </Pressable>
        );
      })}

      {cells.map(({ test, at, spare, i }) => (
        <TestCell
          key={test}
          test={test}
          size={layout.cell}
          at={at}
          spare={spare}
          delay={live ? JUDGE_MS + i * EACH_MS : 0}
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
  touch: { position: 'absolute', zIndex: 5 },
  name: {
    position: 'absolute',
    fontFamily: 'Flame-Regular',
    color: INK_TEXT.primary,
    textAlign: 'center',
  },
  namePicked: { color: COLORS.orange },
  nameLost: { color: INK_TEXT.faint },
  cell: { position: 'absolute', left: 0, top: 0, zIndex: 4, alignItems: 'center' },
  cellShadow: { filter: 'drop-shadow(0 4px 7px rgba(0,0,0,0.34))' } as object,
  cellLabel: {
    marginTop: 2,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11,
    lineHeight: 16,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
  cellLabelSmall: { fontSize: 10 },
  cellLabelWide: { marginTop: 6, fontSize: 13, lineHeight: 18 },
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
