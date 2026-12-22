import { Platform, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { clueStickerUrl } from '../../lib/game/packets';
import { slapStyle } from '../game/packet/slap';
import { Sheet } from '../ui/Sheet';
import { SheetActions, SheetButton, SheetLight, SheetWords } from '../ui/SheetParts';

const ART = 148;

export function DonateNudge({
  visible,
  onConvert,
  onDismiss,
}: {
  visible: boolean;
  onConvert: () => void;
  onDismiss: () => void;
}) {
  const still = useReducedMotion();
  return (
    <Sheet
      visible={visible}
      onClose={onDismiss}
      tone="ink"
      label="Support Mythique"
      style={styles.body}
      behind={<SheetLight id="support-light" down={118} />}
    >
      <View style={styles.art}>
        <Animated.View style={still ? null : slapStyle(120)}>
          <Image
            source={{ uri: clueStickerUrl('gear-heart', ART) }}
            style={styles.sticker}
            contentFit="contain"
            accessible={false}
          />
        </Animated.View>
      </View>
      <SheetWords
        title="Enjoying Mythique?"
        line="It’s free, and made by one person. A coffee keeps it going."
      />
      <SheetActions>
        <SheetButton kind="quiet" label="Maybe later" onPress={onDismiss} />
        <SheetButton label="Buy a coffee" onPress={onConvert} />
      </SheetActions>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24 },
  art: { alignItems: 'center', marginTop: 8, marginBottom: 16 },
  sticker: {
    width: ART,
    height: ART,
    transform: [{ rotate: '-5deg' }],
    ...(Platform.OS === 'web'
      ? ({ filter: 'drop-shadow(0 6px 12px rgba(6,14,20,0.4))' } as object)
      : null),
  },
});
