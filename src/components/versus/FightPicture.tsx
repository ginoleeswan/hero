// The two of them on a card, in the app. The light on the web's is all CSS, so here it is
// their two paintings, run into each other.
import { FaceOff } from '../debate/FaceOff';
import type { FightPictureProps } from './FightPicture.web';

export function FightPicture({ a, b, height }: FightPictureProps) {
  return <FaceOff a={a} b={b} height={height} />;
}
