// Your photo, and what can be done about it.
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { COLORS } from '../../constants/colors';
import type { Light } from '../../lib/debate/light';
import { Sheet } from './Sheet';
import { SheetActions, SheetButton, SheetLight, SheetWords } from './SheetParts';

const SIZE = 168;
/** An iPhone will not open its photos over a sheet that is still on its way out. A browser
 *  is the other way about: it only opens them during the tap itself. */
const AFTER = Platform.OS === 'web' ? 0 : 450;

export function PhotoSheet({
  visible,
  photo,
  light,
  onClose,
  onPick,
  onRemove,
}: {
  visible: boolean;
  photo: string | null;
  /** What they are standing in on the stage. */
  light?: Light;
  onClose: () => void;
  onPick: () => void;
  onRemove: () => void;
}) {
  // The one that was there, while the sheet leaves with it gone.
  const [shown, setShown] = useState(photo);
  if (visible && photo && photo !== shown) setShown(photo);
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      tone="ink"
      closer
      label="Your photo"
      style={styles.body}
      behind={<SheetLight id="photo-light" colours={light} down={120} />}
    >
      <View style={styles.frame}>
        <Image
          source={{ uri: shown ?? undefined }}
          style={styles.photo}
          contentFit="cover"
          accessible={false}
        />
      </View>
      <SheetWords title="Your photo" />
      <SheetActions>
        <SheetButton
          kind="quiet"
          label="Remove it"
          onPress={() => {
            onClose();
            onRemove();
          }}
        />
        <SheetButton
          label="Choose another"
          onPress={() => {
            onClose();
            if (AFTER) setTimeout(onPick, AFTER);
            else onPick();
          }}
        />
      </SheetActions>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24 },
  frame: {
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 20,
    padding: 4,
    borderRadius: 999,
    backgroundColor: COLORS.beige,
  },
  photo: { width: SIZE, height: SIZE, borderRadius: 999 },
});
