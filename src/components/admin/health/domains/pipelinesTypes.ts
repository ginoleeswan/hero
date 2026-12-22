// Grouped prop contracts for the Build ("Pipelines") domain. Splitting the ~35
// flat props the screen used to drill into three intent-named buckets — what to
// show (data), what the buttons do (actions), and the orchestration state
// (controls) — documents the boundary in one place and keeps the component tidy.
import type { LogTone, LogEntry } from '../format';
import type { Load } from '../ui';
import type {
  AmbiguousHero,
  CronJob,
  EnrichmentProgress,
  GeminiSpend,
  RecentlyEnriched,
  RunHistoryPage,
} from '../../../../lib/db/catalogHealth';

/** Everything the Build views render — each request with its own state, so a
 *  panel can tell "still loading" from "nothing there". */
export interface PipelinesData {
  /** ComicVine errors on record; undefined until the catalogue totals land. */
  cvFailed: number | undefined;
  progress: Load<EnrichmentProgress>;
  ambiguous: Load<AmbiguousHero[]>;
  ambiguousFetching: boolean;
  statsPending: Load<number>;
  portraitsPending: Load<number>;
  spend: Load<GeminiSpend>;
  crons: Load<CronJob[]>;
  runs: Load<RunHistoryPage>;
  runsFetching: boolean;
  recentlyEnriched: Load<RecentlyEnriched[]>;
  log: LogEntry[];
}

/** Every callback the Build views invoke (drains, cron toggles, review, paging). */
export interface PipelinesActions {
  onLoadMoreAmbiguous: () => void;
  onRunDrain: () => void;
  onRetryFailed: () => void;
  onToggleAnyCron: (jobname: string, enabled: boolean) => void;
  onRescheduleCron: (jobname: string, schedule: string, limit: number | null) => void;
  onRunResolve: () => void;
  onRunEnrich: () => void;
  onResolveQid: (id: string, qid: string, name: string) => void;
  onMarkUnresolved: (id: string, name: string) => void;
  onBulkAccept: (heroes: AmbiguousHero[], threshold: number) => void;
  onLoadMore: () => void;
  clearLog: () => void;
  flash: (msg: string, tone?: LogTone) => void;
  onHeroesAdded: () => void;
}

/** Orchestration state shared with the screen (live board set, busy key, batch). */
export interface PipelinesControls {
  buildIds: string[] | null;
  setBuildIds: (ids: string[] | null) => void;
  busy: string | null;
  batchSize: number;
  setBatchSize: (n: number) => void;
  narrow: boolean;
}
