// The last scene is the visitor's own: a name, who is with it, and that is the start of a
// profile, in a frame like everybody else's. Both are kept on the device until they sign up.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../constants/colors';
import type { CoverStar } from '../../hooks/useCoverStar';
import { useKeptName } from '../../hooks/useKeptName';
import { fitLine } from '../../lib/game/fit';
import { FAMOUS_STARS, groundOf } from '../../lib/profile/star';
import { LineUp } from '../profile/cover/LineUp';
import { Text } from '../ui/Text';
import { CallButton } from './CallButton';
import { bloom, GRAIN, INK } from './light';
import { PillInput } from './PillInput';
import { YourCard } from './YourCard';

/** Storm, until they say otherwise. */
const FIRST = FAMOUS_STARS.find((s) => s.id === '638') ?? FAMOUS_STARS[0];
/** What everybody in a row comes to. */
const ROW = 712;
const LIT = {
  animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
  animationDuration: 700,
  animationTimingFunction: cubicBezier(0.16, 1, 0.3, 1),
  animationFillMode: 'backwards',
} as object;

export function LandingYou({
  width,
  edge,
  mine,
  onJoin,
}: {
  /** Of the column it is in, and from there to the edge of the screen. */
  width: number;
  edge: number;
  /** Whoever they have named, further up or here. */
  mine: CoverStar;
  onJoin: () => void;
}) {
  const still = useReducedMotion();
  const { name, setName } = useKeptName();
  const wide = width >= 860;
  const star = mine.star ?? FIRST;
  const cover = useMemo(() => ({ ...mine, star }), [mine, star]);
  const card = wide ? 330 : Math.min(236, width * 0.66);
  const room = wide ? Math.min(ROW, width - card - 96) : width;
  const ask = 'Who’s with you?';
  const size = Math.floor(fitLine(ask, room, wide ? 82 : 46));

  const join = () => {
    // Who they were looking at is who they get.
    if (!mine.star) mine.choose(star);
    onJoin();
  };

  const words = (
    <View>
      <Text
        role="heading"
        aria-level={2}
        style={[
          styles.title,
          wide && styles.start,
          { fontSize: size, lineHeight: Math.ceil(size * 1.22) },
        ]}
      >
        {ask}
      </Text>
      <Text style={[styles.line, wide && styles.lineWide]}>
        Pick a hero and make a profile. Every character you save, fight you settle and sticker you
        win stays with you. It’s free.
      </Text>
    </View>
  );
  const people = (
    // Past the words on both sides, so that it goes off the edge of the screen and not before.
    <View style={wide ? null : { marginHorizontal: -edge }}>
      <LineUp
        cover={cover}
        inset={wide ? 0 : edge}
        width={wide ? room : Math.min(width + edge * 2, ROW)}
        color={COLORS.beige}
      />
    </View>
  );
  const form = (
    <View style={[styles.form, wide && styles.formWide]}>
      <PillInput
        value={name}
        onChangeText={setName}
        onSubmitEditing={join}
        placeholder="Type your name"
        accessibilityLabel="Your name, for your profile"
        maxLength={24}
        style={styles.input}
      />
      <CallButton label="Make it mine" onPress={join} />
    </View>
  );
  const apps = (
    <Text style={[styles.apps, wide && styles.start]}>
      The iPhone and Android apps are on the way. Your profile will be in them.
    </Text>
  );
  const framed = <YourCard who={star} name={name.trim()} width={card} />;

  return (
    <View style={[styles.scene, { marginHorizontal: -edge, paddingHorizontal: edge }]}>
      <Animated.View
        key={star.id}
        pointerEvents="none"
        style={[
          styles.light,
          wide
            ? { left: 0, width: card * 2.4, top: 0, bottom: 0 }
            : { left: 0, right: 0, top: 100, height: card * 2.4 },
          { backgroundImage: bloom(groundOf(star.id)) } as object,
          still ? null : LIT,
        ]}
      />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.grain]} />
      {wide ? (
        <View style={styles.beside}>
          {framed}
          <View style={[styles.words, { width: room }]}>
            {words}
            {people}
            {form}
            {apps}
          </View>
        </View>
      ) : (
        <View style={styles.below}>
          {words}
          <View style={styles.middle}>{framed}</View>
          {people}
          {form}
          {apps}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { overflow: 'hidden', backgroundColor: INK, paddingTop: 64, paddingBottom: 48 },
  light: { position: 'absolute' },
  grain: { opacity: 0.12, backgroundImage: GRAIN, mixBlendMode: 'overlay' } as object,
  beside: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 96 },
  words: { gap: 26 },
  below: { gap: 24 },
  middle: { alignItems: 'center' },
  title: { fontFamily: 'Flame-Regular', color: COLORS.beige, textAlign: 'center' },
  start: { textAlign: 'left' },
  line: {
    marginTop: 8,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: INK_TEXT.muted,
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
  lineWide: { fontSize: 18, lineHeight: 27, textAlign: 'left', maxWidth: 600 },
  form: { gap: 10, width: '100%', maxWidth: 520, alignSelf: 'center' },
  formWide: { flexDirection: 'row', alignSelf: 'flex-start' },
  input: { flexGrow: 1 },
  apps: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13.5,
    lineHeight: 19,
    color: INK_TEXT.muted,
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
});
