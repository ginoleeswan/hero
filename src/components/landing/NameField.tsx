// "Who's your favourite?" The people most would say are already here and come up as fast as
// they can be typed. Anybody else is looked for while they wait.
import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type {
  NativeSyntheticEvent,
  TextInput as Field,
  TextInputKeyPressEventData,
} from 'react-native';
import { COLORS } from '../../constants/colors';
import { useHeroPickerSearch } from '../../hooks/useHeroPickerSearch';
import { findPeople, type CircleData, type Person } from '../../lib/landing/circles';
import { Text } from '../ui/Text';
import { PillInput } from './PillInput';
import { Framed } from './Framed';

const MOST = 5;
const FACE = 40;

export function NameField({
  data,
  onPick,
}: {
  data: CircleData | null;
  onPick: (who: Person) => void;
}) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<Field>(null);
  const here = useMemo(() => (data ? findPeople(data, text, MOST) : []), [data, text]);
  const wanted = open && here.length < MOST ? text : '';
  const more = useHeroPickerSearch(wanted, MOST);
  const found = useMemo(() => {
    const seen = new Set(here.map((p) => p.id));
    const rest = more.results
      .filter((h) => !seen.has(h.id))
      .map((h): Person => ({
        id: h.id,
        name: h.name,
        world: h.publisher ?? '',
        art: h.portrait_url ?? h.image_md_url ?? h.image_url ?? null,
      }));
    return [...here, ...rest].slice(0, MOST);
  }, [here, more.results]);
  const typed = text.trim().length > 0;
  const nobody = typed && !found.length && data && !more.searching;

  const choose = (i: number) => {
    const who = found[i];
    if (!who) return;
    setText('');
    setActive(0);
    setOpen(false);
    input.current?.blur();
    onPick(who);
  };
  const onKey = (e: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
    const { key } = e.nativeEvent;
    if (key === 'Escape') setText('');
    const by = key === 'ArrowDown' ? 1 : key === 'ArrowUp' ? -1 : 0;
    if (!by || !found.length) return;
    e.preventDefault();
    setActive((i) => (i + by + found.length) % found.length);
  };

  return (
    <View style={styles.wrap}>
      <PillInput
        ref={input}
        value={text}
        onChangeText={(next) => {
          setText(next);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        // A tap on one of the names takes the field's focus before it lands.
        onBlur={() => setTimeout(() => setOpen(false), 160)}
        onKeyPress={onKey}
        onSubmitEditing={() => choose(active)}
        placeholder="Type any name"
        accessibilityLabel="Your favourite character’s name"
        autoCapitalize="words"
        spellCheck={false}
        returnKeyType="go"
        style={styles.field}
      />
      {open && typed && (found.length > 0 || nobody || more.searching) ? (
        <View style={styles.list} role="list" aria-label="Matching names">
          {found.map((who, i) => (
            <Pressable
              key={who.id}
              role="button"
              accessibilityLabel={who.world ? `${who.name}, ${who.world}` : who.name}
              onPress={() => choose(i)}
              onHoverIn={() => setActive(i)}
              style={[styles.option, i === active && styles.on]}
            >
              <Framed who={who} w={FACE} h={FACE} round={12} close />
              <Text style={styles.name} numberOfLines={1}>
                {who.name}
              </Text>
              <Text style={styles.world} numberOfLines={1}>
                {who.world}
              </Text>
            </Pressable>
          ))}
          {found.length ? null : (
            <View style={styles.option}>
              <Text style={styles.world}>
                {more.searching
                  ? 'Looking for them…'
                  : more.failed
                    ? 'That did not load. Try again.'
                    : 'No one by that name'}
              </Text>
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, flexShrink: 1, minWidth: 0, zIndex: 30 },
  /** White, or it would not be there: it is on the beige. */
  field: { backgroundColor: '#fff' },
  list: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    minWidth: 280,
    borderRadius: 24,
    paddingVertical: 6,
    overflow: 'hidden',
    backgroundColor: '#fff',
    boxShadow: '0 18px 44px rgba(11,24,32,0.3)',
  } as object,
  option: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
  },
  on: { backgroundColor: 'rgba(231,115,51,0.22)' },
  name: {
    flexGrow: 1,
    flexShrink: 1,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 24,
    color: COLORS.deepNavy,
  },
  world: {
    flexShrink: 0,
    maxWidth: 130,
    paddingRight: 6,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(41,60,67,0.74)',
  },
});
