// Whoever you would name first, and everybody who matters to them. Tap one and it is their
// turn, with what the two of them are to each other: that is what the whole site is, in a
// scene, and it goes on for as long as you do. Lists and layout are in lib/landing.
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../constants/colors';
import type { Wander } from '../../hooks/useCircle';
import { circleLayout, OVER, type CircleLayout } from '../../lib/landing/circleLayout';
import {
  shortened,
  type Circle,
  type Group,
  type Person,
  type Side,
  type Tie,
} from '../../lib/landing/circles';
import { nameSize } from '../matchmaker/DeckTile';
import { Text } from '../ui/Text';
import { CallButton } from './CallButton';
import { INK, ink } from './light';
import { NameField } from './NameField';
import { Portrait } from './Portrait';
import { YourHero } from './YourHero';

const SETTLE = cubicBezier(0.16, 1, 0.3, 1);
const SPRING = cubicBezier(0.3, 1.5, 0.5, 1);
const DEALT = {
  from: { opacity: 0, transform: [{ translateY: 26 }, { scale: 0.9 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};
const RISE = {
  from: { opacity: 0, transform: [{ translateY: 14 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
};
const come = (animationName: object, after: number, ms = 460) =>
  ({
    animationName,
    animationDuration: ms,
    animationDelay: after,
    animationTimingFunction: SETTLE,
    animationFillMode: 'backwards',
  }) as object;

const LABEL: Record<Side, (name: string) => string> = {
  with: (name) => `With ${name}`,
  against: (name) => `Against ${name}`,
  like: (name) => `Like ${name}`,
};
/** A long name may use the space between two of them. */
const SPILL = 5;
/** As many as anybody has, for while it is being found out. */
const WAITING = [0, 1, 2, 3, 4, 5];

export function Favourite({
  width,
  height,
  around,
  chosen,
  onName,
  onMeet,
}: {
  width: number;
  /** The window's. */
  height: number;
  around: Wander;
  /** False until they have said who. */
  chosen: boolean;
  /** This is the one. */
  onName: (who: Person) => void;
  /** To their page. */
  onMeet: (who: Person) => void;
}) {
  const still = useReducedMotion();
  const { from, circle, note, failed, data } = around;
  // Once it is known who they are, there is more to say about them.
  const who = circle?.who ?? around.who;
  const title = chosen ? who.name : 'Who’s your favourite?';
  const at = useMemo(() => circleLayout({ width, height, title }), [width, height, title]);
  const { wide } = at;
  const roomy = wide && at.room >= 560;

  const words = !chosen
    ? 'Say a name, then tap anyone they know and keep going.'
    : note
      ? roomy
        ? note
        : shortened(note)
      : [who.real, who.world].filter(Boolean).join(' · ') || 'Tap anyone to keep going.';
  const heading = (
    <Animated.View key={title} style={still || !chosen ? null : come(RISE, 60)}>
      <Text
        role="heading"
        aria-level={2}
        numberOfLines={1}
        style={[
          styles.title,
          wide && styles.start,
          { fontSize: at.title.size, lineHeight: at.title.leading },
        ]}
      >
        {title}
      </Text>
    </Animated.View>
  );
  const line = (
    <Animated.View
      key={`${who.id} ${words.length}`}
      style={still || !chosen ? null : come(RISE, 160)}
    >
      <Text
        aria-live="polite"
        style={[styles.line, roomy && styles.lineWide, wide ? styles.start : styles.over]}
      >
        {words}
      </Text>
    </Animated.View>
  );
  const field = <NameField data={data} onPick={onName} />;
  const go = (
    <View style={styles.go}>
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
    </View>
  );

  const people = failed ? (
    <View style={[styles.none, { height: OVER + at.tile }]}>
      <Text style={styles.line}>That did not load.</Text>
      <CallButton label="Try again" role="button" quiet onPress={around.retry} />
    </View>
  ) : circle && circle.groups.length === 0 ? (
    <View style={[styles.none, { height: OVER + at.tile }]}>
      <Text style={styles.line}>Nobody has said who {who.name} knows yet.</Text>
    </View>
  ) : (
    <People
      key={circle ? who.id : 'waiting'}
      at={at}
      circle={circle}
      still={still}
      onStep={around.step}
    />
  );
  const rail =
    at.row && !wide ? (
      // Off both edges of the screen, and lined up with the rest of the page to start with.
      <ScrollView
        key={who.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: at.left,
          flexGrow: 1,
          justifyContent: 'center',
        }}
      >
        {people}
      </ScrollView>
    ) : (
      people
    );

  return (
    <View>
      <View style={[styles.stage, { height: at.stage }]}>
        <YourHero
          who={who}
          side="right"
          width={width}
          head={at.head}
          eyes={at.eyes}
          reach={wide ? [3.7, 1.88] : [2.9, 2.1]}
        />
        {wide ? (
          <View style={[styles.beside, { left: at.left, width: at.room, bottom: at.foot }]}>
            <View>
              {heading}
              {line}
            </View>
            <View style={styles.ask}>
              {field}
              {go}
            </View>
            {rail}
          </View>
        ) : (
          <>
            {/* Tall hats go up behind the field, and into the dark. */}
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundImage: `linear-gradient(to bottom, ${INK} ${at.title.step + 48}px, ${ink(0)} ${at.title.step + 124}px)`,
                } as object,
              ]}
            />
            <View style={[styles.above, { left: at.left, width: at.room }]}>
              <View style={[styles.heading, { height: at.title.step }]}>{heading}</View>
              {field}
            </View>
            <View style={[styles.caption, { left: at.left, width: at.room }]}>{line}</View>
          </>
        )}
      </View>
      {wide ? null : (
        <View style={styles.below}>
          {rail}
          {go}
        </View>
      )}
    </View>
  );
}

function People({
  at,
  circle,
  still,
  onStep,
}: {
  at: CircleLayout;
  circle: Circle | null;
  still: boolean;
  onStep: (who: Person) => void;
}) {
  if (!circle) {
    const n = at.row ? WAITING.length : 3;
    return (
      <View style={[styles.side, { paddingTop: OVER, gap: at.gap }]} aria-busy>
        {WAITING.slice(0, n).map((i) => (
          <View key={i} style={[styles.blank, { width: at.tile, height: at.tile }]} />
        ))}
      </View>
    );
  }
  let n = 0;
  const side = ({ side, ties }: Group) => (
    <View key={side}>
      <Text role="heading" aria-level={3} style={styles.label}>
        {LABEL[side](circle.who.name)}
      </Text>
      <View style={[styles.side, { gap: at.gap }]}>
        {ties.map((tie) => (
          <Around
            key={tie.who.id}
            tie={tie}
            size={at.tile}
            place={n++}
            still={still}
            onStep={onStep}
          />
        ))}
      </View>
    </View>
  );
  return (
    <View style={at.row ? [styles.row, { gap: at.apart }] : styles.rows}>
      {circle.groups.map(side)}
    </View>
  );
}

function Around({
  tie: { who, word },
  size,
  place,
  still,
  onStep,
}: {
  tie: Tie;
  size: number;
  place: number;
  still: boolean;
  onStep: (who: Person) => void;
}) {
  return (
    <Animated.View style={[{ width: size }, still ? null : come(DEALT, 120 + place * 45)]}>
      <Pressable
        role="button"
        accessibilityLabel={word ? `${who.name}, ${word}` : who.name}
        onPress={() => onStep(who)}
      >
        {({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) => (
          <>
            <Animated.View
              style={[
                styles.tile,
                hovered && styles.lifted,
                {
                  transform: [
                    { translateY: hovered && !still ? -5 : 0 },
                    { scale: pressed ? 0.95 : hovered && !still ? 1.04 : 1 },
                  ],
                  transitionProperty: 'transform',
                  transitionDuration: still ? 0 : pressed ? 90 : 280,
                  transitionTimingFunction: pressed ? 'ease-out' : SPRING,
                } as object,
              ]}
            >
              <Portrait who={who} w={size} h={size} round={20} />
            </Animated.View>
            <Text
              numberOfLines={1}
              style={[
                styles.name,
                {
                  fontSize: nameSize(who.name, size + 6),
                  marginHorizontal: -SPILL,
                  maxWidth: size + SPILL * 2,
                },
              ]}
            >
              {who.name}
            </Text>
            {word ? (
              <Text numberOfLines={1} style={styles.word}>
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
  stage: { width: '100%', overflow: 'hidden', backgroundColor: INK },
  beside: { position: 'absolute', gap: 24 },
  above: { position: 'absolute', top: 24, gap: 12, zIndex: 30 },
  heading: { justifyContent: 'center' },
  /** On the dark they fade into, like a line in a film. */
  caption: { position: 'absolute', bottom: 0, minHeight: 21, justifyContent: 'flex-end' },
  below: { gap: 20, paddingTop: 16, paddingBottom: 28 },
  title: { fontFamily: 'Flame-Regular', color: COLORS.beige, textAlign: 'center' },
  start: { textAlign: 'left', alignSelf: 'flex-start' },
  over: { alignSelf: 'center' },
  line: {
    maxWidth: 360,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: INK_TEXT.muted,
    textAlign: 'center',
    textWrap: 'pretty',
  } as object,
  lineWide: { fontSize: 18, lineHeight: 26, maxWidth: 720 },
  ask: { flexDirection: 'row', gap: 10, maxWidth: 640, zIndex: 30 },
  go: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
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
  row: { flexDirection: 'row' },
  rows: { gap: 18 },
  side: { flexDirection: 'row' },
  label: {
    height: OVER,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 20,
    color: INK_TEXT.muted,
  },
  tile: { borderRadius: 20 },
  lifted: { boxShadow: '0 14px 26px -8px rgba(0,0,0,0.6)' } as object,
  blank: { borderRadius: 20, backgroundColor: 'rgba(245,235,220,0.08)' },
  name: {
    marginTop: 7,
    height: 18,
    lineHeight: 18,
    fontFamily: 'Flame-Regular',
    textAlign: 'center',
    color: COLORS.beige,
  },
  word: {
    height: 17,
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'center',
    color: INK_TEXT.muted,
  },
  none: { alignItems: 'flex-start', justifyContent: 'center', gap: 12 },
});
