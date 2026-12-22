// Which copy of a cut-out to ask for. Our own is enough for most screens, and does not use up
// what the image host allows in a month.
import { PixelRatio, Platform } from 'react-native';
import { figureUrl } from '../../lib/game/figures';
import { cutout } from '../landing/cutout';

/** Ours are 440 across, and nobody can tell at a little over that. */
const COPY = 560;

export const faceUri = (id: string, width: number): string =>
  Platform.OS === 'web' && width * Math.min(2, PixelRatio.get()) <= COPY
    ? cutout(id)
    : figureUrl(id, width);
