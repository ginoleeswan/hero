// Web half of useStageArea. A toolbar on its way in or out is not a reason to draw the page
// again, so it is not even heard about here: not once for every frame of it.
import { useVisibleArea } from './useVisibleArea.web';
import { stageStays, type StageArea } from './stageStays';

export function useStageArea(): StageArea {
  return useVisibleArea(stageStays);
}
