// Web only: a page that is new opens at the top, and one you go back to is where you left it.
//
// All of them scroll the one document, so nothing does either of these by itself. The browser
// would for pages it loaded, but it is told of these after they have changed.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useRootNavigationState } from 'expo-router';

export interface Trail {
  type?: string;
  index?: number;
  routes: { state?: unknown }[];
}

/** How many pages are under this one. It is less than it was after going back, and not after
 *  going on to one that was already somewhere underneath. */
export function depthOf(trail: Trail | undefined): number {
  if (!trail) return 0;
  const i = trail.index ?? trail.routes.length - 1;
  return (trail.type === 'stack' ? i : 0) + depthOf(trail.routes[i]?.state as Trail | undefined);
}

/** The browser's own back button says so just before the page changes, and ours just after. */
const JUST_NOW = 400;
/** A page that is not as tall as it was by now is not going to be. */
const WAIT = 3000;

/** Goes there, or as soon as there is enough of the page to. Whoever moves it first has it. */
function goTo(y: number): () => void {
  const go = () => {
    window.scrollTo({ top: y, left: 0, behavior: 'instant' });
    return Math.abs(window.scrollY - y) < 2;
  };
  if (go()) return () => {};
  const watch = new ResizeObserver(() => go() && stop());
  const theirs = ['wheel', 'touchstart', 'keydown'] as const;
  const stop = () => {
    watch.disconnect();
    clearTimeout(late);
    theirs.forEach((e) => window.removeEventListener(e, stop));
  };
  const late = setTimeout(stop, WAIT);
  watch.observe(document.body);
  theirs.forEach((e) => window.addEventListener(e, stop, { passive: true }));
  return stop;
}

/** Somebody can come round to the same page again, further along, and be elsewhere on it. */
const step = (depth: number, path: string) => `${depth} ${path}`;

export function useKeepPlace(path: string): void {
  const depth = depthOf(useRootNavigationState() as Trail | undefined);
  const here = useRef({ path, depth, y: 0 });
  const places = useRef(new Map<string, number>());
  const popped = useRef(-Infinity);

  useEffect(() => {
    const note = () => {
      here.current.y = window.scrollY;
    };
    const pop = () => {
      popped.current = performance.now();
    };
    window.history.scrollRestoration = 'manual';
    window.addEventListener('scroll', note, { passive: true });
    window.addEventListener('popstate', pop, true);
    return () => {
      window.removeEventListener('scroll', note);
      window.removeEventListener('popstate', pop, true);
    };
  }, []);

  useLayoutEffect(() => {
    const was = here.current;
    if (was.path === path) {
      was.depth = depth;
      return;
    }
    places.current.set(step(was.depth, was.path), was.y);
    const back = depth < was.depth || performance.now() - popped.current < JUST_NOW;
    here.current = { path, depth, y: 0 };
    return goTo((back && places.current.get(step(depth, path))) || 0);
  }, [path, depth]);
}
