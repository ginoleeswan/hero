// From a poster to the page it is of: what is written across the top of it goes to the top of
// the page and gets bigger, instead of there being one page and then another.
import { withViewTransition } from '../../../lib/viewTransition';

/** What is written on something that can be pressed, for finding it from the press. */
export const SIGN = 'data-event-sign';
const NAME = 'vt-event-sign';
/** Longer than it takes to get there, and then the name is nobody's until the next one. */
const LONG = 1200;

let going: { to: string; since: number } | null = null;

/** Whether this is where one of them is on its way to. */
export const arriving = (to: string): boolean =>
  going?.to === to && Date.now() - going.since < LONG;
export const signName = (on: boolean) => (on ? ({ viewTransitionName: NAME } as object) : null);

export function turnTo(to: string, from: EventTarget | null | undefined, go: () => void): void {
  const sign = (from as HTMLElement | null)?.querySelector?.<HTMLElement>(`[${SIGN}]`);
  if (!sign || matchMedia('(prefers-reduced-motion: reduce)').matches) return go();
  going = { to, since: Date.now() };
  sign.style.setProperty('view-transition-name', NAME);
  const done = () => sign.style.removeProperty('view-transition-name');
  const turn = withViewTransition(go);
  if (turn?.finished) turn.finished.then(done, done);
  else done();
}
