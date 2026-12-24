// How wide something is in Flame, for setting it to an exact width. Web only.
import { useEffect, useState } from 'react';

const FACE = "100px 'Flame-Regular'";
let pen: CanvasRenderingContext2D | null | undefined;

/** In ems. Near enough, wherever there is nothing to measure it with. */
export function widthInFlame(text: string): number {
  if (pen === undefined)
    pen = typeof document === 'undefined' ? null : (document.createElement('canvas').getContext?.('2d') ?? null); // prettier-ignore
  if (!pen) return text.length * 0.5;
  pen.font = FACE;
  return pen.measureText(text).width / 100 || text.length * 0.5;
}

const there = () =>
  typeof document === 'undefined' || !document.fonts || document.fonts.check(FACE);

/** Until the face is there, everything measures as some other one. */
export function useFlame(): boolean {
  const [ready, setReady] = useState(there);
  useEffect(() => {
    if (ready) return;
    let on = true;
    document.fonts.load(FACE).then(
      () => on && setReady(true),
      () => {},
    );
    return () => {
      on = false;
    };
  }, [ready]);
  return ready;
}
