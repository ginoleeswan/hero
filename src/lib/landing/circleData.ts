// The lists themselves, in a file of their own so that they are a download of their own.
// loadCircles in circles.ts is how to get them.
import raw from './circles.json';
import { readCircles } from './circles';

export const circleData = readCircles(raw as unknown as Parameters<typeof readCircles>[0]);
