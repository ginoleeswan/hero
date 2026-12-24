import type { VisibleArea } from './useVisibleArea';

export type StageArea = Pick<VisibleArea, 'width' | 'height' | 'ready'>;

/** Any more than this is not a toolbar. */
const TOOLBARS = 160;

/** Whether a stage is the same size as it was, whatever the browser's bars are doing. */
export const stageStays = (before: StageArea, now: VisibleArea): boolean =>
  now.ready === before.ready &&
  now.width === before.width &&
  (now.keyboard || Math.abs(now.height - before.height) <= TOOLBARS);
