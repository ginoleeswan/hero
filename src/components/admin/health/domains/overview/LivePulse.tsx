// The top of the Overview: how many people are here now, how many came today,
// and the last four weeks as a line. Real people lead; whoever else was there
// (can't tell, you, bots) is named underneath in small type, so the big number
// can be believed.
import { useCallback, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../../../ui/Text';
import { COLORS } from '../../../../../constants/colors';
import { DISPLAY, LABEL } from '../../../../../design/type';
import type { TrafficOverview } from '../../../../../lib/db/traffic';
import { CC } from '../../format';
import { othersText } from '../audience/who';
import { pctDelta } from '../traffic/TrafficKpi';
import { Sparkline } from './Sparkline';

// Inject the pulse keyframes once (RNW's animationKeyframes doesn't compile
// reliably here — the house pattern is a real <style> tag, see web/PulseTicker).
const PULSE_ID = 'cc-live-pulse-kf';
function ensurePulseKeyframes() {
  if (typeof document === 'undefined' || document.getElementById(PULSE_ID)) return;
  const el = document.createElement('style');
  el.id = PULSE_ID;
  el.textContent =
    '@keyframes ccLivePulse { 0% { transform: scale(1); opacity: 0.55; } 70% { transform: scale(2.6); opacity: 0; } 100% { opacity: 0; } }';
  document.head.appendChild(el);
}

function LiveDot({ on }: { on: boolean }) {
  ensurePulseKeyframes();
  // Apply the CSS animation straight to the DOM node (house pattern, see
  // PulseTicker). Putting `animation` in a StyleSheet trips RNW's style
  // validation ("Invalid style property of animation") at module load.
  const animate = useCallback((node: View | null) => {
    const el = node as unknown as HTMLElement | null;
    // Without it the ring rests at the dot's own size: a plain steady dot.
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (el && !still) el.style.animation = 'ccLivePulse 1.8s ease-out infinite';
  }, []);
  return (
    <View style={s.dotWrap}>
      <View style={[s.dot, !on && s.dotIdle]} />
      {on ? <View ref={animate} style={s.ring} /> : null}
    </View>
  );
}

/** One number with its words. `value` null draws a placeholder. */
function Figure({
  value,
  label,
  others,
  lead,
}: {
  value: string | null;
  label: string;
  others?: string;
  lead?: ReactNode;
}) {
  return (
    <View style={s.figure}>
      <View style={s.valueRow}>
        {lead}
        {value === null ? <View style={s.pending} /> : <Text style={s.value}>{value}</Text>}
      </View>
      <Text style={s.label}>{label}</Text>
      <Text style={s.others} numberOfLines={1}>
        {others || ' '}
      </Text>
    </View>
  );
}

const people = (n: number | null) => (n === 1 ? 'person' : 'people');

export function LivePulse({
  traffic,
  failed,
  narrow,
  onOpen,
}: {
  /** Null until the traffic figures land. */
  traffic: TrafficOverview | null;
  failed: boolean;
  narrow: boolean;
  onOpen: () => void;
}) {
  // Null until the database can tell people apart; then these are all visitors.
  const who = traffic?.who ?? null;
  const known = !traffic || !!who;
  const now = traffic ? (who ? who.now.people : traffic.activeNow) : null;
  const today = traffic ? (who ? who.today.people : traffic.today.visitors) : null;
  const total = traffic ? (who ? who.people : traffic.totals.visitors) : null;
  const delta = traffic
    ? who
      ? pctDelta(who.people, who.prevPeople)
      : pctDelta(traffic.totals.visitors, traffic.prev.visitors)
    : null;
  const show = (n: number | null) => (n === null ? (failed ? '—' : null) : n.toLocaleString());
  const also = (text: string) => (text ? `also ${text}` : undefined);
  const series = traffic?.series ?? [];

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={
        now === null
          ? 'Traffic'
          : `${now} ${people(now)} here now, ${today} today. Open the traffic page`
      }
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
        s.band,
        narrow && s.bandNarrow,
        hovered && s.bandHover,
      ]}
    >
      <View style={s.figures}>
        <Figure
          value={show(now)}
          label={known ? `${people(now)} here now` : 'visitors here now'}
          others={who ? also(othersText(who.now)) : undefined}
          lead={<LiveDot on={(now ?? 0) > 0} />}
        />
        <View style={s.divider} />
        <Figure
          value={show(today)}
          label={known ? `${people(today)} today` : 'visitors today'}
          others={who ? also(othersText(who.today)) : undefined}
        />
        {narrow ? null : <View style={s.divider} />}
      </View>
      <View style={s.month}>
        <Figure
          value={show(total)}
          label={`${known ? people(total) : 'visitors'} in ${traffic?.rangeDays ?? 28} days`}
          others={delta === null ? undefined : `${delta >= 0 ? 'up' : 'down'} ${Math.abs(delta)}%`}
        />
        <View style={s.line}>
          {series.length > 1 ? (
            <Sparkline
              values={series.map((d) => (who ? (d.people ?? 0) : d.visitors))}
              color={COLORS.orange}
              grow
              height={64}
            />
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.5)" />
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  // On the ink, not on paper: this is the room's pulse, the cards are the work.
  band: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 28,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.26)',
    borderWidth: 1,
    borderColor: 'rgba(231,115,51,0.22)',
    boxShadow: CC.wellShadow,
  } as object,
  bandNarrow: { flexDirection: 'column', alignItems: 'stretch', gap: 14, paddingHorizontal: 16 },
  bandHover: { borderColor: 'rgba(231,115,51,0.5)' },
  figures: { flexDirection: 'row', alignItems: 'center', gap: 28 },
  month: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 20, minWidth: 0 },
  line: { flex: 1, height: 64, minWidth: 0 },
  divider: { width: 1, height: 52, backgroundColor: 'rgba(255,255,255,0.12)' },

  figure: { minWidth: 112 },
  valueRow: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 42 },
  value: { ...DISPLAY.md, fontSize: 34, lineHeight: 42, color: '#fff' },
  label: { ...LABEL.md, color: '#fff' },
  others: { ...LABEL.regular, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.7)' },
  // A number on its way, on the dark band where the paper skeleton tint glares.
  pending: { width: 40, height: 24, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.14)' },

  dotWrap: { width: 12, height: 12, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 999, backgroundColor: COLORS.green, zIndex: 1 },
  dotIdle: { backgroundColor: 'rgba(255,255,255,0.35)' },
  ring: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: COLORS.green,
  },
});
