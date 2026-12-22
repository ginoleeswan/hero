import { useState } from 'react';
import { nextVs, type VsKind } from '../../lib/debate/vs';

/** The VS this fight gets, for a screen with more than the VS itself to match. */
export function useVsKind(order: readonly VsKind[], fight: string): VsKind {
  const [now, setNow] = useState(() => ({ fight, kind: nextVs(order) }));
  if (now.fight === fight) return now.kind;
  const next = { fight, kind: nextVs(order) };
  setNow(next);
  return next.kind;
}
