// Build › Enrich — how far the catalogue has got through each stage, the one
// action that works the backlog, and the matches that need a person.
import { StyleSheet, View } from 'react-native';
import { COLORS } from '../../../../../constants/colors';
import type { EnrichmentProgress } from '../../../../../lib/db/catalogHealth';
import { Bento } from '../../Bento';
import { InfoTip } from '../../InfoTip';
import { Panel } from '../../Panel';
import { SkBarList } from '../../skeletons';
import { Button, Loaded, PillGroup } from '../../ui';
import { NeedsYou } from '../NeedsYou';
import { PipelineFunnel } from '../PipelineFunnel';
import type { Stage } from '../pipelineHelpers';
import type { PipelinesActions, PipelinesControls, PipelinesData } from '../pipelinesTypes';

const BATCH_OPTIONS = [10, 25, 50].map((n) => ({ label: String(n), value: n }));

/** Pending (still actionable) at each stage. Both `failed` (real errors) and
 *  `comicvineUnmatched` (no ComicVine character by this name) are terminal, so
 *  they leave the actionable backlog. */
function pendingByStage(p: EnrichmentProgress, failed: number) {
  const comicvine = Math.max(0, p.heroesTotal - p.comicvineDone - failed - p.comicvineUnmatched);
  const resolve = Math.max(0, p.comicvineDone - p.resolved - p.ambiguous - p.unresolved);
  const appearances = Math.max(0, p.resolved - p.enriched);
  return { comicvine, resolve, appearances, total: comicvine + resolve + appearances };
}

/** Each stage is measured against the heroes *eligible* for it (the prior stage's
 *  output), not the whole catalogue — so a stage reads "done" once it has cleared
 *  everything actionable, and the data ceiling (no Wikidata for most heroes) shows
 *  as a neutral terminal count rather than a perpetually-empty bar. TMDB counts
 *  titles, not heroes. */
function buildStages(
  p: EnrichmentProgress,
  failed: number,
  actions: Pick<PipelinesActions, 'onRunDrain' | 'onRunResolve' | 'onRunEnrich'>,
): Stage[] {
  const pending = pendingByStage(p, failed);
  const titles = Math.max(1, p.filmTitles + p.tvTitles);
  // ComicVine-matched heroes that simply have no Wikidata entry — terminal, not a
  // backlog. Derived as the remainder of the eligible set so it always reconciles.
  const noWikidata = Math.max(0, p.comicvineDone - p.resolved - p.ambiguous - pending.resolve);
  return [
    {
      key: 'comicvine',
      name: 'ComicVine',
      tip: "Pulls each hero's core data — powers, bio, alter egos, movie list — from ComicVine. This is the gate: every later stage needs it done first.",
      reached: p.comicvineDone,
      eligible: p.heroesTotal,
      eligibleLabel: 'of the catalogue',
      pending: pending.comicvine,
      // Real errors (red) and "no ComicVine match" (neutral grey, terminal — needs
      // another source, not a retry) both leave the actionable backlog.
      notes: [
        ...(failed > 0 ? [{ label: `${failed} failed`, tone: COLORS.red }] : []),
        ...(p.comicvineUnmatched > 0
          ? [
              {
                label: `${p.comicvineUnmatched.toLocaleString()} no ComicVine match`,
                tone: COLORS.grey,
              },
            ]
          : []),
      ],
      run: { busyKey: 'drain', onPress: actions.onRunDrain },
    },
    {
      key: 'resolve',
      name: 'Resolve identity',
      tip: 'Matches each hero to its single Wikidata identity (QID) using publisher, first-appearance year, creators and aliases. Most characters simply are not in Wikidata — that is a normal terminal outcome, not pending work. Uncertain matches go to "Needs you".',
      reached: p.resolved,
      eligible: p.comicvineDone,
      eligibleLabel: 'of ComicVine-matched',
      pending: pending.resolve,
      notes: [
        ...(p.ambiguous > 0
          ? [{ label: `${p.ambiguous.toLocaleString()} need you`, tone: COLORS.yellow }]
          : []),
        ...(noWikidata > 0
          ? [{ label: `${noWikidata.toLocaleString()} no Wikidata entry`, tone: COLORS.grey }]
          : []),
      ],
      run: { busyKey: 'resolve', onPress: actions.onRunResolve },
    },
    {
      key: 'appearances',
      name: 'Appearances & cast',
      tip: 'For resolved heroes, pulls cross-media appearances (film / TV / game) and who played or voiced them. Feeds the On-Screen shelves and Portrayed-By.',
      reached: p.enriched,
      eligible: Math.max(1, p.resolved),
      eligibleLabel: 'of resolved heroes',
      pending: pending.appearances,
      run: { busyKey: 'enrich', onPress: actions.onRunEnrich },
    },
    {
      key: 'tmdb',
      name: 'TMDB media',
      tip: 'Adds posters, backdrops, trailers, cast and where-to-watch to matched film & TV titles. Runs itself on a schedule as Wikidata discovers new titles.',
      reached: p.mediaDone,
      eligible: titles,
      eligibleLabel: 'of matched titles',
      pending: 0,
      auto: true,
    },
  ];
}

export function EnrichTab({
  data,
  actions,
  controls,
  onBuildNext,
}: {
  data: PipelinesData;
  actions: PipelinesActions;
  controls: PipelinesControls;
  onBuildNext: () => void;
}) {
  const { progress, ambiguous, ambiguousFetching } = data;
  const { buildIds, busy, batchSize, setBatchSize, narrow } = controls;
  const failed = data.cvFailed ?? 0;
  const total = progress.data ? pendingByStage(progress.data, failed).total : undefined;

  return (
    <Bento.Row narrow={narrow} align="start">
      <Panel
        title="Build & status"
        hint={
          total === undefined
            ? undefined
            : total > 0
              ? `${total.toLocaleString()} heroes still to build · the rest are complete or have no source data`
              : 'All heroes built to the limit of available data'
        }
        action={
          <InfoTip text="The enrichment funnel. Each bar shows how far a stage has processed the heroes eligible for it (the prior stage's output) — so a stage reads 'done' once nothing actionable is left, even though most heroes never reach it (no Wikidata/TMDB data, shown as a neutral terminal count). 'Build next' works the backlog one hero at a time; 'Run all' on a stage drains just that stage." />
        }
        style={styles.main}
      >
        <Loaded load={progress} what="the build progress" skeleton={<SkBarList n={4} />}>
          {(p) => {
            const stages = buildStages(p, failed, actions);
            // Flag the actionable stage holding up the most heroes.
            const most = Math.max(...stages.map((s) => (s.auto ? 0 : s.pending)));
            const bottleneck = most > 0 ? stages.find((s) => s.pending === most)?.key : undefined;
            const left = total ?? 0;
            return (
              <>
                <PipelineFunnel stages={stages} busy={busy} bottleneckKey={bottleneck} />
                {/* Primary action: work the whole backlog, one hero at a time, live. */}
                <View style={styles.primary}>
                  <Button
                    label={`Build next ${Math.min(batchSize, left || batchSize)}`}
                    icon="construct"
                    tone="primary"
                    disabled={!!buildIds || left === 0}
                    onPress={onBuildNext}
                  />
                  <PillGroup
                    label="Heroes per batch"
                    options={BATCH_OPTIONS}
                    value={batchSize}
                    onChange={setBatchSize}
                  />
                  <InfoTip
                    text={`Opens the live Build board for the next ${batchSize} heroes in the backlog — you watch each go ComicVine → Resolve → Appearances, with Pause/Stop. The 10/25/50 sets how many. (Just-added characters get their own Build button up top.)`}
                    size={13}
                  />
                  {failed > 0 ? (
                    <Button
                      label={`Retry ${failed} failed`}
                      icon="refresh"
                      tone="ghost"
                      size="sm"
                      loading={busy === 'retry'}
                      disabled={!!busy}
                      onPress={actions.onRetryFailed}
                    />
                  ) : null}
                </View>
              </>
            );
          }}
        </Loaded>
      </Panel>

      <NeedsYou
        ambiguous={ambiguous}
        ambiguousTotal={progress.data?.ambiguous}
        ambiguousFetching={ambiguousFetching}
        busy={busy}
        onResolveQid={actions.onResolveQid}
        onMarkUnresolved={actions.onMarkUnresolved}
        onBulkAccept={actions.onBulkAccept}
        onLoadMoreAmbiguous={actions.onLoadMoreAmbiguous}
        flash={actions.flash}
      />
    </Bento.Row>
  );
}

const styles = StyleSheet.create({
  main: { flex: 1.5 },
  primary: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 18 },
});
