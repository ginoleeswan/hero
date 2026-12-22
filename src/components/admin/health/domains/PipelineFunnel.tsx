// The enrichment funnel — one row per stage. Each bar shows how far a stage has
// processed the heroes *eligible* for it (the prior stage's output), so a stage
// reads as "done" once nothing actionable remains — even though most heroes never
// reach it (no Wikidata/TMDB data). Each has an optional "Run all" drain.
import { View, StyleSheet } from 'react-native';
import { Text } from '../../../ui/Text';
import { COLORS } from '../../../../constants/colors';
import { paperInk, CC } from '../format';
import { InfoTip } from '../InfoTip';
import { Button } from '../ui';
import { pctOf, type Stage } from './pipelineHelpers';

function FunnelStage({
  s,
  n,
  busy,
  bottleneck,
}: {
  s: Stage;
  n: number;
  busy: string | null;
  bottleneck: boolean;
}) {
  const pct = pctOf(s.reached, s.eligible);
  const running = !!s.run && busy === s.run.busyKey;
  return (
    <View style={styles.row}>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{n}</Text>
      </View>
      <View style={styles.body}>
        <View style={styles.head}>
          <Text style={styles.name} numberOfLines={1}>
            {s.name}
          </Text>
          <InfoTip text={s.tip} size={13} />
          {bottleneck ? <Text style={styles.bottleneck}>bottleneck</Text> : null}
          <Text style={styles.count}>
            {s.reached.toLocaleString()}
            <Text style={styles.countDim}> / {s.eligible.toLocaleString()}</Text>
          </Text>
        </View>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${pct}%` }, bottleneck && styles.fillWarn]} />
        </View>
        <View style={styles.foot}>
          <Text style={styles.meta}>
            <Text style={styles.metaStrong}>{`${pct}% ${s.eligibleLabel}`}</Text>
            {s.auto
              ? '  ·  auto · runs on a schedule'
              : `  ·  ${s.pending > 0 ? `${s.pending.toLocaleString()} pending` : 'clear'}`}
            {(s.notes ?? []).map((note, i) => (
              <Text
                key={i}
                style={[styles.stuck, { color: paperInk(note.tone) }]}
              >{`  ·  ${note.label}`}</Text>
            ))}
          </Text>
          {s.run ? (
            <Button
              label="Run all"
              icon="play"
              tone="ghost"
              size="sm"
              loading={running}
              disabled={!!busy || s.pending === 0}
              onPress={s.run.onPress}
              accessibilityLabel={`Run ${s.name} over the backlog`}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

export function PipelineFunnel({
  stages,
  busy,
  bottleneckKey,
}: {
  stages: Stage[];
  busy: string | null;
  bottleneckKey?: string;
}) {
  return (
    <View style={styles.funnel}>
      {stages.map((s, i) => (
        <FunnelStage key={s.key} s={s} n={i + 1} busy={busy} bottleneck={s.key === bottleneckKey} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  funnel: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  badge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginTop: 1,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: 'Nunito_700Bold', fontSize: 11, color: '#fff' },
  body: { flex: 1, minWidth: 0, gap: 5 },
  // Wraps on a phone, where the figures drop below the stage's name.
  head: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6 },
  name: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, color: COLORS.black, flexShrink: 1 },
  bottleneck: {
    flexShrink: 0,
    fontFamily: 'Nunito_700Bold',
    fontSize: 9.5,
    color: COLORS.red,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    backgroundColor: COLORS.red + '15',
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 1,
    overflow: 'hidden',
  },
  count: {
    flexShrink: 0,
    marginLeft: 'auto',
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    color: COLORS.navy,
    fontVariant: ['tabular-nums'],
  },
  countDim: { fontFamily: 'Nunito_400Regular', color: CC.muted },
  track: { height: 7, borderRadius: 4, backgroundColor: '#efe6d6', overflow: 'hidden' },
  fill: { height: 7, borderRadius: 4, backgroundColor: COLORS.orange },
  fillWarn: { backgroundColor: COLORS.red },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 22 },
  meta: { flex: 1, fontFamily: 'Nunito_400Regular', fontSize: 11.5, color: CC.muted },
  metaStrong: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11.5,
    color: COLORS.navy,
    fontVariant: ['tabular-nums'],
  },
  stuck: { fontFamily: 'Nunito_700Bold', fontSize: 11.5 },
});
