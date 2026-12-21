// Where the hero gets named: one field, with the people it could be above it.
// Names a wrong guess has ruled out are still listed, last and marked, so a
// player never wonders whether the game knows someone.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import type {
  NativeSyntheticEvent,
  TextInput as RNTextInput,
  TextInputKeyPressEventData,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { COLORS } from '../../../constants/colors';
import { RADIUS } from '../../../constants/tokens';
import { suggest, type Facts } from '../../../lib/game/packetRules';
import type { Box } from '../../../lib/game/packetLayout';
import type { CastMember } from '../../../lib/game/packets';
import { Text, TextInput } from '../../ui/Text';

const INK = '#10242d';
const ROW = 50;
const AT_A_DESK =
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(hover: hover) and (pointer: fine)').matches;

export function GuessField({
  box,
  cast,
  facts,
  tried,
  placeholder,
  disabled,
  misses,
  onGuess,
  onList,
}: {
  box: Box;
  cast: CastMember[];
  facts: Facts;
  tried: string[];
  placeholder: string;
  disabled: boolean;
  /** Counts wrong guesses: the field shakes when it goes up. */
  misses: number;
  onGuess: (who: CastMember) => void;
  /** The names have opened over what is above the field, or closed again. */
  onList: (open: boolean) => void;
}) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<RNTextInput>(null);
  const reduced = useReducedMotion();
  const shake = useSharedValue(0);
  const found = useMemo(() => suggest(query, cast, facts, tried), [query, cast, facts, tried]);
  const empty = query.trim().length > 0 && found.length === 0;

  const listed = found.length > 0 || empty;
  useEffect(() => onList(listed), [listed, onList]);

  useEffect(() => {
    if (misses === 0 || reduced) return;
    const step = (to: number) => withTiming(to, { duration: 70 });
    shake.value = withSequence(step(-9), step(9), step(-7), step(5), step(0));
  }, [misses, reduced, shake]);
  const shaken = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const choose = (index: number) => {
    const pick = found[index];
    if (!pick || disabled || tried.includes(pick.who.name)) return;
    setQuery('');
    setActive(0);
    // On a phone, put the keyboard away so the packet can be seen. At a desk the
    // next name can be typed straight off.
    if (!AT_A_DESK) input.current?.blur();
    onGuess(pick.who);
  };
  const onKey = (e: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
    const { key } = e.nativeEvent;
    const step = key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0;
    if (key === 'Escape') setQuery('');
    if (!step || found.length === 0) return;
    e.preventDefault();
    setActive((i) => (i + step + found.length) % found.length);
  };

  return (
    <Animated.View style={[styles.wrap, boxStyle(box), shaken]}>
      {listed ? (
        <View style={[styles.list, { bottom: box.h + 10 }]} role="list" aria-label="Matching names">
          {found.map(({ who, possible }, i) => (
            <Pressable
              key={who.name}
              onPress={() => choose(i)}
              onHoverIn={() => setActive(i)}
              role="button"
              accessibilityLabel={`${who.name}, ${possible ? who.world : 'ruled out'}`}
              style={[styles.row, i === active && styles.rowOn, !possible && styles.rowOut]}
            >
              <Text style={styles.name} numberOfLines={1}>
                {who.name}
              </Text>
              <Text style={styles.world}>{possible ? who.world : 'ruled out'}</Text>
            </Pressable>
          ))}
          {empty ? (
            <View style={styles.row}>
              <Text style={styles.world}>No one by that name</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      <TextInput
        ref={input}
        value={query}
        onChangeText={(text) => {
          setQuery(text);
          setActive(0);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyPress={onKey}
        onSubmitEditing={() => choose(active)}
        submitBehavior="submit"
        // react-native-web only knows the older name, and blurs without it.
        blurOnSubmit={false}
        editable={!disabled}
        placeholder={placeholder}
        placeholderTextColor="rgba(16,36,45,0.7)"
        accessibilityLabel="Name the hero"
        autoCorrect={false}
        autoCapitalize="words"
        autoComplete="off"
        spellCheck={false}
        returnKeyType="go"
        style={[
          styles.input,
          { height: box.h, fontSize: box.h > 60 ? 21 : 18 },
          focused && styles.inputOn,
        ]}
      />
    </Animated.View>
  );
}

export const boxStyle = (b: Box) => ({ left: b.x, top: b.y, width: b.w, height: b.h });

const styles = StyleSheet.create({
  wrap: { position: 'absolute', zIndex: 20 },
  input: {
    width: '100%',
    borderRadius: 999,
    borderWidth: 3,
    borderColor: COLORS.beige,
    paddingHorizontal: 22,
    backgroundColor: COLORS.beige,
    color: INK,
    fontFamily: 'Nunito_700Bold',
    textAlign: 'center',
    ...Platform.select({
      web: { outlineStyle: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.4)' } as object,
      default: {},
    }),
  },
  inputOn: { borderColor: COLORS.orange },
  list: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderRadius: RADIUS.xxl,
    backgroundColor: COLORS.beige,
    overflow: 'hidden',
    ...Platform.select({
      web: { boxShadow: '0 18px 50px rgba(0,0,0,0.55)' } as object,
      default: {},
    }),
  },
  row: {
    minHeight: ROW,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 24,
  },
  rowOn: { backgroundColor: 'rgba(231,115,51,0.22)' },
  rowOut: { opacity: 0.66 },
  name: {
    flexShrink: 1,
    fontFamily: 'Flame-Regular',
    fontSize: 20,
    lineHeight: 26,
    color: INK,
  },
  world: { fontFamily: 'Nunito_700Bold', fontSize: 14, lineHeight: 20, color: INK, opacity: 0.74 },
});
