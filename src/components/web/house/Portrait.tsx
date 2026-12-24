// A family, standing together: where they all are is lib/family/portrait. Whoever there is only
// the head of runs out under the chin, before the picture of them does, as if there were more.
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import type { Sat } from '../../../lib/family/portrait';
import { faceUri } from '../../film/faceUri';
import { boxStyle } from '../../game/packet/GuessField';
import { runOut } from '../../landing/Bust';

/** From here down a head on its own is let go of, for how high the picture of it is. */
const NECK = {
  maskImage: 'linear-gradient(to bottom, #000 76%, transparent 94%)',
} as object;

export function Portrait({
  who,
  floor,
  eager = false,
  wrap = (_, face) => face,
}: {
  /** From the back to the front. */
  who: Sat[];
  /** Where there is nothing more of any of them. */
  floor: number;
  eager?: boolean;
  /** Something for each of them to be in, to come in with. */
  wrap?: (i: number, face: React.ReactElement) => React.ReactElement;
}) {
  return who.map(({ id, spot, eyes, head }, i) =>
    wrap(
      i,
      <View key={id} style={[styles.at, boxStyle(spot)]}>
        <Image
          source={{ uri: head ?? faceUri(id, spot.w) }}
          contentFit="fill"
          loading={eager ? 'eager' : 'lazy'}
          accessible={false}
          style={[
            StyleSheet.absoluteFill,
            spot.flip && styles.flip,
            head ? NECK : runOut(Math.min(floor - spot.y, spot.h * 0.97), spot.h, spot.painted, eyes - spot.y), // prettier-ignore
          ]}
        />
      </View>,
    ),
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  flip: { transform: [{ scaleX: -1 }] },
});
