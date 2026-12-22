/** Prints how much of Cloudinary's allowance is used: `yarn cloudinary:usage`. */
import { readAllowance, STOP_AT, weigh } from './allowance.ts';

const allowance = await readAllowance();
const { now, ok } = weigh(allowance, 0);
console.log(
  `${allowance.used} of ${allowance.limit} credits, ${Math.round(now * 100)}%. ` +
    (ok ? 'There is room.' : `Over the ${STOP_AT * 100}% that scripts may use.`),
);
