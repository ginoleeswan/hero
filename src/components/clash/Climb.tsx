// A number counting up to a fighter's score. Both sides count at the same speed,
// so the weaker one simply stops first and you watch the other keep going.
import { useEffect, useState } from 'react';
import type { StyleProp, TextStyle } from 'react-native';
import { Text } from '../ui/Text';

/** How long it takes to reach 100. */
export const CLIMB_MS = 950;

export function Climb({
  to,
  running,
  done,
  style,
}: {
  to: number;
  running: boolean;
  /** Skip the count and show the number. */
  done: boolean;
  style?: StyleProp<TextStyle>;
}) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!running || done) return;
    let frame = 0;
    const from = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - from) / CLIMB_MS);
      // Quick to start and slower near the top, where the difference is.
      const reached = Math.round(100 * (1 - Math.pow(1 - k, 1.7)));
      setShown(Math.min(to, reached));
      if (reached < to) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, done, to]);
  return <Text style={style}>{done ? to : shown}</Text>;
}

/** When a count that ends at `to` gets there. */
export const climbTime = (to: number): number =>
  CLIMB_MS * (1 - Math.pow(1 - Math.min(100, to) / 100, 1 / 1.7));
