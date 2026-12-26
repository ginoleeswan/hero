// Who can be stood up at an event: whoever everybody was looking up while it was on, for as
// many of them as there is a whole painting of.
import shorn from '../../../lib/debate/shorn.json';
import { sits } from '../../../lib/family/portrait';

export interface Somebody {
  heroId: string;
  name: string;
}

/** How much of the back of somebody stops dead at the side of their painting, in heads. */
const SHORN = shorn as Record<string, number>;
/** Shang-Chi's painting has red marks over his head that came with him when he was cut out. */
const MARKED = new Set(['587']);
/** Whether they can be stood up on nothing, with the back of them there to be seen. */
export const stood = (id: string): boolean => sits(id) && !MARKED.has(id) && (SHORN[id] ?? 0) < 0.4;

/** Those of them there is a picture of that can be stood up. */
export const standing = (who: readonly Somebody[]) =>
  who.filter((p) => stood(p.heroId)).map((p) => ({ id: p.heroId, name: p.name }));
