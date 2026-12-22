// The last scene is the visitor's own. Everybody, then two of them, then one in disguise,
// and then you: type a name, choose who is with it, and that is the start of a profile.
// Both are kept on the device until they sign up.
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS, INK_TEXT } from '../../constants/colors';
import { useCoverStar } from '../../hooks/useCoverStar';
import { useKeptName } from '../../hooks/useKeptName';
import { FLAME_LINE, fitLine } from '../../lib/game/fit';
import { LineUp } from '../profile/cover/ProfileCover';
import { Text, TextInput } from '../ui/Text';
import { CallButton } from './CallButton';
import { INK } from './light';
import { CHEST, FIRST, YourHero } from './YourHero';

const NOBODY: never[] = [];
const ASK = 'Who are you?';
/** From the words to the edge of the screen, and what everybody in a row comes to. */
const EDGE = 64;
const ROW = 712;

export function LandingYou({
  width,
  height: tall,
  onJoin,
}: {
  width: number;
  /** The window's. */
  height: number;
  onJoin: () => void;
}) {
  const mine = useCoverStar(null, NOBODY, false);
  const { name, setName } = useKeptName();
  const [typing, setTyping] = useState(false);
  const wide = width >= 900;
  const roomy = width >= 600;
  const star = mine.star ?? FIRST;
  const cover = useMemo(() => ({ ...mine, star }), [mine, star]);

  const head = wide
    ? Math.max(130, Math.min(tall * 0.24, width * 0.142))
    : Math.min(tall * 0.2, width * 0.33);
  // Far enough down for all of the light to be on the stage, and the words above it on a phone.
  const eyes = wide ? head * 2 + 8 : head * 2 + 122;
  // Their nose, and then as much again to look into: it is all measured in heads, so that it
  // holds together on any screen.
  const left = wide ? head * 3.25 : 20;
  const room = width - left - (wide ? EDGE : 20);
  const title = name.trim() || ASK;
  const size = Math.floor(fitLine(title, room, head * (wide ? 0.64 : 0.45)));

  const join = () => {
    // Who they were looking at is who they get.
    if (!mine.star) mine.choose(star);
    onJoin();
  };

  const words = (
    <Text
      role="heading"
      aria-level={2}
      numberOfLines={1}
      style={[
        styles.title,
        wide && styles.start,
        { fontSize: size, lineHeight: Math.ceil(size * FLAME_LINE) },
      ]}
    >
      {title}
    </Text>
  );
  const line = (
    <Text style={[styles.line, roomy && styles.lineWide, wide && styles.start]}>
      A name, a hero, and every fight you settle from now on, all in one place.
    </Text>
  );
  const form = (
    <View style={[styles.form, wide && styles.formWide]}>
      <TextInput
        value={name}
        onChangeText={setName}
        onFocus={() => setTyping(true)}
        onBlur={() => setTyping(false)}
        onSubmitEditing={join}
        placeholder="Type your name"
        placeholderTextColor="rgba(41,60,67,0.66)"
        accessibilityLabel="Your name, for your profile"
        maxLength={24}
        autoCorrect={false}
        autoComplete="off"
        style={[styles.input, typing && styles.inputOn]}
      />
      <CallButton label="Make it mine" onPress={join} />
    </View>
  );
  const people = (
    // Past the words on both sides, so that it goes off the edge of the screen and not before.
    <View style={wide ? styles.past : styles.row}>
      <LineUp
        cover={cover}
        inset={wide ? EDGE : 20}
        width={wide ? room + EDGE * 2 : Math.min(width, ROW)}
        color={COLORS.beige}
      />
    </View>
  );

  return (
    <View>
      <View style={[styles.stage, { height: eyes + head * (CHEST + 0.04) }]}>
        <YourHero id={star.id} head={head} eyes={eyes} reach={wide ? [3.7, 1.88] : [2.9, 2.35]} />
        {wide ? (
          <View style={[styles.beside, { left, width: room }]}>
            <View>
              {words}
              {line}
            </View>
            {form}
            {people}
          </View>
        ) : (
          <View style={styles.above}>
            {words}
            {line}
          </View>
        )}
      </View>
      {wide ? null : (
        <View style={styles.below}>
          <View style={styles.pad}>{form}</View>
          {people}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { width: '100%', overflow: 'hidden', backgroundColor: INK },
  beside: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center', gap: 22 },
  above: { position: 'absolute', top: 20, left: 20, right: 20, alignItems: 'center' },
  below: { gap: 20, paddingBottom: 12, marginTop: -8 },
  pad: { paddingHorizontal: 20 },
  title: { fontFamily: 'Flame-Regular', color: COLORS.beige, textAlign: 'center' },
  start: { textAlign: 'left' },
  line: {
    maxWidth: 300,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: INK_TEXT.muted,
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
  lineWide: { fontSize: 18, lineHeight: 26, maxWidth: 640 },
  past: { marginHorizontal: -EDGE },
  row: { width: '100%', maxWidth: ROW, alignSelf: 'center' },
  form: { gap: 10, width: '100%', maxWidth: 480, alignSelf: 'center' },
  formWide: { flexDirection: 'row', alignSelf: 'flex-start', marginBottom: 8 },
  input: {
    flexGrow: 1,
    height: 52,
    minWidth: 0,
    paddingHorizontal: 22,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
    fontFamily: 'Nunito_700Bold',
    fontSize: 18,
    color: COLORS.deepNavy,
    backgroundColor: COLORS.beige,
    outlineStyle: 'none',
  } as object,
  inputOn: { borderColor: COLORS.orange },
});
