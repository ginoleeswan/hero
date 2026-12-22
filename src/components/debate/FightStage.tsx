// Any two people, one question, and a tap to answer it.
//
// Before you pick, the six tests wait underneath. Picking pushes the edge between
// the paintings over, and then sticks each test on to whoever wins it, so the
// argument against you (or for you) arrives a piece at a time. Votes and the crowd come from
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
import { vsOrder } from '../../lib/debate/vs';
import type { MatchupHero } from '../../lib/matchup';
import { fitLine } from '../../lib/game/fit';
import { TEST_ART, testIcon, testSticker } from '../clash/clashArt';
import { boxStyle } from '../game/packet/GuessField';
import { BALANCED, Rise } from '../game/packet/Rise';
import { playSound } from '../game/packet/sound';
import { RadialBloom } from '../ui/RadialBloom';
import { Text } from '../ui/Text';
import { VS_TILT } from '../../lib/debate/painting';
import { VsClash } from '../vs/VsClash';
import { useVsKind } from '../vs/useVsKind';
import { FacingPair, JOLT, SLAM_MS } from './FacingPair';

const isWeb = Platform.OS === 'web';
const SIDES: MatchupSide[] = ['a', 'b'];

/** Your pick has landed, and the tests start to go over. */
const JUDGE_MS = 520;
const EACH_MS = 130;
const FLY_MS = 480;
/** How long to wait to hear whether this device has voted before showing it anyway. */
const PATIENCE_MS = 900;

const FLASH = {
  from: { opacity: 0.8, transform: [{ scale: 0.4 }] },
  to: { opacity: 0, transform: [{ scale: 1.3 }] },
};
/** The same angle the cut between them was worked out for. */
const TILTED = { transform: [{ rotate: `${VS_TILT}deg` }] };
const LAND = cubicBezier(0.3, 1.32, 0.5, 1);

const buzz = (hard: boolean) => {
  if (isWeb) return;
  void Haptics.impactAsync(
    hard ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Light,
  );
};

/** Nobody sticks a sticker on straight. */
const TILT = [-7, 5, -3, 8, -5, 4];

function TestCell({
  test,
  size,
  at,
  spare,
  stuck,
  tilt,
  delay,
  still,
}: {
  test: Test;
  size: DebateLayout['cell'];
  at: Box;
  /** Level on this one, so it goes to nobody. */
  spare: boolean;
  /** On somebody's painting, rather than waiting. */
  stuck: boolean;
  tilt: number;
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
      <View
        style={[
          { width: size.art, height: size.art },
          isWeb && styles.cellShadow,
          stuck && { transform: [{ rotate: `${tilt}deg` }] },
        ]}
      >
        {/* A label until somebody wins it, and then a sticker. Both are there from
            the start, so nothing is fetched while it is in the air. */}
        {[testIcon(test, size.art), testSticker(test, size.art)].map((uri, i) => (
          <Animated.View
            key={uri}
            style={[
              StyleSheet.absoluteFill,
              {
                opacity: stuck === (i === 1) ? 1 : 0,
                transitionProperty: 'opacity',
                transitionDuration: still ? 0 : 160,
                transitionDelay: still ? 0 : delay,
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
      </View>
      <Text
        style={[
          styles.cellLabel,
          // Wider than its cell: only "Toughness" needs it, and its neighbours are short.
          { width: size.w + 30 },
          size.w < 58 && styles.cellLabelSmall,
          size.art > 50 && styles.cellLabelWide,
          stuck && styles.cellLabelStuck,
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
        tests: rounds.length,
        wins: [winsFor(rounds, 'a'), winsFor(rounds, 'b')],
      }),
    [width, height, top, rounds, heroA.name, heroB.name],
  );

  const fight = `${heroA.id}-${heroB.id}`;
  const order = useMemo(
    () => vsOrder(Object.fromEntries(rounds.map((r) => [r.test, r.a + r.b])), fight),
    [rounds, fight],
  );
  const kind = useVsKind(order, fight);
  const { panel, vs } = layout;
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
  const title = done && words ? words.title : 'Who wins?';
  const line = done && words ? words.line : ask;
  const ready = loaded || waited;
  const still = reduced || (picked !== null && !live);

  const cells = rounds.map(({ test, to }, i) => {
    const waiting = layout.row[i];
    if (picked === null || to === null) {
      return { test, at: waiting, spare: picked !== null, stuck: false, i };
    }
    const before = winsFor(rounds.slice(0, i), to);
    return { test, at: layout.won[to === 'a' ? 0 : 1][before], spare: false, stuck: true, i };
  });

  return (
    <View style={{ height: layout.height }}>
      {/* The colours of both, thrown on the wall behind. */}
      {SIDES.map((side) => {
        const size = panel.w * 0.95;
        const out = picked !== null && picked !== side;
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
            won={picked}
            keen={picked === null ? hover : null}
            apart={!hung}
            still={still}
            shaded
            melt={layout.pop === 0}
            pop={layout.pop}
            seat={seat}
            cut={struck || still ? kind : null}
            onReady={hang}
          />
        ) : null}
        {picked && live && !reduced ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.bloom,
              {
                left: panel.w * (picked === 'a' ? 0.28 : 0.72) - panel.h * 0.7,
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
        {SIDES.map((side, i) => {
          const name = layout.names[i];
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
              style={[styles.touch, side === 'a' ? styles.touchLeft : styles.touchRight]}
            >
              <Text
                style={[
                  styles.name,
                  {
                    // From the floor up, so a name that turns out to fit on one line
                    // still stands level with the other.
                    bottom: panel.y + panel.h - name.y - name.h,
                    width: name.w,
                    lineHeight: Math.floor(name.h / layout.nameLines[i]),
                    fontSize: layout.nameSize,
                    textAlign: side === 'a' ? 'left' : 'right',
                  },
                  side === 'a'
                    ? { left: name.x - panel.x }
                    : { right: panel.x + panel.w - name.x - name.w },
                  picked === side && styles.namePicked,
                  picked !== null && picked !== side && styles.nameLost,
                ]}
                numberOfLines={layout.nameLines[i]}
              >
                {names[side]}
              </Text>
            </Pressable>
          );
        })}
      </Animated.View>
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

      {cells.map(({ test, at, spare, stuck, i }) => (
        <TestCell
          key={test}
          test={test}
          size={layout.cell}
          at={at}
          spare={spare}
          stuck={stuck}
          tilt={TILT[i % TILT.length]}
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
  panel: { position: 'absolute', overflow: 'hidden', backgroundColor: 'rgba(245,235,220,0.05)' },
  panelFull: { backgroundColor: 'transparent', overflow: 'visible' },
  /** Over the paintings and the row under them both. */
  vs: { position: 'absolute', zIndex: 5 },
  touch: { position: 'absolute', top: 0, bottom: 0, width: '50%' },
  touchLeft: { left: 0 },
  touchRight: { right: 0 },
  name: {
    position: 'absolute',
    fontFamily: 'Flame-Regular',
    color: INK_TEXT.primary,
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
  /** Over a painting, whatever colour that is. */
  cellLabelStuck: {
    color: COLORS.beige,
    textShadowColor: 'rgba(11,24,32,0.95)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
  },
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
