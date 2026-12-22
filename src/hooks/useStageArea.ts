// The window's size, for a stage that fills the first screen of a page that
// scrolls. A phone browser's toolbars come and go as you scroll, and the stage
// must not change size under your thumb when they do: only a new width, or a
// change of height too big to be a toolbar, counts.
import { useState } from 'react';
import { useVisibleArea } from './useVisibleArea';

const TOOLBARS = 160;

export function useStageArea(): { width: number; height: number; ready: boolean } {
  const { width, height, keyboard, ready } = useVisibleArea();
  const [area, setArea] = useState({ width, height, ready });
  const moved =
    ready !== area.ready ||
    width !== area.width ||
    (!keyboard && Math.abs(height - area.height) > TOOLBARS);
  if (moved) setArea({ width, height, ready });
  return area;
}
