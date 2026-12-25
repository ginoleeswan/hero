// "Your turn": somebody in their own light, whoever is with them down one side and against them
// down the other, and a thread of light to each. Tap any of them and they come to the middle,
// with what was written about the two of them, and it goes on for as long as you do. Or name
// anybody at all. Who goes where is in lib/landing/web.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT, PAPER_TEXT } from '../../constants/colors';
import type { Wander } from '../../hooks/useCircle';
import { fitLine } from '../../lib/game/fit';
import { shortened, type Person, type Side } from '../../lib/landing/circles';
import { CHEST, fits, NAMED, OVER, UNDER, webLayout, type Point, type Seat, type WebLayout } from '../../lib/landing/web'; // prettier-ignore
import { looksOf } from '../../lib/debate/stand';
import { groundOf } from '../../lib/profile/star';
import { Text } from '../ui/Text';
import { Bust } from './Bust';
import { CallButton } from './CallButton';
import { bloom, GRAIN, INK } from './light';
import { NameField } from './NameField';
import { STRANDS } from './Threads';

const SETTLE = cubicBezier(0.16, 1, 0.3, 1);
const SPRING = cubicBezier(0.3, 1.5, 0.5, 1);
const come = (animationName: object, after: number, ms: number, timing: object = SETTLE) =>
  ({
    animationName,
    animationDuration: ms,
    animationDelay: after,
    animationTimingFunction: timing,
    animationFillMode: 'backwards',
  }) as object;
/** From where they were tapped to the middle. Or, for one that was named, from a little way off. */
const arriving = (from: Trip | null) => ({
  from: from
    ? {
        opacity: 1,
        transform: [{ translateX: from.x }, { translateY: from.y }, { scale: from.scale }],
      }
    : { opacity: 0, transform: [{ translateX: 0 }, { translateY: 26 }, { scale: 0.9 }] },
  to: { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] },
});
const LIT = {
  from: { opacity: 0, transform: [{ scale: 0.82 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};
const SEEN = { from: { opacity: 0 }, to: { opacity: 1 } };

/** Said of somebody when nobody has said anything better. */
const WORD: Record<Side, string | null> = { with: 'Ally', against: 'Enemy', like: null };
/** On ink, for the words. */
const HUE: Record<Side, string> = { with: '#6BD3DA', against: '#FFA06B', like: '#D9CBB6' };
/** The light they are in, and what the thread to them turns into. */
const LIGHT: Record<Side, string> = { with: '#1f9fb4', against: '#e4521b', like: '#8d7a5c' };

/** From somebody's place at the side to the middle, and how much smaller they were there. */
interface Trip extends Point {
  to: string;
  scale: number;
}
/** As many as anybody has, for while it is being found out. */
const NOBODY = { id: '', name: '', world: '', art: null };
const WAITING = (['with', 'against'] as const).map((side) => ({
  side,
  ties: [0, 1, 2].map(() => ({ who: NOBODY, word: null })),
}));

export function Connections({
  width,
  edge,
  around,
  chosen,
  onName,
  onMeet,
}: {
  /** Of the column it is in, and from there to the edge of the screen. */
  width: number;
  edge: number;
  around: Wander;
  /** False until they have said who. */
  chosen: boolean;
  onName: (who: Person) => void;
  onMeet: (who: Person) => void;
}) {
  const still = useReducedMotion();
  const { from, circle, note, failed, data } = around;
  const who = circle?.who ?? around.who;
  const wide = width >= 860;
  const stage = wide ? Math.round(width * 0.58) : width;
  const at = useMemo(
    () => webLayout(stage, circle?.groups ?? WAITING, who.id),
    [stage, circle?.groups, who.id],
  );
  const alone = circle !== null && circle.groups.length === 0;
  const [trip, setTrip] = useState<Trip | null>(null);
  const step = ({ tie, x, y }: Seat) => {
    setTrip({
      to: tie.who.id,
      x: x - at.middle.x,
      y: y - at.middle.y,
      scale: fits(tie.who.id, at.head, 'side') / fits(tie.who.id, at.unit, 'middle'),
    });
    around.step(tie.who);
  };

  const words = failed
    ? 'That did not load.'
    : alone
      ? `Nobody has said who ${who.name} knows yet.`
      : note
        ? wide
          ? note
          : shortened(note)
        : null;
  // On one line, whatever there is for it.
  const big = fitLine('Your turn.', width * 0.36, 84);
  const title = (
    <View>
      <Text
        role="heading"
        aria-level={2}
        style={[
          styles.title,
          wide && styles.titleWide,
          wide && { fontSize: big, lineHeight: big * 1.22 },
        ]}
      >
        Your turn.
      </Text>
      <Text style={[styles.line, wide && styles.lineWide]}>
        Type any name to see who they know. Tap anyone and keep going.
      </Text>
    </View>
  );
  const field = <NameField data={data} onPick={onName} />;
  const said = (
    // Nothing yet, and there is no hole where it will be. From the first tap on, the same room.
    <View
      aria-live="polite"
      style={words || from ? [styles.said, wide ? styles.saidWide : styles.saidSmall] : null}
    >
      {words ? (
        <Animated.View
          key={`${who.id} ${words.length}`}
          style={still ? null : come(SEEN, 200, 500)}
        >
          <Text style={[styles.note, wide && styles.noteWide]}>{words}</Text>
        </Animated.View>
      ) : null}
    </View>
  );
  const go = (
    <View style={[styles.go, !wide && styles.goSmall]}>
      {failed ? (
        <CallButton label="Try again" role="button" quiet paper onPress={around.retry} />
      ) : (
        <>
          {from ? (
            <Pressable
              role="button"
              accessibilityLabel={`Back to ${from.name}`}
              onPress={around.back}
              style={({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) => [
                styles.back,
                hovered && styles.backOver,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="arrow-back" size={22} color={COLORS.deepNavy} />
            </Pressable>
          ) : null}
          <CallButton
            label={`Meet ${who.name}`}
            quiet={!chosen}
            paper
            onPress={() => onMeet(who)}
          />
        </>
      )}
    </View>
  );
  const web = (
    <Web
      at={at}
      who={who}
      waiting={!circle}
      wide={stage >= 520}
      still={still}
      trip={trip?.to === who.id ? trip : null}
      onStep={step}
    />
  );

  return (
    <View style={[styles.scene, wide && styles.sceneWide, { paddingHorizontal: edge }]}>
      {wide ? (
        <View style={styles.beside}>
          <View style={styles.words}>
            {title}
            <View style={styles.ask}>{field}</View>
            {go}
            {said}
          </View>
          {web}
        </View>
      ) : (
        <>
          {title}
          <View style={styles.ask}>{field}</View>
          <View style={styles.middle}>{web}</View>
          {said}
          {go}
        </>
      )}
    </View>
  );
}

function Web({
  at,
  who,
  waiting,
  wide,
  still,
  trip,
  onStep,
}: {
  at: WebLayout;
  who: Person;
  waiting: boolean;
  wide: boolean;
  still: boolean;
  trip: Trip | null;
  onStep: (seat: Seat) => void;
}) {
  const { width, height, middle, unit, head, between, seats, sill, rises } = at;
  const own = groundOf(who.id);
  const size = Math.floor(fitLine(who.name, between, wide ? 42 : 27));
  // Whichever of them there is room for, and none of either is better than half of one.
  const under = [who.real, who.world].find(
    (w) => w && w !== who.name && w.length * LETTER <= between,
  );
  const inside = ({ x, y }: Point) => ({ x: x + WIDER, y: y - sill });
  const come1 = useMemo(() => arriving(trip), [trip]);
  return (
    <View style={[{ width, height: height + FOOT }, styles.framed]}>
      {/* A window on to them, on the beige: the ones at the top stand up out of it. */}
      <View
        pointerEvents="none"
        style={[
          styles.window,
          { top: sill, height: height + FOOT - sill },
          still ? null : styles.opens,
        ]}
      >
        <View style={[StyleSheet.absoluteFill, styles.grain]} />
        <Lamp
          key={`${who.id} lamp`}
          at={inside(middle)}
          across={unit * 5.4}
          hue={own}
          most={0.8}
          still={still}
          after={0}
        />
        {seats.map((seat, i) => (
          <Lamp
            key={waiting ? i : `${who.id} ${seat.tie.who.id}`}
            at={inside(seat)}
            across={head * 4.8}
            hue={LIGHT[seat.side]}
            most={waiting ? 0.22 : 0.66}
            still={still}
            after={arrives(i)}
          />
        ))}
      </View>
      {waiting ? null : (
        <svg width={width} height={height} style={{ position: 'absolute' }} aria-hidden>
          <defs>
            {seats.map((seat, i) => (
              <linearGradient
                key={i}
                id={`tie${i}`}
                gradientUnits="userSpaceOnUse"
                x1={middle.x}
                y1={middle.y}
                x2={seat.x}
                // Straight across, there is nothing for it to be painted on.
                y2={seat.y + 0.1}
              >
                <stop offset="0.3" stopColor={own} />
                <stop offset="0.8" stopColor={HUE[seat.side]} />
              </linearGradient>
            ))}
          </defs>
          {seats.map((seat, i) => (
            <Thread key={`${who.id} ${seat.tie.who.id}`} still={still} after={arrives(i) - 260}>
              {STRANDS.map(([w, o]) => (
                <path
                  key={w}
                  d={seat.thread}
                  fill="none"
                  stroke={`url(#tie${i})`}
                  strokeWidth={w * 0.8}
                  strokeOpacity={o}
                  strokeLinecap="round"
                  pathLength={1}
                />
              ))}
            </Thread>
          ))}
        </svg>
      )}
      <Animated.View
        key={who.id}
        style={[
          StyleSheet.absoluteFill,
          { transformOrigin: `${middle.x}px ${middle.y}px` } as object,
          still ? null : come(come1, 0, 680),
        ]}
      >
        <Bust
          who={who}
          {...middle}
          size={fits(who.id, unit, 'middle')}
          looks={looksOf(who.id)}
          down={CHEST}
          eager
        />
      </Animated.View>
      {seats.map((seat, i) =>
        waiting ? null : (
          <Around
            key={`${who.id} ${seat.tie.who.id}`}
            seat={seat}
            edge={Math.min(seat.x, width - seat.x)}
            head={head}
            up={rises && seat.row === 0}
            wide={wide}
            after={arrives(i)}
            still={still}
            onStep={onStep}
          />
        ),
      )}
      <Animated.View
        key={`${who.id} name`}
        pointerEvents="none"
        style={[
          styles.at,
          styles.named,
          {
            left: 0,
            right: 0,
            top: middle.y + unit * CHEST - NAMED[wide ? 'wide' : 'small'] * 0.2,
          },
          still ? null : come(SEEN, 260, 420),
        ]}
      >
        <Text
          numberOfLines={1}
          style={[styles.name, { fontSize: size, lineHeight: Math.ceil(size * 1.24) }]}
        >
          {who.name}
        </Text>
        <Text numberOfLines={1} style={[styles.under, { maxWidth: between }]}>
          {under ?? ''}
        </Text>
      </Animated.View>
    </View>
  );
}

/** Under the last name, and out at each side past the column. */
const FOOT = 20;
const WIDER = 8;

/** About as wide as one is, at the size of what goes under a name. */
const LETTER = 7;

/** They are lit one after another, as the thread gets to them. */
const arrives = (i: number) => 420 + i * 70;

function Lamp({
  at,
  across,
  hue,
  most,
  after,
  still,
}: {
  at: Point;
  across: number;
  hue: string;
  most: number;
  after: number;
  still: boolean;
}) {
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.at,
        {
          left: at.x - across / 2,
          top: at.y - across / 2,
          width: across,
          height: across,
          backgroundImage: bloom(hue, '50% 50%', most),
        } as object,
        still ? null : come(SEEN, after, 640),
      ]}
    />
  );
}

/** From the middle of one to the middle of the other, behind them both. */
function Thread({
  still,
  after,
  children,
}: {
  still: boolean;
  after: number;
  children: ReactNode;
}) {
  const el = useRef<SVGGElement>(null);
  useEffect(() => {
    if (still) return;
    const run = el.current?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
      duration: 520,
      delay: after,
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      fill: 'backwards',
    });
    return () => run?.cancel();
  }, [still, after]);
  return (
    <g ref={el} strokeDasharray="1 2">
      {children}
    </g>
  );
}

function Around({
  seat,
  edge,
  head,
  up,
  wide,
  after,
  still,
  onStep,
}: {
  seat: Seat;
  /** From the middle of them to the side of the window. */
  edge: number;
  head: number;
  up: boolean;
  wide: boolean;
  after: number;
  still: boolean;
  onStep: (seat: Seat) => void;
}) {
  const { tie, side, row, x, y, looks } = seat;
  const { who } = tie;
  const word = tie.word ?? WORD[side];
  const [over, setOver] = useState(false);
  const room = Math.round(head * (wide ? 2.5 : 2.1));
  const tall = head * (OVER + UNDER);
  const biggest = wide ? 18 : 15;
  // "Destroyed her world" is longer than there is room for at the side of a phone: a little
  // smaller, and then a little nearer the middle, and never cut off.
  const most = wide ? 13 : 12;
  const long = (word?.length ?? 0) * 0.55;
  const small = Math.max(11, Math.min(most, (edge * 2 - 10) / long));
  const inward = Math.max(0, long * small - edge * 2 + 10) / 2;
  return (
    <Animated.View
      style={[
        styles.at,
        // Hair goes up behind the name of whoever is over it.
        { left: x - room / 2, top: y - head * OVER, width: room, zIndex: 9 - row },
        still ? null : come(LIT, after, 520, SPRING),
      ]}
    >
      <Pressable
        role="button"
        accessibilityLabel={word ? `${who.name}, ${word}` : who.name}
        onPress={() => onStep(seat)}
        onHoverIn={() => setOver(true)}
        onHoverOut={() => setOver(false)}
      >
        {({ pressed }) => (
          <>
            <Animated.View
              pointerEvents="none"
              style={
                {
                  height: tall - head * 0.2,
                  transform: [{ scale: pressed ? 0.95 : over && !still ? 1.09 : 1 }],
                  transitionProperty: 'transform',
                  transitionDuration: still ? 0 : pressed ? 90 : 280,
                  transitionTimingFunction: pressed ? 'ease-out' : SPRING,
                } as object
              }
            >
              <Bust
                who={who}
                x={room / 2}
                y={head * OVER}
                size={fits(who.id, head, 'side')}
                looks={looks}
                down={1.25}
                up={up}
              />
            </Animated.View>
            <Text
              numberOfLines={1}
              style={[
                styles.who,
                { fontSize: Math.min(biggest, fitLine(who.name, room, biggest)), maxWidth: room },
              ]}
            >
              {who.name}
            </Text>
            {word ? (
              // It can go a little further than the name does, on both sides alike.
              <View
                style={[
                  styles.wordRoom,
                  { transform: [{ translateX: looks === 'right' ? inward : -inward }] },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.word,
                    wide && styles.wordWide,
                    { color: HUE[side], fontSize: small },
                  ]}
                >
                  {word}
                </Text>
              </View>
            ) : null}
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

const SHADE = '0 1px 12px rgba(11,24,32,0.95)';
const styles = StyleSheet.create({
  // Somebody's light can go past the side of the screen, and the page does not get wider for it.
  scene: { paddingTop: 84, paddingBottom: 56, overflowX: 'clip' } as object,
  sceneWide: { paddingTop: 128, paddingBottom: 104 },
  /** It grows to hold whoever cannot come up out of it. */
  opens: {
    transitionProperty: 'top, height',
    transitionDuration: 420,
    transitionTimingFunction: SETTLE,
  } as object,
  /** Out of the top of the window is the only way out of it. */
  framed: { clipPath: `inset(-120px -${WIDER}px 0 -${WIDER}px round 24px)` } as object,
  window: {
    position: 'absolute',
    left: -WIDER,
    right: -WIDER,
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: INK,
  },
  grain: { opacity: 0.12, backgroundImage: GRAIN, mixBlendMode: 'overlay' } as object,
  at: { position: 'absolute' },
  beside: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  words: { width: '36%', gap: 22, zIndex: 30 },
  middle: { alignItems: 'center', marginTop: 28 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 46,
    lineHeight: 57,
    color: PAPER_TEXT.primary,
    textAlign: 'center',
  },
  titleWide: { textAlign: 'left' },
  line: {
    marginTop: 4,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: PAPER_TEXT.muted,
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
  lineWide: { fontSize: 18, lineHeight: 26, marginTop: 8, textAlign: 'left' },
  ask: { flexDirection: 'row', marginTop: 18, zIndex: 30 },
  /** As tall for something to say as for nothing, so that nothing moves when there is. */
  said: { justifyContent: 'center' },
  saidSmall: { minHeight: 63, marginTop: 6 },
  saidWide: { minHeight: 104, justifyContent: 'flex-start' },
  note: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: PAPER_TEXT.muted,
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
  noteWide: { textAlign: 'left', textWrap: 'pretty' } as object,
  go: { flexDirection: 'row', gap: 10 },
  goSmall: { justifyContent: 'center', marginTop: 12 },
  back: {
    width: 52,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(41,60,67,0.1)',
  },
  backOver: { backgroundColor: 'rgba(41,60,67,0.17)' },
  pressed: { transform: [{ scale: 0.97 }] },
  named: { alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: 'Flame-Regular', color: COLORS.beige, textShadow: SHADE } as object,
  under: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 18, color: INK_TEXT.muted },
  who: {
    height: 22,
    lineHeight: 22,
    fontFamily: 'Flame-Regular',
    textAlign: 'center',
    color: COLORS.beige,
    textShadow: SHADE,
  } as object,
  word: {
    height: 16,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
    textShadow: SHADE,
  } as object,
  wordRoom: { marginHorizontal: -12, alignItems: 'center' },
  wordWide: { height: 18, fontSize: 13, lineHeight: 18 },
});
