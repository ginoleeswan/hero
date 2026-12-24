// The window's size, for a stage that fills the first screen of a page that
// scrolls. A phone browser's toolbars come and go as you scroll, and the stage
// must not change size under your thumb when they do: only a new width, or a
// change of height too big to be a toolbar, counts.
import { useState } from 'react';
import { stageStays, type StageArea } from './stageStays';
import { useVisibleArea } from './useVisibleArea';

export function useStageArea(): StageArea {
  const now = useVisibleArea();
  const { width, height, ready } = now;
  const [area, setArea] = useState<StageArea>({ width, height, ready });
  if (!stageStays(area, now)) setArea({ width, height, ready });
  return area;
}
