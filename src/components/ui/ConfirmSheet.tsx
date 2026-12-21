// src/components/ui/ConfirmSheet.tsx — "are you sure?" for the web screens.
//
// React Native's `Alert.alert` is an empty function on web, so a confirmation
// built on it does nothing at all: no dialog, no error, and the action behind
// it never runs. Native screens keep the system alert; web screens hold a
// `ConfirmRequest | null` and render this.
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from './Text';
import { Sheet } from './Sheet';
import { COLORS, PAPER_TEXT } from '../../constants/colors';
import { RADIUS } from '../../design';

export interface ConfirmRequest {
  title: string;
  message: string;
  /** The verb on the button: "Delete", not "OK". */
  confirmLabel: string;
  onConfirm: () => void;
}

interface Props {
  request: ConfirmRequest | null;
  onClose: () => void;
}

export function ConfirmSheet({ request, onClose }: Props) {
  // Keep the last request during the close animation so the text doesn't blank.
  const [shown, setShown] = useState<ConfirmRequest | null>(request);
  if (request && request !== shown) setShown(request);
  const r = request ?? shown;

  const confirm = () => {
    // Only while open: a second click during the close must not run it twice.
    if (!request) return;
    onClose();
    request.onConfirm();
  };

  return (
    <Sheet visible={!!request} onClose={onClose} label={r?.title} style={styles.body}>
      <Text style={styles.title}>{r?.title}</Text>
      <Text style={styles.message}>{r?.message}</Text>
      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, styles.danger, pressed && styles.pressed]}
        onPress={confirm}
      >
        <Text style={styles.dangerText}>{r?.confirmLabel}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        onPress={onClose}
      >
        <Text style={styles.cancelText}>Cancel</Text>
      </Pressable>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24, alignItems: 'center' },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 24,
    color: COLORS.navy,
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 14,
    lineHeight: 21,
    color: PAPER_TEXT.muted,
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: RADIUS.md,
  },
  danger: { backgroundColor: COLORS.red },
  pressed: { opacity: 0.85 },
  dangerText: { fontFamily: 'Nunito_700Bold', fontSize: 16, color: 'white' },
  cancelText: { fontFamily: 'Nunito_700Bold', fontSize: 16, color: COLORS.navy },
});
