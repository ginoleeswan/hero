// Back, for something that is over the page and is not in the address. Anybody with a phone goes
// back to get out of whatever they are in, and without this that takes them off the page that it
// was over. Every step further in is one more to go back, and the last of them closes it. Web
// only: a phone app is told by onRequestClose.
import { useCallback, useEffect, useRef } from 'react';
import { onBackInstead } from '../lib/overPage';

interface Marked {
  /** How many steps in, counted from wherever the page was when it was opened. */
  over?: number;
}
const markOf = (state: unknown) => (state as Marked | null)?.over ?? 0;

/** Longer than this and it is not going to be said that anywhere was gone back to. */
const LATE = 400;

/**
 * `steps` is how far in it is, from one. The answer closes it, with something to do instead of
 * `onOut` once it is out, for going on to another page from there.
 */
export function useBackSteps(
  steps: number,
  onStep: (to: number) => void,
  onOut: () => void,
): (then?: () => void) => void {
  const base = useRef<number | null>(null);
  const at = useRef(0);
  const then = useRef<(() => void) | null>(null);
  const late = useRef<ReturnType<typeof setTimeout>>(undefined);
  const live = useRef({ steps, onStep, onOut });
  useEffect(() => {
    live.current = { steps, onStep, onOut };
  });

  const out = useCallback(() => {
    clearTimeout(late.current);
    at.current = 0;
    const next = then.current;
    then.current = null;
    (next ?? live.current.onOut)();
  }, []);

  useEffect(
    () =>
      onBackInstead((state) => {
        const to = markOf(state) - (base.current ?? 0);
        if (to < 1) return out();
        at.current = to;
        if (to !== live.current.steps) live.current.onStep(to);
      }),
    [out],
  );
  useEffect(() => () => clearTimeout(late.current), []);

  useEffect(() => {
    base.current ??= markOf(window.history.state);
    if (steps < at.current) {
      // Gone back to by pressing them, and not by going back.
      window.history.go(steps - at.current);
      at.current = steps;
    }
    while (at.current < steps) {
      at.current += 1;
      window.history.pushState({ ...window.history.state, over: base.current + at.current }, '');
    }
  }, [steps]);

  return useCallback(
    (instead) => {
      then.current = instead ?? null;
      if (at.current < 1) return out();
      late.current = setTimeout(out, LATE);
      window.history.go(-at.current);
    },
    [out],
  );
}
