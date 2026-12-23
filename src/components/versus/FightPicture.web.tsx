// The two of them on a card, standing in their own light. FightPicture.tsx is the app's.
import { useMemo } from 'react';
import type { Drawable } from '../../lib/debate/debate';
import { litPair } from '../../lib/debate/litPair';
import { FaceOff } from '../debate/FaceOff';
import { LitPair } from './LitPair';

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
  const pair = useMemo(
    () => litPair(a.id, b.id, { width, height, small }),
    [a.id, b.id, width, height, small],
  );
  if (!pair) return <FaceOff a={a} b={b} height={height} />;
  return <LitPair a={a.id} b={b.id} pair={pair} width={width} height={height} lean={over} />;
}
