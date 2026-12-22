// Build › Spend — what Google has billed for the AI jobs: this month against the
// limit, day by day, and by service.
import { View, StyleSheet } from 'react-native';
import { Text } from '../../../ui/Text';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../../../constants/colors';
import { CC } from '../format';
import { RADIUS } from '../../../../constants/tokens';
import { DISPLAY, LABEL } from '../../../../design/type';
import { type GeminiSpend } from '../../../../lib/db/catalogHealth';
import { Bento } from '../Bento';
import { Panel } from '../Panel';
import { SkBarList, SkBars, SkLine } from '../skeletons';
import { EmptyState, Loaded, type Load } from '../ui';
import { BudgetBar } from './pipelines/GenerateTab';

const money = (n: number, cur?: string) =>
  cur && cur !== 'USD' ? `${n.toFixed(2)} ${cur}` : `$${n.toFixed(2)}`;

const shortDay = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });

function DailyBars({ days, cur }: { days: { day: string; cost: number }[]; cur?: string }) {
  const max = Math.max(...days.map((d) => d.cost));
  const top = days.find((d) => d.cost === max);
  return (
    <>
      <View style={s.bars}>
        {days.map((d) => (
          <View
            key={d.day}
            style={[s.bar, { height: `${max > 0 ? Math.round((d.cost / max) * 100) : 0}%` }]}
            accessibilityLabel={`${shortDay(d.day)}: ${money(d.cost, cur)}`}
          />
        ))}
      </View>
      <View style={s.axis}>
        <Text style={s.note}>{shortDay(days[0].day)}</Text>
        {top && max > 0 ? (
          <Text style={s.note}>
            highest {money(max, cur)} on {shortDay(top.day)}
          </Text>
        ) : null}
        <Text style={s.note}>{shortDay(days[days.length - 1].day)}</Text>
      </View>
    </>
  );
}

export function SpendDomain({ spend, narrow }: { spend: Load<GeminiSpend>; narrow: boolean }) {
  const d = spend.data;
  if (d && !d.available) {
    return (
      <Panel title="AI spend">
        <View style={s.empty}>
          <Ionicons name="cloud-offline-outline" size={26} color={CC.muted} />
          <Text style={s.emptyText}>{d.reason ?? 'Spend data not available yet.'}</Text>
          <Text style={s.emptySub}>
            Enable the BigQuery billing export on the billing account; data appears ~24h later.
          </Text>
        </View>
      </Panel>
    );
  }
  return (
    <>
      <Bento.Row narrow={narrow}>
        <Panel title="This month" hint="Google Cloud billing, Gemini included" style={s.flex1}>
          <Loaded load={spend} what="the AI spend" skeleton={<SkLine w={140} h={40} />}>
            {(v) => (
              <View style={s.month}>
                <Text style={s.big}>{money(v.monthToDate ?? 0, v.currency)}</Text>
                {/* The limit is in dollars, so it only means something next to dollars. */}
                {!v.currency || v.currency === 'USD' ? (
                  <BudgetBar spent={v.monthToDate ?? 0} />
                ) : null}
                <Text style={s.note}>
                  {money(v.total28 ?? 0, v.currency)} over the last 28 days
                </Text>
              </View>
            )}
          </Loaded>
        </Panel>
        <Panel title="Day by day" hint="Last 28 days" style={s.flex2}>
          <Loaded load={spend} what="the daily spend" skeleton={<SkBars n={28} height={130} />}>
            {(v) =>
              v.days?.length ? (
                <DailyBars days={v.days} cur={v.currency} />
              ) : (
                <EmptyState text="No spend recorded in the last 28 days." />
              )
            }
          </Loaded>
        </Panel>
      </Bento.Row>
      <Panel title="By service" hint="Where it went">
        <Loaded load={spend} what="the spend by service" skeleton={<SkBarList n={4} />}>
          {(v) => {
            const services = (v.byService ?? []).slice(0, 6);
            const most = Math.max(...services.map((x) => x.cost), 0.01);
            return services.length === 0 ? (
              <EmptyState text="No services billed yet." />
            ) : (
              <View style={s.services}>
                {services.map((x) => (
                  <View key={x.service} style={s.service}>
                    <View style={s.serviceHead}>
                      <Text style={s.serviceName} numberOfLines={1}>
                        {x.service}
                      </Text>
                      <Text style={s.serviceCost}>{money(x.cost, v.currency)}</Text>
                    </View>
                    <View style={s.track}>
                      <View style={[s.fill, { width: `${Math.round((x.cost / most) * 100)}%` }]} />
                    </View>
                  </View>
                ))}
              </View>
            );
          }}
        </Loaded>
      </Panel>
    </>
  );
}

const s = StyleSheet.create({
  flex1: { flex: 1 },
  flex2: { flex: 2 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  emptyText: { ...LABEL.md, color: COLORS.navy, textAlign: 'center' },
  emptySub: { ...LABEL.regular, color: CC.muted, textAlign: 'center', maxWidth: 360 },
  month: { gap: 10 },
  big: { ...DISPLAY.lg, color: COLORS.black, fontVariant: ['tabular-nums'] },
  note: { ...LABEL.regular, color: CC.muted },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 130 },
  bar: { flex: 1, minHeight: 2, borderRadius: RADIUS.xs, backgroundColor: COLORS.green },
  axis: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 8 },
  services: { gap: 14 },
  service: { gap: 6 },
  serviceHead: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  serviceName: { flex: 1, ...LABEL.md, color: COLORS.black },
  serviceCost: { ...LABEL.md, color: COLORS.navy, fontVariant: ['tabular-nums'] },
  track: { height: 8, borderRadius: RADIUS.xs, backgroundColor: '#efe6d6', overflow: 'hidden' },
  fill: { height: 8, borderRadius: RADIUS.xs, backgroundColor: COLORS.green },
});
