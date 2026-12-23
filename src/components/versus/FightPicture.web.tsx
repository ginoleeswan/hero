// The two of them on a card, up out of a window on to their own light. FightPicture.tsx is
// the app's.
import { useMemo } from 'react';
import type { Drawable } from '../../lib/debate/debate';
import { litPair } from '../../lib/debate/litPair';
import { StyleSheet, View } from 'react-native';
import { FaceOff } from '../debate/FaceOff';
import { LitPair } from './LitPair';

/** How far down its own card the window starts, for how wide it is. */
export const SILL = 0.17;

export interface FightPictureProps {
  a: Drawable;
  b: Drawable;
  width: number;
  height: number;
  /** Somebody is pointing at it. */
  over?: boolean;
  /** The first of them is the underdog. */
  small?: boolean;
}

export function FightPicture({ a, b, width, height, over, small }: FightPictureProps) {
  const sill = Math.round(width * SILL);
  const pair = useMemo(
    () => litPair(a.id, b.id, { width, height, small, sill }),
    [a.id, b.id, width, height, small, sill],
  );
  if (!pair) {
    return (
      <View style={[styles.painted, { marginTop: sill }]}>
        <FaceOff a={a} b={b} height={height - sill} />
      </View>
    );
  }
  return (
    <LitPair a={a.id} b={b.id} pair={pair} width={width} height={height} lean={over} sill={sill} />
  );
}

const styles = StyleSheet.create({
  painted: { borderRadius: 20, overflow: 'hidden' },
});
