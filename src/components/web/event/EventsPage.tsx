// All of the events: what is coming up and where, then what happened at the last few of them,
// then every one of them by the time of year it is on.
import { useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { formatWindow, whenItWas } from '../../../hooks/useEventDossier';
import { useInViewOnce } from '../../../hooks/useInViewOnce';
import { useRecentEvents, type RecentEvent } from '../../../hooks/useRecentEvents';
import type { EventIndex, EventIndexEntry } from '../../../lib/db/events.dossier';
import { comingUp } from '../../../lib/events/schedule';
import { saidOf } from '../../../lib/events/words';
import { brandForEvent, fitMark } from '../../../constants/eventBrands';
import { INK } from '../../landing/light';
import { PaperSheet } from '../../ui/PaperSheet';
import { Text } from '../../ui/Text';
import { columnOf, Section, type Column } from '../character/parts';
import { PageEndCap } from '../PageEndCap';
import { Lit, standing } from './Lit';
import { World, type Next } from './World';

const SEASONS = [
  ['January to March', [1, 2, 3]],
  ['April to June', [4, 5, 6]],
  ['July to September', [7, 8, 9]],
  ['October to December', [10, 11, 12]],
] as const;

const lift = ({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
  styles.card,
  hovered && styles.over,
  pressed && styles.pressed,
];

function Happened({
  it: { slug, headline, accent, edition },
  w,
  h,
  big = false,
  onOpen,
}: {
  it: RecentEvent;
  w: number;
  h: number;
  big?: boolean;
  onOpen: () => void;
}) {
  const said = saidOf(edition);
  return (
    <Pressable role="link" onPress={onOpen} style={(s) => [{ width: w }, ...lift(s)]}>
      <Lit
        slug={slug}
        tint={accent ?? COLORS.orange}
        who={edition.faces}
        w={w}
        h={h}
        over={big ? 30 : 22}
      />
      <Text style={[styles.name, big && styles.nameBig]}>
        {`${headline} ${edition.editionSlug.slice(0, 4)}`}
      </Text>
      {said ? <Text style={[styles.said, big && styles.saidBig]}>{said}</Text> : null}
      <Text style={styles.small}>{whenItWas(edition)}</Text>
    </Pressable>
  );
}

function WhatYouMissed({
  events,
  today,
  c,
  onOpen,
}: {
  events: EventIndexEntry[];
  today: string;
  c: Column;
  onOpen: (slug: string, edition: string) => void;
}) {
  const ref = useRef(null);
  const on = useInViewOnce(ref, { rootMargin: '0px 0px 600px 0px', threshold: 0 });
  const { recent, loading } = useRecentEvents(events, today, { most: 9, on });
  const { wide, column } = c;
  const gap = wide ? 28 : 16;
  // The ones with something to say, and somebody to show for it, before the ones without.
  const best = useMemo(() => {
    const worth = (r: RecentEvent) => (standing(r.edition.faces).length > 0 ? 2 : 0) + (r.edition.recap ? 1 : 0); // prettier-ignore
    return recent.map((r, i) => ({ r, i })).sort((a, b) => worth(b.r) - worth(a.r) || a.i - b.i).map(({ r }) => r); // prettier-ignore
  }, [recent]);
  const [lead, ...rest] = best;
  const small = wide ? (column - gap * 2) / 3 : column;
  if (!loading && !lead) return null;
  return (
    <View ref={ref}>
      <Section title="What you missed" c={c} first>
        {lead ? (
          <View
            style={[
              styles.grid,
              { paddingHorizontal: c.edge, columnGap: gap, rowGap: wide ? 40 : 30 },
            ]}
          >
            {[lead, ...rest].slice(0, 5).map((it, i) => {
              const big = i < (wide ? 2 : 1);
              const w = big ? (wide ? (column - gap) / 2 : column) : small;
              return (
                <Happened
                  key={it.slug}
                  it={it}
                  w={w}
                  h={Math.round(w * (big ? 0.6 : wide ? 0.62 : 0.52))}
                  big={big}
                  onOpen={() => onOpen(it.slug, it.edition.editionSlug)}
                />
              );
            })}
          </View>
        ) : (
          <View style={{ height: wide ? 900 : 1000 }} />
        )}
      </Section>
    </View>
  );
}

/** Its own mark, in its own colour, but with enough ink in it to be read on the beige. */
const inked = (hex: string) =>
  `#${[1, 3, 5].map((i, k) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.66 + [41, 60, 67][k] * 0.34).toString(16).padStart(2, '0')).join('')}`; // prettier-ignore

function Row({ e, next, onOpen }: { e: EventIndexEntry; next?: Next; onOpen: () => void }) {
  const brand = brandForEvent(e.slug);
  const mark = brand ? fitMark(brand, 84, 46) : null;
  return (
    <Pressable
      role="link"
      onPress={onOpen}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.row,
        hovered && styles.rowOver,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.mark} aria-hidden>
        {brand && mark ? (
          <brand.mark
            width={mark.width}
            height={mark.height}
            color={inked(e.accent ?? COLORS.orange)}
          />
        ) : null}
      </View>
      <View style={styles.what}>
        <Text style={styles.title}>{e.headline}</Text>
        <Text style={styles.small}>
          {next
            ? `Next: ${formatWindow(next.from, next.to)}`
            : e.firstYear === e.lastYear
              ? `In ${e.lastYear}`
              : `${e.editions} times, ${e.firstYear} to ${e.lastYear}`}
        </Text>
      </View>
    </Pressable>
  );
}

export function EventsPage({
  index,
  today,
  area,
}: {
  index: EventIndex | null;
  today: string;
  area: { width: number; height: number };
}) {
  const router = useRouter();
  const c = columnOf(area.width);
  const { wide } = c;
  const events = useMemo(() => index?.events ?? [], [index]);
  const coming = useMemo<Next[]>(() => {
    const by = new Map(events.map((e) => [e.slug, e]));
    return comingUp(today).flatMap((e) => {
      const it = by.get(e.slug);
      return it ? [{ ...e, headline: it.headline, accent: it.accent ?? COLORS.orange }] : [];
    });
  }, [events, today]);
  const next = (slug: string) => coming.find((e) => e.slug === slug);
  // By when it is on next, where that is known. Comiket is twice a year, and is not always in August.
  const year = events
    .map((e) => {
      const from = next(e.slug)?.from;
      const [month, day] = from ? [+from.slice(5, 7), +from.slice(8)] : [e.typicalMonth ?? 0, 32];
      return { e, month, day };
    })
    .sort((a, b) => a.month - b.month || a.day - b.day);
  const open = (slug: string, edition?: string) => router.push(edition ? `/event/${slug}/${edition}` : `/event/${slug}`); // prettier-ignore
  return (
    <View style={styles.page}>
      {coming.length > 0 ? (
        <World coming={coming} today={today} area={area} c={c} onOpen={open} />
      ) : (
        <View style={{ height: Math.max(620, area.height - 36) }} />
      )}
      {events.length > 0 ? (
        <PaperSheet foot style={[styles.sheet, wide && styles.sheetWide]}>
          <WhatYouMissed events={events} today={today} c={c} onOpen={open} />
          <Section title="Every event, by time of year" c={c}>
            <View style={[styles.year, wide && styles.yearWide, { paddingHorizontal: c.edge }]}>
              {SEASONS.map(([label, months]) => (
                <View key={label} style={wide && styles.season}>
                  <Text role="heading" aria-level={3} style={styles.months}>
                    {label}
                  </Text>
                  {year
                    .filter(({ month }) => (months as readonly number[]).includes(month))
                    .map(({ e }) => (
                      <Row key={e.slug} e={e} next={next(e.slug)} onOpen={() => open(e.slug)} />
                    ))}
                </View>
              ))}
            </View>
          </Section>
        </PaperSheet>
      ) : (
        <View style={styles.coming} />
      )}
      <PageEndCap sheetFoot={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', minHeight: '100lvh', backgroundColor: INK, overflowX: 'clip' } as object,
  sheet: { paddingTop: 34, paddingBottom: 56 },
  sheetWide: { paddingTop: 60, paddingBottom: 88 },
  coming: { minHeight: '100lvh' } as object,
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  year: { gap: 34 },
  yearWide: { flexDirection: 'row', gap: 32 },
  season: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 76,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(41,60,67,0.14)',
    transitionProperty: 'opacity',
    transitionDuration: '160ms',
  } as object,
  rowOver: { opacity: 0.68 },
  mark: { width: 84, alignItems: 'center' },
  what: { flex: 1 },
  months: {
    marginBottom: 12,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 21,
    color: PAPER_TEXT.muted,
  },
  card: { transitionProperty: 'transform', transitionDuration: '260ms' } as object,
  over: { transform: [{ translateY: -4 }] },
  pressed: { transform: [{ scale: 0.98 }] },
  name: {
    marginTop: 12,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 24,
    color: PAPER_TEXT.primary,
  },
  nameBig: { marginTop: 16, fontSize: 23, lineHeight: 30 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 15,
    lineHeight: 20,
    color: PAPER_TEXT.primary,
  },
  said: {
    marginTop: 4,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 22,
    color: PAPER_TEXT.primary,
  },
  saidBig: { fontSize: 18, lineHeight: 27 },
  small: {
    marginTop: 4,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: PAPER_TEXT.muted,
  },
});
