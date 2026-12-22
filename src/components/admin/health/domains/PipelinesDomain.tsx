// Build domain — bring characters in, enrich them, generate what is missing, and
// watch the jobs that do it. One sub-tab per task. Everything that costs money
// or needs a person lives here; the catalogue's gaps live in Catalog.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { getPendingBuildIds } from '../../../../lib/db/build';
import { getPendingPortraitIds } from '../../../../lib/db/portraits';
import { getPendingStatsIds } from '../../../../lib/db/stats';
import { useUrlTabState } from '../../../../hooks/useUrlTabState';
import { ActivityLog } from '../ActivityLog';
import { AddHeroesPanel } from '../AddHeroesPanel';
import { Bento } from '../Bento';
import { GEMINI_MONTHLY_BUDGET } from '../format';
import { InfoTip } from '../InfoTip';
import { Panel } from '../Panel';
import { PortraitBoard } from '../PortraitBoard';
import { RunHistory } from '../RunHistory';
import { SkRows } from '../skeletons';
import { StatsBoard } from '../StatsBoard';
import { SubTabs } from '../SubTabs';
import { Loaded } from '../ui';
import { EnrichTab } from './pipelines/EnrichTab';
import { GenerateTab, monthSpend } from './pipelines/GenerateTab';
import { CronList } from './CronList';
import type { PipelinesActions, PipelinesControls, PipelinesData } from './pipelinesTypes';
import { RecentlyAddedPanel } from './RecentlyAddedPanel';
import { RecentlyBuilt } from './RecentlyBuilt';
import { SignalsPanel } from './SignalsPanel';
import { SpendDomain } from './SpendDomain';

export type BuildSub = 'add' | 'enrich' | 'generate' | 'signals' | 'activity' | 'runs' | 'spend';

/** Not "nothing to do": the list of what is waiting never arrived. */
const QUEUE_FAILED = 'Couldn’t read the queue. Try again.';

export function PipelinesDomain({
  data,
  actions,
  controls,
}: {
  data: PipelinesData;
  actions: PipelinesActions;
  controls: PipelinesControls;
}) {
  const { flash, onHeroesAdded } = actions;
  const { setBuildIds, busy, batchSize, setBatchSize, narrow } = controls;
  const [sub, setSub] = useUrlTabState<BuildSub>('sub', 'add', [
    'add',
    'enrich',
    'generate',
    'signals',
    'activity',
    'runs',
    'spend',
  ] as const);
  const [statsIds, setStatsIds] = useState<string[] | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [portraitIds, setPortraitIds] = useState<string[] | null>(null);
  const [loadingPortraits, setLoadingPortraits] = useState(false);

  const buildNextPending = async () => {
    try {
      const ids = await getPendingBuildIds(batchSize);
      if (ids.length === 0) {
        flash('Nothing pending to build.', 'info');
        return;
      }
      setBuildIds(ids);
    } catch {
      flash(QUEUE_FAILED, 'error');
    }
  };

  // Gemini spend gate: block paid generation once month-to-date hits the budget.
  const overBudget = (monthSpend(data.spend.data) ?? 0) >= GEMINI_MONTHLY_BUDGET;

  const generateStats = async () => {
    if (overBudget) {
      flash('Over the monthly Gemini budget — generation paused.', 'info');
      return;
    }
    setLoadingStats(true);
    try {
      const ids = await getPendingStatsIds(batchSize);
      if (ids.length === 0) {
        flash('No heroes need powerstats.', 'info');
        return;
      }
      setStatsIds(ids);
    } catch {
      flash(QUEUE_FAILED, 'error');
    } finally {
      setLoadingStats(false);
    }
  };

  const generatePortraits = async () => {
    if (overBudget) {
      flash('Over the monthly Gemini budget — generation paused.', 'info');
      return;
    }
    setLoadingPortraits(true);
    try {
      const ids = await getPendingPortraitIds(batchSize);
      if (ids.length === 0) {
        flash('No heroes need a portrait.', 'info');
        return;
      }
      setPortraitIds(ids);
    } catch {
      flash(QUEUE_FAILED, 'error');
    } finally {
      setLoadingPortraits(false);
    }
  };

  return (
    <Bento>
      <SubTabs
        tabs={[
          {
            key: 'add',
            label: 'Add',
            blurb: 'Bring new characters in',
            icon: 'add-circle-outline',
          },
          {
            key: 'enrich',
            label: 'Enrich',
            blurb: 'Fill in what is missing, step by step',
            icon: 'construct-outline',
            badge: data.progress.data?.ambiguous,
          },
          {
            key: 'generate',
            label: 'Generate',
            blurb: 'Powerstats and portraits made with AI',
            icon: 'sparkles-outline',
            badge: (data.statsPending.data ?? 0) + (data.portraitsPending.data ?? 0),
          },
          {
            key: 'signals',
            label: 'Signals',
            blurb: 'Events and channels the site is watching',
            icon: 'radio-outline',
          },
          {
            key: 'activity',
            label: 'Activity',
            blurb: 'Scheduled jobs and what they just did',
            icon: 'pulse-outline',
          },
          { key: 'runs', label: 'Runs', blurb: 'Every batch, newest first', icon: 'time-outline' },
          {
            key: 'spend',
            label: 'Spend',
            blurb: 'What the AI work has cost',
            icon: 'cash-outline',
          },
        ]}
        active={sub}
        onChange={setSub}
      />

      {/* Add — bring new characters in, beside what came in most recently. */}
      {sub === 'add' ? (
        <Bento.Row narrow={narrow} align="start">
          <View style={[styles.addMain, narrow && styles.natural]}>
            <AddHeroesPanel flash={flash} onAdded={onHeroesAdded} onBuild={setBuildIds} />
          </View>
          <View style={[styles.addSide, narrow && styles.natural]}>
            <RecentlyAddedPanel />
          </View>
        </Bento.Row>
      ) : null}

      {sub === 'enrich' ? (
        <EnrichTab
          data={data}
          actions={actions}
          controls={controls}
          onBuildNext={buildNextPending}
        />
      ) : null}

      {sub === 'generate' ? (
        <GenerateTab
          spend={data.spend}
          statsPending={data.statsPending}
          portraitsPending={data.portraitsPending}
          batchSize={batchSize}
          setBatchSize={setBatchSize}
          narrow={narrow}
          stats={{ starting: loadingStats, running: !!statsIds, onStart: generateStats }}
          portraits={{
            starting: loadingPortraits,
            running: !!portraitIds,
            onStart: generatePortraits,
          }}
        />
      ) : null}

      {/* Signals — the events pipeline. A read first and a control second: the
          control it offers is a veto, and a veto nobody can see is not one. */}
      {sub === 'signals' ? <SignalsPanel narrow={narrow} /> : null}

      {/* Activity — what is scheduled, what you just did, and what came of it. */}
      {sub === 'activity' ? (
        <>
          <Bento.Row narrow={narrow} align="start">
            <Panel
              title="Scheduled crons"
              hint="Background jobs that fill the backlog for you."
              style={styles.flex1}
              action={
                <InfoTip text="These jobs run automatically on a schedule. A green dot means active; Stop pauses it (keeping its schedule), Start resumes it. Hover the ? on a job to see what it does." />
              }
            >
              <Loaded
                load={data.crons}
                what="the scheduled jobs"
                skeleton={<SkRows n={6} thumb={false} />}
              >
                {(crons) => (
                  <CronList
                    crons={crons}
                    busy={busy}
                    onToggle={actions.onToggleAnyCron}
                    onReschedule={actions.onRescheduleCron}
                  />
                )}
              </Loaded>
            </Panel>
            <View style={styles.flex1}>
              <ActivityLog log={data.log} clearLog={actions.clearLog} />
            </View>
          </Bento.Row>
          <RecentlyBuilt recentlyEnriched={data.recentlyEnriched} />
        </>
      ) : null}

      {sub === 'runs' ? (
        <Panel
          title="Run history"
          hint={
            data.runs.data
              ? `${data.runs.data.total.toLocaleString()} runs · cron + manual`
              : undefined
          }
          action={
            <InfoTip text="Every drain that has run — automatic crons and manual batches alike — newest first. Tap a row to see what it processed." />
          }
        >
          <RunHistory
            load={data.runs}
            narrow={narrow}
            fetching={data.runsFetching}
            onLoadMore={actions.onLoadMore}
          />
        </Panel>
      ) : null}

      {sub === 'spend' ? <SpendDomain spend={data.spend} narrow={narrow} /> : null}

      {statsIds ? (
        <StatsBoard
          heroIds={statsIds}
          flash={flash}
          onClose={() => {
            setStatsIds(null);
            onHeroesAdded();
          }}
        />
      ) : null}
      {portraitIds ? (
        <PortraitBoard
          heroIds={portraitIds}
          flash={flash}
          onClose={() => {
            setPortraitIds(null);
            onHeroesAdded();
          }}
        />
      ) : null}
    </Bento>
  );
}

const styles = StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  addMain: { flex: 1.7, minWidth: 0 },
  addSide: { flex: 1, minWidth: 0 },
  // Stacked on a phone, the two would share the height by ratio instead of each
  // being as tall as what is in it.
  natural: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
});
