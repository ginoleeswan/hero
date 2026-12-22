// One request's state, and the one place that decides what a panel shows for it:
// a placeholder while it is out, a retry if it failed, the content once it is in.
// Keeping the three apart is what stops a panel claiming "nothing here" or "0"
// about something it has not been told yet.
import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { LoadFailed } from './LoadFailed';

export interface Load<T> {
  /** Undefined until the first answer; a failed refresh keeps the last one. */
  data: T | undefined;
  failed: boolean;
  retry: () => void;
}

export function toLoad<T>(q: UseQueryResult<T>): Load<T> {
  return {
    data: q.data,
    failed: q.isError && q.data === undefined,
    retry: () => void q.refetch(),
  };
}

export function Loaded<T>({
  load,
  what,
  skeleton,
  children,
}: {
  load: Load<T>;
  /** Completes "Couldn’t load …". */
  what: string;
  skeleton: ReactNode;
  children: (data: T) => ReactNode;
}) {
  if (load.data !== undefined) return <>{children(load.data)}</>;
  if (load.failed) return <LoadFailed inPanel what={what} onRetry={load.retry} />;
  return <>{skeleton}</>;
}
