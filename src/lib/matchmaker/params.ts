// What an address says about a fight that is being put together.
import { parseIds } from '../parseIds';
import type { Side, Size } from './types';

type Param = string | string[] | undefined;
const one = (p: Param) => (Array.isArray(p) ? p[0] : p);

/** `mode=team` is how the Arena has always asked for a team battle. */
export function readParams(params: { size?: Param; mode?: Param; a?: Param; b?: Param }): {
  size: Size;
  a: string[];
  b: string[];
  turn?: Side;
} {
  const a = parseIds(one(params.a)).slice(0, 5);
  const b = parseIds(one(params.b)).slice(0, 5);
  const asked = Number(one(params.size));
  const least = Math.max(a.length, b.length, 1);
  const size = asked >= 1 && asked <= 5 ? asked : one(params.mode) === 'team' ? 3 : 1;
  return { size: Math.max(Math.floor(size), least) as Size, a, b };
}
