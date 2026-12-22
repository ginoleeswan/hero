// "See how everyone's connected": somebody's painting, whoever is with them down one side and
// against them down the other, and a line to each. Tap any of them and it is their turn, with
// what was written about the two of them, and it goes on for as long as you do. Or name anybody
// at all. Who goes where is in lib/landing/web.
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../constants/colors';
import type { Wander } from '../../hooks/useCircle';
import { fitLine } from '../../lib/game/fit';
import { shortened, type Person, type Side } from '../../lib/landing/circles';
import { NAMED, webLayout, type Seat, type WebLayout } from '../../lib/landing/web';
import { groundOf } from '../../lib/profile/star';
import { boxStyle } from '../game/packet/GuessField';
import { nameSize } from '../matchmaker/DeckTile';
import { Text } from '../ui/Text';
import { CallButton } from './CallButton';
import { Framed } from './Framed';
import { bloom, GRAIN } from './light';
import { NameField } from './NameField';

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
const HUNG = {
  from: { opacity: 0, transform: [{ scale: 0.9 }, { rotate: '-2.5deg' }] },
  to: { opacity: 1, transform: [{ scale: 1 }, { rotate: '0deg' }] },
};
const DEALT = {
  from: { opacity: 0, transform: [{ scale: 0.6 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};
const DRAWN = { from: { transform: [{ scaleX: 0 }] }, to: { transform: [{ scaleX: 1 }] } };
const SEEN = { from: { opacity: 0 }, to: { opacity: 1 } };

/** Said of somebody when nobody has said anything better. */
const WORD: Record<Side, string | null> = { with: 'Ally', against: 'Enemy', like: null };
/** On ink, for the words and the line that goes to them. */
const HUE: Record<Side, string> = { with: '#5CCBD2', against: '#FF9A62', like: '#D9CBB6' };
/** As many as anybody has, for while it is being found out. */
const NOBODY = { id: '', name: '', world: '', art: null };
const WAITING = (['with', 'against'] as const).map((side) => ({
  side,
  ties: [0, 1, 2].map(() => ({ who: NOBODY, word: null })),
}));

export function Connections({
  width,
  around,
  chosen,
  onName,
  onMeet,
}: {
  /** The panel's. */
  width: number;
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
  const pad = wide ? 44 : 20;
  const stage = wide ? Math.round(width * 0.58) : width - (width < 520 ? 16 : pad * 2);
  const at = useMemo(() => webLayout(stage, circle?.groups ?? WAITING), [stage, circle?.groups]);
  const alone = circle !== null && circle.groups.length === 0;

  const words = failed
    ? 'That did not load.'
    : alone
      ? `Nobody has said who ${who.name} knows yet.`
      : note
        ? wide
          ? note
          : shortened(note)
        : null;
  const title = (
    <View>
      <Text role="heading" aria-level={3} style={[styles.title, wide && styles.titleWide]}>
        See how everyone’s connected
      </Text>
      <Text style={[styles.line, wide && styles.lineWide]}>
        Friends, family and enemies. Tap anyone and keep going.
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
        <CallButton label="Try again" role="button" quiet onPress={around.retry} />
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
              <Ionicons name="arrow-back" size={22} color={COLORS.beige} />
            </Pressable>
          ) : null}
          <CallButton label={`Meet ${who.name}`} quiet={!chosen} onPress={() => onMeet(who)} />
        </>
      )}
    </View>
  );
  const web =
    <Web at={at} width={stage} who={who} waiting={!circle} wide={stage >= 520} still={still} onStep={around.step} />; // prettier-ignore
  // A light with nothing of it left by the edges of the panel.
  const lit = wide
    ? { left: width - stage - pad / 2, top: 0, width: stage + pad / 2, bottom: 0 }
    : StyleSheet.absoluteFill;

  return (
    <View style={[styles.panel, { padding: pad, paddingBottom: wide ? pad : 24 }]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.back0]}>
        <Animated.View
          key={who.id}
          style={[
            styles.at,
            lit,
            { backgroundImage: bloom(groundOf(who.id), wide ? '50% 46%' : '50% 54%') } as object,
            still ? null : come(SEEN, 0, 700),
          ]}
        />
        <View style={[StyleSheet.absoluteFill, styles.grain]} />
      </View>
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
  width,
  who,
  waiting,
  wide,
  still,
  onStep,
}: {
  at: WebLayout;
  width: number;
  who: Person;
  waiting: boolean;
  wide: boolean;
  still: boolean;
  onStep: (who: Person) => void;
}) {
  const { frame, tile } = at;
  const middle = { x: frame.x + frame.w / 2, y: frame.y + frame.h / 2 };
  const size = Math.floor(fitLine(who.name, wide ? frame.w + 60 : frame.w + 24, wide ? 38 : 23));
  const under = [who.real, who.world].filter((w) => w && w !== who.name);
  return (
    <View style={{ width, height: at.height }}>
      {waiting
        ? null
        : at.seats.map(
            (seat, i) =>
            <Line key={`${who.id} ${seat.tie.who.id}`} seat={seat} from={middle} still={still} after={260 + i * 45} />, // prettier-ignore
          )}
      <Animated.View
        key={who.id}
        style={[styles.at, boxStyle(frame), still ? null : come(HUNG, 0, 620)]}
      >
        <View style={[styles.mat, { borderRadius: wide ? 24 : 20 }]}>
          <Framed who={who} w={frame.w - 8} h={frame.h - 8} round={wide ? 20 : 16} eager />
        </View>
      </Animated.View>
      <View
        style={[
          styles.at,
          styles.named,
          { left: 0, right: 0, top: frame.y + frame.h, height: NAMED[wide ? 'wide' : 'small'] },
        ]}
      >
        <Text
          numberOfLines={1}
          style={[styles.name, { fontSize: size, lineHeight: Math.ceil(size * 1.24) }]}
        >
          {who.name}
        </Text>
        <Text numberOfLines={1} style={[styles.under, { maxWidth: frame.w + (wide ? 80 : 20) }]}>
          {under[0] ?? ''}
        </Text>
      </View>
      {at.seats.map((seat, i) =>
        waiting ? (
          <View
            key={i}
            style={[
              styles.at,
              styles.blank,
              { left: seat.x - tile / 2, top: seat.y - tile / 2, width: tile, height: tile },
            ]}
          />
        ) : (
          <Around
            key={`${who.id} ${seat.tie.who.id}`}
            seat={seat}
            tile={tile}
            after={180 + i * 45}
            still={still}
            onStep={onStep}
          />
        ),
      )}
    </View>
  );
}

/** From the middle of one to the middle of the other, behind them both. */
function Line({
  seat,
  from,
  still,
  after,
}: {
  seat: Seat;
  from: { x: number; y: number };
  still: boolean;
  after: number;
}) {
  const [dx, dy] = [seat.x - from.x, seat.y - from.y];
  const long = Math.hypot(dx, dy);
  return (
    <View
      pointerEvents="none"
      style={[
        styles.at,
        styles.line0,
        {
          left: from.x,
          top: from.y - 1,
          width: long,
          transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
        },
      ]}
    >
      <Animated.View
        style={[
          styles.drawn,
          { backgroundColor: HUE[seat.side] },
          still ? null : come(DRAWN, after, 420),
        ]}
      />
    </View>
  );
}

/** How far a name can go past the picture over it. Further on the smallest of phones. */
const spill = (tile: number) => (tile < 60 ? 19 : 12);

function Around({
  seat: { tie, side, x, y },
  tile,
  after,
  still,
  onStep,
}: {
  seat: Seat;
  tile: number;
  after: number;
  still: boolean;
  onStep: (who: Person) => void;
}) {
  const { who } = tie;
  const word = tie.word ?? WORD[side];
  const [over, setOver] = useState(false);
  const room = tile + spill(tile) * 2;
  return (
    <Animated.View
      style={[
        styles.at,
        { left: x - room / 2, top: y - tile / 2, width: room },
        still ? null : come(DEALT, after, 460, SPRING),
      ]}
    >
      <Pressable
        role="button"
        accessibilityLabel={word ? `${who.name}, ${word}` : who.name}
        onPress={() => onStep(who)}
        onHoverIn={() => setOver(true)}
        onHoverOut={() => setOver(false)}
        style={styles.seat}
      >
        {({ pressed }) => (
          <>
            <Animated.View
              style={
                {
                  borderRadius: 999,
                  padding: 3,
                  backgroundColor: HUE[side],
                  transform: [{ scale: pressed ? 0.94 : over && !still ? 1.07 : 1 }],
                  transitionProperty: 'transform',
                  transitionDuration: still ? 0 : pressed ? 90 : 280,
                  transitionTimingFunction: pressed ? 'ease-out' : SPRING,
                } as object
              }
            >
              <Framed who={who} w={tile - 6} h={tile - 6} round={999} close />
            </Animated.View>
            <Text
              numberOfLines={1}
              style={[styles.who, { fontSize: nameSize(who.name, room), maxWidth: room }]}
            >
              {who.name}
            </Text>
            {word ? (
              <Text numberOfLines={1} style={[styles.word, { color: HUE[side], maxWidth: room }]}>
                {word}
              </Text>
            ) : null}
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: 24, borderCurve: 'continuous', backgroundColor: COLORS.deepNavy },
  /** The light stays in the panel. The names that match do not have to. */
  back0: { overflow: 'hidden', borderRadius: 24, borderCurve: 'continuous' },
  grain: { opacity: 0.12, backgroundImage: GRAIN, mixBlendMode: 'overlay' } as object,
  at: { position: 'absolute' },
  beside: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  words: { width: '36%', gap: 22, zIndex: 30 },
  middle: { alignItems: 'center', marginTop: 20 },
  title: { fontFamily: 'Flame-Regular', fontSize: 30, lineHeight: 36, color: COLORS.beige },
  titleWide: { fontSize: 46, lineHeight: 52 },
  line: {
    marginTop: 8,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: INK_TEXT.muted,
  },
  lineWide: { fontSize: 18, lineHeight: 26, marginTop: 12 },
  ask: { flexDirection: 'row', marginTop: 14, zIndex: 30 },
  /** As tall for something to say as for nothing, so that nothing moves when there is. */
  said: { justifyContent: 'center' },
  saidSmall: { minHeight: 63, marginTop: 6 },
  saidWide: { minHeight: 104, justifyContent: 'flex-start' },
  note: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: INK_TEXT.muted,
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
    backgroundColor: 'rgba(245,235,220,0.16)',
  },
  backOver: { backgroundColor: 'rgba(245,235,220,0.26)' },
  pressed: { transform: [{ scale: 0.97 }] },
  mat: {
    flex: 1,
    padding: 4,
    backgroundColor: COLORS.beige,
    boxShadow: '0 22px 44px -14px rgba(0,0,0,0.7)',
  } as object,
  named: { alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: 'Flame-Regular', color: COLORS.beige },
  under: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 18, color: INK_TEXT.muted },
  blank: { borderRadius: 999, backgroundColor: 'rgba(245,235,220,0.08)' },
  line0: { height: 2, transformOrigin: '0% 50%' } as object,
  drawn: { flex: 1, opacity: 0.7, transformOrigin: '0% 50%' } as object,
  seat: { alignItems: 'center' },
  who: {
    marginTop: 6,
    height: 18,
    lineHeight: 18,
    fontFamily: 'Flame-Regular',
    textAlign: 'center',
    color: COLORS.beige,
  },
  word: { height: 16, fontFamily: 'Nunito_800ExtraBold', fontSize: 12, lineHeight: 16 },
});
