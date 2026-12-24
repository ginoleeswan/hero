// The same moves by the clock instead of by the scroll, for wherever there is a finger. What a
// browser does with a page under a finger is its own business: it gets ahead of everything the
// page moves, and its bars come and go. So nothing there is moved by how far somebody has
// scrolled or held still against it. It starts when they get to it, and the browser can do all
// of it without the page. See components/landing/Scrub. Web only.

export interface Cue {
  /** How long all of it takes, in milliseconds. */
  long: number;
  /** It starts when the top of it has come up to here, from 0 at the top of the screen to 1. */
  at: number;
  /** And is wound back when that has gone back down to here, if it ever is. */
  back?: number;
}

/** Has the top of it come up as far as this? Also when it has long gone by. */
export const isUpTo = (at: number, { top }: { top: number }, screen: number): boolean =>
  top <= at * screen;

/** Gone this far past the top of the screen, they are not here for the show, and it hurries. */
const PAST = -0.15;
const HURRY = 3.5;

export interface Player {
  add: (one: Animation) => () => void;
  stop: () => void;
}

/** Everything on one stage, all of it started together. */
export function playerOf(subject: Element, { long, at, back }: Cue): Player {
  const all = new Set<Animation>();
  let way: 0 | 1 | -1 = 0;
  let pace = 1;
  const wind = (to: 1 | -1) => {
    if (way === to || (way === 0 && to === -1)) return;
    way = to;
    all.forEach((one) => {
      one.playbackRate = to === 1 ? pace : to;
      one.play();
    });
  };
  /** They were already past it: it has happened. */
  const over = () => {
    if (way !== 0) return;
    way = 1;
    all.forEach((one) => (one.currentTime = long));
  };
  const hurry = (past: boolean) => {
    pace = past ? HURRY : 1;
    if (way === 1)
      all.forEach((one) => one.playState === 'running' && one.updatePlaybackRate(pace));
  };
  const watch = (line: number, then: (up: boolean, rect: DOMRectReadOnly) => void) => {
    if (typeof IntersectionObserver === 'undefined') return null;
    const eye = new IntersectionObserver(
      (seen) => {
        const { boundingClientRect: rect } = seen[seen.length - 1];
        then(isUpTo(line, rect, window.innerHeight), rect);
      },
      // Everything above that line, for a long way: a line above the screen works as well.
      { rootMargin: `9999% 0px ${-Math.round((1 - line) * 100)}% 0px` },
    );
    eye.observe(subject);
    return eye;
  };
  const eyes = [
    watch(at, (up, rect) => {
      if (up) (rect.bottom <= 0 ? over : () => wind(1))();
    }),
    back === undefined ? null : watch(back, (up) => up || wind(-1)),
    watch(PAST, hurry),
  ];
  if (!eyes[0]) over();
  return {
    add: (one) => {
      // Whoever comes late is where all of the others are.
      const [other] = all;
      all.add(one);
      one.pause();
      one.currentTime = other?.currentTime ?? (way === 1 ? long : 0);
      if (other?.playState === 'running') {
        one.playbackRate = other.playbackRate;
        one.play();
      }
      return () => {
        all.delete(one);
        one.cancel();
      };
    },
    stop: () => eyes.forEach((eye) => eye?.disconnect()),
  };
}
