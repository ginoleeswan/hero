// The two of them on a card, in the app. The light on the web's is all CSS, so here it is
// their two paintings, run into each other.
import { StyleSheet, View } from 'react-native';
import { FaceOff } from '../debate/FaceOff';
import type { FightPictureProps } from './FightPicture.web';

/** Nobody stands up out of these, so there is nothing to leave room for. */
export const SILL = 0;

export function FightPicture({ a, b, height }: FightPictureProps) {
  return (
    <View style={styles.painted}>
      <FaceOff a={a} b={b} height={height} />
    </View>
  );
}

const styles = StyleSheet.create({
  painted: { borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden' },
});
