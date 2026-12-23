// Who can be out on a stage by themselves: cut out of their painting, with it known where
// their face is, and nobody else's name on it.
import { figureOf } from '../game/figures';
import held from '../landing/held.json';
import cutouts from './cutouts.json';
import faces from './faces.json';

export const stands = (id: string): boolean =>
  id in faces && id in cutouts && figureOf(id) !== null && !(id in held);

/**
 * Never the ones in front, unless somebody asks for them: Captain America's painting is much
 * closer than everybody else's, and Two-Face's has a line down it behind his head.
 */
export const LAST = new Set(['149', '678']);
