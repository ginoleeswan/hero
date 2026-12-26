// How big it was: how much its own page was read, day by day, with the days it was on lit up. Any
// day can be pointed at. What it says when nobody is pointing is the busiest one.
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import type { EventCollision, EventDossierEvent } from '../../../lib/db/events.dossier';
import { lightOf } from '../../../lib/debate/light';
import { daysOf, lineThrough, placed, under } from '../../../lib/events/curve';
import { rankWords, timesOf } from '../../../lib/events/words';
import { Text } from '../../ui/Text';
import { More, Section, type Column } from '../character/parts';
import { Where } from './Where';

/** A week and a half of nothing much, for it to stand out from, and no more of that than there is of it. */
const around = ({ viewsDaily: all, statedFrom, spikeRatio, peak }: EventDossierEvent) => {
  const from = all.findIndex((d) => d.date >= (statedFrom ?? ''));
  const days = from > 10 ? all.slice(from - 10) : all;
  // What it is many times more than: the same as what the number beside it is.
  return { days, usual: spikeRatio && peak ? peak / spikeRatio : null };
};

const after = (iso: string) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }); // prettier-ignore

function Chart({
  event,
  tint,
  w,
  h,
}: {
  event: EventDossierEvent;
  tint: string;
  w: number;
  h: number;
}) {
  const { days, usual: normal } = useMemo(() => around(event), [event]);
  const [light] = lightOf(tint);
  const points = useMemo(() => placed(days, w, h, 58), [days, w, h]);
  // An evening in Los Angeles is already the day after by the clock that these are counted by.
  const one =
    event.statedFrom !== null && event.statedFrom === (event.statedTo ?? event.statedFrom);
  const on = daysOf(days, event.statedFrom, one ? after(event.statedFrom!) : event.statedTo);
  const busiest = days.reduce((best, d, i) => (d.views > days[best].views ? i : best), 0);
  const [at, setAt] = useState<number | null>(null);
  const it = at ?? busiest;
  const [x, y] = points[it];
  const step = w / Math.max(1, days.length - 1);
  const usual = normal ? h - (normal / days[busiest].views) * (h - 58) : null;
  const more = normal ? days[it].views / normal : null;
  const said = more && more >= 1.5 ? `${timesOf(more)} a normal day` : 'About a normal day';
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const i = Math.round((e.clientX - box.left) / step);
    setAt(Math.max(0, Math.min(days.length - 1, i)));
  };
  // Never off the side of the screen.
  const wide = 170;
  const left = Math.max(0, Math.min(w - wide, x - wide / 2));
  const ends = on ? [points[on[0]][0] - step / 2, points[on[1]][0] + step / 2] : null;
  return (
    <View
      role="img"
      aria-label={`Read about the most on ${day(days[busiest].date)}: ${days[busiest].views.toLocaleString('en-GB')} times, ${normal ? `where ${Math.round(normal).toLocaleString('en-GB')} is normal` : 'in one day'}.`}
      style={{ width: w, height: h + 30 }}
    >
      <svg
        width={w}
        height={h}
        style={{ position: 'absolute', overflow: 'visible', touchAction: 'pan-y' }}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={() => setAt(null)}
      >
        <defs>
          <linearGradient id="days" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={light} stopOpacity={0.72} />
            <stop offset="1" stopColor={light} stopOpacity={0.06} />
          </linearGradient>
          <clipPath id="during">
            {ends ? <rect x={ends[0]} y={-10} width={ends[1] - ends[0]} height={h + 10} /> : null}
          </clipPath>
        </defs>
        <rect width={w} height={h} fill="transparent" />
        <path d={under(points, h)} fill={COLORS.beige} opacity={0.07} />
        <path d={under(points, h)} fill="url(#days)" clipPath="url(#during)" />
        {usual ? (
          <line
            x1={0}
            x2={w}
            y1={usual}
            y2={usual}
            stroke={COLORS.beige}
            strokeOpacity={0.24}
            strokeDasharray="2 6"
          />
        ) : null}
        <path
          d={lineThrough(points)}
          fill="none"
          stroke={COLORS.beige}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <line x1={x} x2={x} y1={y} y2={h} stroke={COLORS.beige} strokeOpacity={0.34} />
        <circle cx={x} cy={y} r={6} fill={COLORS.beige} />
      </svg>
      <View pointerEvents="none" style={[styles.tip, { left, width: wide, top: y - 56 }]}>
        <Text style={styles.many}>{said}</Text>
        <Text style={styles.day}>{day(days[it].date)}</Text>
      </View>
      <View style={[styles.axis, { top: h + 8 }]} pointerEvents="none">
        <Text style={styles.day}>{day(days[0].date)}</Text>
        <Text style={styles.day}>{day(days[days.length - 1].date)}</Text>
      </View>
    </View>
  );
}

function Fact({ big, small }: { big: string; small: string }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.big}>{big}</Text>
      <Text style={styles.label}>{small}</Text>
    </View>
  );
}

export function HowBig({
  event,
  collisions,
  tint,
  c,
  onEdition,
}: {
  event: EventDossierEvent;
  collisions: EventCollision[];
  tint: string;
  c: Column;
  onEdition: (slug: string, edition: string) => void;
}) {
  const { wide, column } = c;
  const charted = event.viewsDaily.length > 4;
  const rank = rankWords(event.editionRank, event.editionTotal);
  const facts = [
    // Without a chart, the number that is at the top of it.
    event.spikeRatio && !charted && { big: timesOf(event.spikeRatio), small: 'more looked up than on a normal day' }, // prettier-ignore
    rank && { big: rank, small: 'by how much it was looked up' },
    event.attendance && {
      big: event.attendance.toLocaleString('en-GB'),
      small: event.attendanceNote
        ? `people go, ${event.attendanceNote}`
        : 'people go in a normal year',
    },
  ].filter((f): f is { big: string; small: string } => !!f);
  const place = event.venueCity !== null && event.venueLat !== null;
  const left = wide && place ? column - 342 - 56 : column;
  if (!charted && facts.length === 0 && !place) return null;
  return (
    <Section title="How big it was" c={c} dark first>
      <View style={[wide && styles.both, { paddingHorizontal: c.edge }]}>
        <View style={wide && styles.left}>
          {charted ? <Chart event={event} tint={tint} w={left} h={wide ? 280 : 210} /> : null}
          <View style={[styles.facts, wide && styles.factsWide]}>
            {facts.map((f) => (
              <Fact key={f.small} {...f} />
            ))}
          </View>
          {collisions.map((o) => (
            <More
              key={o.slug}
              dark
              label={`${o.headline} ${o.editionSlug.slice(0, 4)} was on at the same time`}
              onPress={() => onEdition(o.slug, o.editionSlug)}
            />
          ))}
          <Text style={styles.source}>
            {charted
              ? 'Counted from how often its Wikipedia page was read each day. The lit part is ' +
                (event.statedPublished ? 'when it was on.' : 'roughly when it was on.')
              : 'Counted from how often its Wikipedia page was read each day.'}
          </Text>
        </View>
        {place ? (
          <View style={wide ? styles.right : styles.below}>
            <Where event={event} tint={tint} size={wide ? 300 : 230} />
          </View>
        ) : null}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  both: { flexDirection: 'row', gap: 56, alignItems: 'center' },
  left: { flex: 1 },
  right: { width: 342 },
  below: { marginTop: 34 },
  tip: { position: 'absolute', alignItems: 'center' },
  many: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 24, color: COLORS.beige },
  axis: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  day: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 18, color: INK_TEXT.muted },
  facts: { marginTop: 30, marginBottom: 14, flexDirection: 'row', flexWrap: 'wrap', rowGap: 22 },
  factsWide: { marginTop: 44 },
  fact: { flexGrow: 1, flexBasis: 160, paddingRight: 18 },
  big: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 30, color: COLORS.beige },
  label: {
    marginTop: 2,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13.5,
    lineHeight: 19,
    color: INK_TEXT.muted,
  },
  source: {
    marginTop: 10,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 19,
    color: INK_TEXT.muted,
  },
});
