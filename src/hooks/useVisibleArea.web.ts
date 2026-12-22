// Web half of useVisibleArea. iOS Safari does not resize the window for its
// keyboard, it slides the page underneath it, and only `visualViewport` says
// how much is left and where. Following it keeps the field and its suggestions
// in view instead of the browser scrolling the packet off the top.
import { useLayoutEffect, useState } from 'react';
import type { VisibleArea } from './useVisibleArea';

/** Browser toolbars come and go by up to ~120px. A keyboard takes more. */
const KEYBOARD_MIN = 160;

/** What the pre-rendered page was built with, so the first client render matches it. */
const UNMEASURED: VisibleArea = { width: 390, height: 844, top: 0, keyboard: false, ready: false };

function read(): VisibleArea {
  const view = window.visualViewport;
  // Without the scrollbar, which on Windows takes 15 points off one side for good:
  // counting it puts everything that is centred a little to the right.
  const width = document.documentElement.clientWidth;
  // A pinch zoom also shrinks the visual viewport, and must not re-flow the page.
  if (!view || view.scale > 1.01) {
    return { width, height: window.innerHeight, top: 0, keyboard: false, ready: true };
  }
  return {
    width,
    height: Math.round(view.height),
    top: Math.round(view.offsetTop),
    keyboard: document.documentElement.clientHeight - view.height > KEYBOARD_MIN,
    ready: true,
  };
}

const same = (a: VisibleArea, b: VisibleArea) =>
  a.ready &&
  a.width === b.width &&
  a.height === b.height &&
  a.top === b.top &&
  a.keyboard === b.keyboard;

export function useVisibleArea(): VisibleArea {
  const [area, setArea] = useState(UNMEASURED);
  useLayoutEffect(() => {
    const update = () => setArea((prev) => (same(prev, read()) ? prev : read()));
    update();
    const view = window.visualViewport;
    window.addEventListener('resize', update);
    // The scrollbar comes with the page's own height, and nobody announces that.
    const page = new ResizeObserver(update);
    page.observe(document.documentElement);
    view?.addEventListener('resize', update);
    view?.addEventListener('scroll', update);
    return () => {
      window.removeEventListener('resize', update);
      page.disconnect();
      view?.removeEventListener('resize', update);
      view?.removeEventListener('scroll', update);
    };
  }, []);
  return area;
}
