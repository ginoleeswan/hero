// src/components/ui/ConfirmSheet.tsx — "are you sure?" for the web screens.
//
// React Native's `Alert.alert` is an empty function on web, so a confirmation
// built on it does nothing at all: no dialog, no error, and the action behind
// it never runs. Native screens keep the system alert; web screens hold a
// `ConfirmRequest | null` and render this.
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Sheet } from './Sheet';
import { SheetActions, SheetButton, SheetWords } from './SheetParts';

export interface ConfirmRequest {
  /** The question itself: "Remove Storm?" */
  title: string;
  /** What happens then. */
  message: string;
  /** The verb on the button: "Delete", not "OK". */
  confirmLabel: string;
  /** The other one. Says what stays: "Keep her", if there is something to keep. */
  cancelLabel?: string;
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
    <Sheet visible={!!request} onClose={onClose} tone="ink" label={r?.title} style={styles.body}>
      <SheetWords title={r?.title} line={r?.message} />
      <SheetActions>
        <SheetButton kind="quiet" label={r?.cancelLabel ?? 'Cancel'} onPress={onClose} />
        <SheetButton kind="danger" label={r?.confirmLabel} onPress={confirm} />
      </SheetActions>
    </Sheet>
  );
}

const styles = StyleSheet.create({ body: { paddingHorizontal: 24 } });
