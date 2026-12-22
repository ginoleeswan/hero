// Your name, changed at the size it is read at.
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { COLORS, INK_TEXT } from '../../constants/colors';
import { FLAME_LINE, fitLine } from '../../lib/game/fit';
import { Sheet } from './Sheet';
import { SheetActions, SheetButton, SheetWords } from './SheetParts';
import { Text, TextInput } from './Text';

const MOST = 40;
/** How much is left is only worth saying when it is nearly gone. */
const NEARLY = 10;
const PAD = 24;
const LARGEST = 46;

interface Props {
  visible: boolean;
  currentName: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
}

export function EditDisplayNameModal({ visible, currentName, onClose, onSubmit }: Props) {
  const [value, setValue] = useState(currentName);
  const [saving, setSaving] = useState(false);
  const [room, setRoom] = useState(0);
  const field = useRef<TextInput>(null);
  // What it was, each time it opens, and ready to type in.
  useEffect(() => {
    if (!visible) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- paired with the focus below: once each time it opens, and not on every render
    setValue(currentName);
    const soon = setTimeout(() => field.current?.focus(), 100);
    return () => clearTimeout(soon);
  }, [visible, currentName]);

  const name = value.trim();
  const save = async () => {
    if (!name || saving) return;
    if (name !== currentName) {
      setSaving(true);
      await onSubmit(name);
      setSaving(false);
    }
    onClose();
  };
  // A browser on a phone zooms in on anything smaller than 16.
  const size = room
    ? Math.max(18, Math.floor(fitLine(value || 'Your name', room - 8, LARGEST)))
    : 0;
  const left = MOST - value.length;

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      tone="ink"
      avoidKeyboard
      closer
      label="Change your name"
      style={styles.body}
    >
      <SheetWords title="What’s your name?" />
      <View
        // The web sets every field at 16 or at the size of whatever it is in, whichever is more.
        style={[styles.line, Platform.OS === 'web' && ({ fontSize: size } as object)]}
        onLayout={(e) => setRoom(e.nativeEvent.layout.width)}
      >
        {size ? (
          <TextInput
            ref={field}
            style={[styles.input, { fontSize: size, lineHeight: Math.ceil(size * FLAME_LINE) }]}
            value={value}
            onChangeText={setValue}
            autoCapitalize="words"
            autoCorrect={false}
            maxLength={MOST}
            maxFontSizeMultiplier={1}
            returnKeyType="done"
            onSubmitEditing={() => void save()}
            placeholder="Your name"
            placeholderTextColor={INK_TEXT.placeholder}
            selectionColor={COLORS.orange}
            accessibilityLabel="Your name"
          />
        ) : null}
      </View>
      <Text style={styles.left}>{left <= NEARLY ? `${left} left` : ' '}</Text>
      <SheetActions>
        <SheetButton label="Save" onPress={() => void save()} busy={saving} disabled={!name} />
      </SheetActions>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: PAD },
  line: {
    height: 76,
    marginTop: 14,
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: COLORS.orange,
  },
  input: {
    height: 72,
    padding: 0,
    fontFamily: 'Flame-Regular',
    color: COLORS.beige,
    textAlign: 'center',
    ...(Platform.OS === 'web'
      ? ({ outlineStyle: 'none', caretColor: COLORS.orange } as object)
      : null),
  },
  left: {
    marginTop: 8,
    marginBottom: -12,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
});
