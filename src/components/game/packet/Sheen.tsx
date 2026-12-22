// Foil and gold catch the light across a sticker's own shape. Lay it over the
// sticker, in the same box. Web only: it needs a CSS mask.
import { Platform, StyleSheet, View } from 'react-native';
import type { Finish } from '../../../lib/game/packetRules';
import { heroStickerUrl } from '../../../lib/game/packets';

export function Sheen({
  id,
  finish,
  points,
}: {
  id: string;
  finish: Finish;
  /** The same as the sticker was asked for with, so it is only downloaded once. */
  points: number;
}) {
  if (Platform.OS !== 'web' || finish === 'plain') return null;
  const mask = `url("${heroStickerUrl(id, points)}") center / contain no-repeat`;
  return (
    <View
      style={[styles.over, finish === 'gold' ? styles.gold : styles.foil, { mask } as object]}
      pointerEvents="none"
    />
  );
}

const styles = StyleSheet.create({
  over: { position: 'absolute', width: '100%', height: '100%' },
  // Multiplied, so the white border takes the colour and the art is only warmed by it.
  foil: {
    backgroundImage:
      'linear-gradient(118deg, #ffd9ec 0%, #d4f1ff 18%, #fff6cf 34%, #d8ffe6 48%, #e6dcff 62%, #ffe0d1 78%, #cfeaff 100%)',
    mixBlendMode: 'multiply',
  } as object,
  gold: {
    backgroundImage:
      'linear-gradient(118deg, #f7c65b 0%, #ffe9ae 22%, #f2b53f 44%, #fff0c4 58%, #eda92f 80%, #ffdf92 100%)',
    mixBlendMode: 'multiply',
  } as object,
});
