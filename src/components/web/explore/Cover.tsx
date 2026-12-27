// The first thing on Explore, and there is a new one every day: today's date, and somebody
// stood in front of it, with one true thing about them. The days before it are under it, and
// so is tomorrow's, who is still in the dark. See lib/cover for who it is and where it all goes.
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { coverToday, weekOf, whyOf, type CoverDay } from '../../../lib/cover/cover';
import {
  BUTTON,
  coverLayout,
  LEADING,
  lineHigh,
  MEASURE,
  STRIP,
  type CoverLayout,
} from '../../../lib/cover/layout';
import { lightOf } from '../../../lib/debate/light';
import { atSide, crownOf, looksOf, stand, type Standing } from '../../../lib/debate/stand';
import { figureUrl } from '../../../lib/game/figures';
import { companion, type StageSpot } from '../../../lib/profile/stage';
import { groundOf } from '../../../lib/profile/star';
import { boxStyle } from '../../game/packet/GuessField';
import { CallButton } from '../../landing/CallButton';
import { cutout } from '../../landing/cutout';
import { GRAIN, INK, ink, lamp } from '../../landing/light';
import { PAPER_SHEET_RADIUS } from '../../ui/PaperSheet';
import { Text } from '../../ui/Text';
import { Days } from './Days';

const SETTLE = cubicBezier(0.16, 1, 0.3, 1);
/** How long whoever was there takes to go. */
const GONE = 180;
/** Whoever is next waits for most of that: two numbers at once are neither of them. */
const AFTER = 110;
/** How far along a finger goes before it means the next one. */
const FLICK = 44;

const still0 = [{ translateX: 0 }, { translateY: 0 }];
const comes = (x: number, y: number, delay: number, ms = 640) =>
  ({
    animationName: { from: { opacity: 0, transform: [{ translateX: x }, { translateY: y }] }, to: { opacity: 1, transform: still0 } },
    animationDuration: ms,
    animationDelay: delay,
    animationTimingFunction: SETTLE,
    animationFillMode: 'backwards',
  }) as object; // prettier-ignore
const goes = (x: number, y: number) =>
  ({
    animationName: { from: { opacity: 1, transform: still0 }, to: { opacity: 0, transform: [{ translateX: x }, { translateY: y }] } },
    animationDuration: GONE,
    animationTimingFunction: 'ease-in',
    animationFillMode: 'forwards',
  }) as object; // prettier-ignore

interface Stage {
  width: number;
  height: number;
  top: number;
}

/** Where they stand. Whoever's painting stopped behind their head has that at the edge. */
function spotOf(id: string, l: CoverLayout, { width, top }: Stage): Standing | null {
  if (l.beside) {
    const spot: StageSpot = {
      beside: true, head: l.head, eyes: l.eyes, nose: l.nose, top, name: l.name, room: l.room,
      photo: { x: 0, y: 0, size: 0 }, words: 0, foot: l.height,
    }; // prettier-ignore
    return companion(id, spot, width);
  }
  const looks = looksOf(id);
  const at = stand(id, {
    x: looks === 'right' ? l.nose : width - l.nose,
    y: l.eyes,
    size: l.head,
    looks,
  });
  if (!at?.cut) return at;
  // On a phone it is never far off, and nearer the side is better than a straight edge.
  const short = looks === 'right' ? at.x : width - at.x - at.w;
  return short > 0
    ? { ...at, x: at.x + (looks === 'right' ? -short : short) }
    : atSide(at, width, looks);
}

/** One day's picture: the light, the date, and whoever is in front of it. */
function Picture({
  day,
  stage,
  dir,
  leaving = false,
  first,
}: {
  day: CoverDay;
  stage: Stage;
  /** Which way along the week it was, for them to come from there. */
  dir: number;
  leaving?: boolean;
  first: boolean;
}) {
  const still = useReducedMotion();
  const { cover, when } = day;
  const l = useMemo(() => layoutOf(day, stage), [day, stage]);
  const at = useMemo(() => spotOf(cover.id, l, stage), [cover.id, l, stage]);
  const light = lightOf(groundOf(cover.id));
  const dark = when === 'next';
  const move = (x: number, y: number, delay: number) =>
    still ? null : leaving ? goes(-x * 0.7, -y * 0.7) : comes(x, y, delay + (first ? 80 : AFTER));
  const middle = l.beside ? stage.width - l.head * 1.7 : stage.width / 2;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundImage: l.beside
              ? lamp(`${middle}px ${l.eyes - l.head * 0.1}px`, `${l.head * 4.4}px ${l.head * 2.7}px`, light) // prettier-ignore
              : lamp(`50% ${l.eyes - l.head * 0.5}px`, `${stage.width * 1.05}px ${l.height * 0.47}px`, light), // prettier-ignore
          } as object,
          move(0, 0, 0),
        ]}
      />
      <Animated.View style={[StyleSheet.absoluteFill, move(0, 34, 40)]}>
        <Text
          aria-hidden
          style={[
            styles.number,
            {
              left: l.number.x,
              top: l.number.y,
              width: l.number.w * 1.1,
              fontSize: l.number.size,
              lineHeight: l.number.size,
              letterSpacing: l.number.tight,
            },
          ]}
        >
          {day.number}
        </Text>
      </Animated.View>
      {at ? (
        <Animated.View style={[styles.at, boxStyle(at), move((dir || 1) * 70, 0, 90)]}>
          <Image
            source={{ uri: figureUrl(cover.id, at.w) }}
            placeholder={{ uri: cutout(cover.id) }}
            placeholderContentFit="fill"
            contentFit="fill"
            priority="high"
            accessible={false}
            style={[StyleSheet.absoluteFill, at.flip && styles.flip, dark ? styles.dark : styles.rim]}
          />
        </Animated.View>
      ) : null}
    </View>
  ); // prettier-ignore
}

const titleOf = (day: CoverDay) => (day.when === 'next' ? 'Who’s next?' : day.cover.name);
const sayOf = (day: CoverDay) =>
  day.when === 'next' ? 'Come back tomorrow and find out.' : day.cover.line;
const layoutOf = (day: CoverDay, stage: Stage) =>
  coverLayout(
    {
      number: day.number,
      name: titleOf(day),
      crown: crownOf(day.cover.id),
      line: sayOf(day),
      why: whyOf(day.date),
    },
    stage,
  );

export function Cover({
  width,
  height,
  top,
  onMeet,
  onGuess,
}: Stage & {
  onMeet: (id: string, name: string) => void;
  /** Today's packet, for whoever would rather not wait until tomorrow. */
  onGuess: () => void;
}) {
  const still = useReducedMotion();
  const [week] = useState(() => weekOf(coverToday(new Date())));
  const [shown, setShown] = useState({ on: week.length - 2, was: -1 });
  const stage = useMemo(() => ({ width, height, top }), [width, height, top]);
  const day = week[shown.on];
  const before = shown.was >= 0 ? week[shown.was] : null;
  const next = day.when === 'next';
  const dir = before ? Math.sign(shown.on - shown.was) : 1;
  const title = titleOf(day);
  const l = useMemo(() => layoutOf(day, stage), [day, stage]);
  const pick = (i: number) => {
    if (i >= 0 && i < week.length && i !== shown.on) setShown({ on: i, was: shown.on });
  };

  // Whoever was there is only kept for as long as it takes them to go.
  const [left, setLeft] = useState(-1);
  useEffect(() => {
    if (shown.was < 0) return;
    const id = setTimeout(() => setLeft(shown.on), still ? 0 : GONE + 40);
    return () => clearTimeout(id);
  }, [shown, still]);
  // Yesterday's is the one people look at next.
  useEffect(() => {
    const id = setTimeout(() => void Image.prefetch(cutout(week[week.length - 3].cover.id)), 1800);
    return () => clearTimeout(id);
  }, [week]);

  const finger = useRef<{ x: number; y: number } | null>(null);
  const words = (i: number) => (still ? null : comes(0, 16, 160 + i * 60, 560));
  const why = whyOf(day.date);
  const { beside, at, edge, room, name } = l;
  const middle = beside ? null : styles.middle;

  return (
    <View
      role="region"
      aria-label="Today’s cover"
      style={[styles.stage, { height: l.height + PAPER_SHEET_RADIUS }]}
      onTouchStart={({ nativeEvent: e }) => {
        finger.current = { x: e.pageX, y: e.pageY };
      }}
      onTouchEnd={({ nativeEvent: e }) => {
        const from = finger.current;
        finger.current = null;
        if (!from) return;
        const [x, y] = [e.pageX - from.x, e.pageY - from.y];
        if (Math.abs(x) > FLICK && Math.abs(x) > Math.abs(y) * 1.6) pick(shown.on - Math.sign(x));
      }}
    >
      {before && left !== shown.on ? (
        <Picture key={before.date} day={before} stage={stage} dir={dir} leaving first={false} />
      ) : null}
      <Picture key={`${day.date} on`} day={day} stage={stage} dir={dir} first={!before} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.grain]} />
      <View
        pointerEvents="none"
        style={[
          styles.floor,
          beside
            ? { height: l.height * 0.3 }
            : { top: at.name - l.head * 0.5, height: l.height + PAPER_SHEET_RADIUS - at.name + l.head * 0.5 }, // prettier-ignore
          beside ? styles.floorBeside : styles.floorUnder,
        ]}
      />
      <View
        key={day.date}
        pointerEvents="box-none"
        style={[
          styles.at,
          { left: edge, width: room },
          // However long the line comes out, it is their side that gives and not the button's.
          beside ? { top: at.long ?? at.name } : { bottom: l.height + PAPER_SHEET_RADIUS - at.button - BUTTON.phone },
          beside ? null : styles.centred,
        ]}
      >
        {at.long === null ? null : (
          <Animated.View style={words(0)}>
            <Text style={[styles.long, middle]}>{why ?? day.long}</Text>
          </Animated.View>
        )}
        <Animated.View style={words(1)}>
          <View role="heading" aria-level={1} accessibilityLabel={title}>
            {name.lines.map((words, i) => (
              <Text
                key={words}
                style={[
                  styles.name,
                  middle,
                  { fontSize: name.size, lineHeight: name.lineHeight },
                  i > 0 && { marginTop: name.step - name.lineHeight },
                ]}
              >
                {words}
              </Text>
            ))}
          </View>
        </Animated.View>
        <Animated.View style={[{ maxWidth: MEASURE, marginTop: beside ? 8 : 1 }, words(2)]}>
          <Text style={[styles.line, middle, { fontSize: l.lineSize, lineHeight: Math.round(l.lineSize * LEADING) }]}>
            {sayOf(day)}
          </Text>
        </Animated.View>
        <Animated.View style={[styles.call, { marginTop: at.button - at.line - lineHigh(sayOf(day).length, l.lineSize, Math.min(room, MEASURE)) }, words(3)]}>
          <CallButton
            tight={!beside}
            label={next ? 'Play today’s packet' : `Meet ${day.cover.name}`}
            onPress={() => (next ? onGuess() : onMeet(day.cover.id, day.cover.name))}
          />
        </Animated.View>
      </View>
      <View style={[styles.at, { top: at.strip, height: STRIP }, beside ? { left: edge - 10, width: 476 } : { left: 8, right: 8 }]}>
        <Days week={week} on={shown.on} onPick={pick} />
      </View>
    </View>
  ); // prettier-ignore
}

const styles = StyleSheet.create({
  stage: { width: '100%', overflow: 'hidden', backgroundColor: INK, touchAction: 'pan-y' } as object,
  at: { position: 'absolute' },
  centred: { alignItems: 'center' },
  call: { flexDirection: 'row' },
  middle: { textAlign: 'center' },
  flip: { transform: [{ scaleX: -1 }] },
  rim: { filter: 'drop-shadow(0 4px 18px rgba(11,24,32,0.5))' } as object,
  /** Nobody can say who it is yet, but the shape of them is there to guess from. */
  dark: { filter: 'brightness(0)', opacity: 0.94 } as object,
  number: { position: 'absolute', fontFamily: 'Flame-Regular', color: COLORS.beige },
  grain: { backgroundImage: GRAIN, mixBlendMode: 'overlay', opacity: 0.14 } as object,
  floor: { position: 'absolute', left: 0, right: 0 },
  floorBeside: {
    bottom: 0,
    backgroundImage: `linear-gradient(to bottom, ${ink(0)}, ${ink(0.7)} 62%, ${ink(0.94)})`,
  } as object,
  floorUnder: {
    backgroundImage: `linear-gradient(to bottom, ${ink(0)}, ${ink(0.82)} 26%, ${ink(0.97)} 44%, ${ink(1)})`,
  } as object,
  long: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, lineHeight: 22, color: INK_TEXT.muted },
  name: { fontFamily: 'Flame-Regular', color: COLORS.beige },
  line: { fontFamily: 'FlameSans-Regular', color: COLORS.beige, textWrap: 'balance' } as object,
}); // prettier-ignore
