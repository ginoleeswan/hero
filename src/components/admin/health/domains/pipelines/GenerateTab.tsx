// Build › Generate — the two paid AI jobs, under the month's budget they share.
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../../../ui/Text';
import { COLORS } from '../../../../../constants/colors';
import { RADIUS } from '../../../../../constants/tokens';
import { DISPLAY, LABEL } from '../../../../../design/type';
import type { GeminiSpend } from '../../../../../lib/db/catalogHealth';
import { Bento } from '../../Bento';
import {
  CC,
  estCost,
  GEMINI_MONTHLY_BUDGET,
  PORTRAIT_COST_PER_ITEM,
  STATS_COST_PER_ITEM,
} from '../../format';
import { InfoTip } from '../../InfoTip';
import { Panel } from '../../Panel';
import { SkLine } from '../../skeletons';
import { Button, Loaded, PillGroup, type Load } from '../../ui';

const BATCH_OPTIONS = [10, 25, 50].map((n) => ({ label: String(n), value: n }));

/** Month-to-date spend, or null while it is unknown. */
export const monthSpend = (spend: GeminiSpend | undefined): number | null =>
  spend?.available ? (spend.monthToDate ?? 0) : null;

export function BudgetBar({ spent }: { spent: number }) {
  const pct = Math.min(100, Math.round((spent / GEMINI_MONTHLY_BUDGET) * 100));
  const over = spent >= GEMINI_MONTHLY_BUDGET;
  return (
    <View style={s.budget}>
      <View style={s.track}>
        <View style={[s.fill, { width: `${pct}%` }, over && s.fillOver]} />
      </View>
      <Text style={[s.budgetText, over && s.over]}>
        ${spent.toFixed(2)} of ${GEMINI_MONTHLY_BUDGET} used{over ? ' — generation is paused' : ''}
      </Text>
    </View>
  );
}

function JobPanel({
  title,
  hint,
  icon,
  what,
  pending,
  costEach,
  batchSize,
  over,
  starting,
  running,
  onStart,
}: {
  title: string;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
  what: string;
  pending: Load<number>;
  costEach: number;
  batchSize: number;
  over: boolean;
  /** Finding the next batch. */
  starting: boolean;
  /** Its board is open. */
  running: boolean;
  onStart: () => void;
}) {
  return (
    <Panel title={title} hint={hint} style={s.job}>
      <Loaded
        load={pending}
        what={what}
        skeleton={
          <View style={s.jobLoading}>
            <SkLine w={110} h={32} />
            <SkLine w={170} h={12} />
          </View>
        }
      >
        {(n) => {
          const batch = Math.min(batchSize, n);
          return (
            <>
              <Text style={s.count}>{n.toLocaleString()}</Text>
              <Text style={s.countLabel}>
                {n === 0 ? 'waiting — every hero is done' : 'heroes waiting'}
              </Text>
              {n > 0 ? (
                <View style={s.action}>
                  <Button
                    label={over ? 'Over budget' : `Generate ${batch}`}
                    icon={over ? 'lock-closed' : icon}
                    tone="primary"
                    loading={starting}
                    disabled={over || running}
                    onPress={onStart}
                  />
                  {over ? null : (
                    <Text style={s.cost}>about {estCost(batch, costEach)} for this batch</Text>
                  )}
                </View>
              ) : null}
            </>
          );
        }}
      </Loaded>
    </Panel>
  );
}

export function GenerateTab({
  spend,
  statsPending,
  portraitsPending,
  batchSize,
  setBatchSize,
  narrow,
  stats,
  portraits,
}: {
  spend: Load<GeminiSpend>;
  statsPending: Load<number>;
  portraitsPending: Load<number>;
  batchSize: number;
  setBatchSize: (n: number) => void;
  narrow: boolean;
  stats: { starting: boolean; running: boolean; onStart: () => void };
  portraits: { starting: boolean; running: boolean; onStart: () => void };
}) {
  const over = (monthSpend(spend.data) ?? 0) >= GEMINI_MONTHLY_BUDGET;
  return (
    <>
      <Panel
        title="AI budget this month"
        hint="Both jobs use Gemini and cost money, so they stop at the monthly limit"
        action={
          <InfoTip text="The number is how many heroes one press of Generate works through. Costs are estimates; the billing figure is what counts against the limit." />
        }
      >
        <View style={s.budgetRow}>
          <View style={s.budgetCol}>
            <Loaded load={spend} what="the AI spend" skeleton={<SkLine w="100%" h={12} />}>
              {(d) =>
                d.available ? (
                  <BudgetBar spent={d.monthToDate ?? 0} />
                ) : (
                  <Text style={s.budgetText}>
                    Spend figures aren’t available, so the limit isn’t being checked.
                  </Text>
                )
              }
            </Loaded>
          </View>
          <View style={s.batch}>
            <Text style={s.budgetText}>Heroes per batch</Text>
            <PillGroup
              label="Heroes per batch"
              options={BATCH_OPTIONS}
              value={batchSize}
              onChange={setBatchSize}
            />
          </View>
        </View>
      </Panel>
      <Bento.Row narrow={narrow}>
        <JobPanel
          title="Powerstats"
          hint="The six stat dials, for heroes with ComicVine data but no stats"
          icon="sparkles"
          what="the powerstats queue"
          pending={statsPending}
          costEach={STATS_COST_PER_ITEM}
          batchSize={batchSize}
          over={over}
          {...stats}
        />
        <JobPanel
          title="AI portraits"
          hint="Painted portraits, for heroes without one"
          icon="color-palette"
          what="the portraits queue"
          pending={portraitsPending}
          costEach={PORTRAIT_COST_PER_ITEM}
          batchSize={batchSize}
          over={over}
          {...portraits}
        />
      </Bento.Row>
    </>
  );
}

const s = StyleSheet.create({
  budgetRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 20 },
  budgetCol: { flexGrow: 1, flexShrink: 1, flexBasis: 260 },
  budget: { gap: 8 },
  budgetText: { ...LABEL.regular, color: COLORS.navy },
  over: { color: COLORS.red },
  track: { height: 8, borderRadius: RADIUS.xs, backgroundColor: '#efe6d6', overflow: 'hidden' },
  fill: { height: 8, borderRadius: RADIUS.xs, backgroundColor: COLORS.green },
  fillOver: { backgroundColor: COLORS.red },
  batch: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  job: { flex: 1 },
  jobLoading: { gap: 10 },
  count: { ...DISPLAY.lg, color: COLORS.black, fontVariant: ['tabular-nums'] },
  countLabel: { ...LABEL.regular, color: CC.muted },
  action: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 16 },
  cost: { ...LABEL.regular, color: CC.muted },
});
