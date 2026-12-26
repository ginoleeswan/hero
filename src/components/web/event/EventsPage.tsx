// All of the events: what is coming up and where, then what happened at the last few of them,
// then every one of them by the time of year it is on.
import { useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PAPER_TEXT } from '../../../constants/colors';
import { formatWindow, whenItWas } from '../../../hooks/useEventDossier';
import { useInViewOnce } from '../../../hooks/useInViewOnce';
import { useRecentEvents, type RecentEvent } from '../../../hooks/useRecentEvents';
import type { EventIndex, EventIndexEntry } from '../../../lib/db/events.dossier';
import { comingUp } from '../../../lib/events/schedule';
import { saidOf } from '../../../lib/events/words';
import { lightOfEvent } from '../../../constants/eventBrands';
import { INK } from '../../landing/light';
import { PaperSheet } from '../../ui/PaperSheet';
import { Text } from '../../ui/Text';
import { columnOf, Rail, Section, type Column } from '../character/parts';
import { PageEndCap } from '../PageEndCap';
import { Hall } from './Hall';
import { Poster, POSTERS } from './Poster';
import { Sign } from './Sign';
import { SIGN, turnTo } from './turn';
import { World, type Next } from './World';
import { TALL, wallOf, yearOf } from './Years';

/** How many of the last few there are. Under a pointer they are in a row, and under a thumb a rail. */
const LAST = 4;

function Happened({
  it: { slug, headline, accent, edition },
  nth,
  w,
  onOpen,
}: {
  it: RecentEvent;
  nth: number;
  w: number;
  onOpen: () => void;
}) {
  const said = saidOf(edition);
  const year = yearOf(edition.editionSlug);
  return (
    <Pressable
      role="link"
      aria-label={`${headline} ${year}`}
      onPress={(p) => turnTo(`${slug}/${year}`, p.currentTarget as unknown as EventTarget, onOpen)}
      style={({ pressed }) => [{ width: w }, styles.card, pressed && styles.pressed]}
    >
      <Poster
        slug={slug}
        name={headline}
        tint={lightOfEvent(slug, accent)}
        who={edition.faces}
        nth={nth}
        w={w}
        h={Math.round(w * TALL)}
      />
      <Text style={styles.name}>{`${headline} ${year}`}</Text>
      {said ? <Text style={styles.said}>{said}</Text> : null}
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
  const { n, gap, w } = wallOf(c);
  const row = n === LAST;
  if (!loading && recent.length === 0) return null;
  const them = recent
    .slice(0, row ? LAST : 6)
    .map((it, i) => (
      <Happened
        key={it.slug}
        it={it}
        nth={i}
        w={row ? w : 248}
        onOpen={() => onOpen(it.slug, it.edition.editionSlug)}
      />
    ));
  return (
    <View ref={ref}>
      <Section title="What you missed" c={c} first>
        {them.length === 0 ? (
          <View style={{ height: row ? 560 : 520 }} />
        ) : row ? (
          <View style={[styles.row, { paddingHorizontal: c.edge, gap }]}>{them}</View>
        ) : (
          <Rail c={c} gap={16}>
            {them}
          </Rail>
        )}
      </Section>
    </View>
  );
}

/** Every one of them: its own mark, lit in its own colour, and when there is another one. */
function Tile({
  e,
  next,
  w,
  h,
  onOpen,
}: {
  e: EventIndexEntry;
  next?: Next;
  w: number;
  h: number;
  onOpen: () => void;
}) {
  return (
    <Pressable
      role="link"
      onPress={(p) => turnTo(e.slug, p.currentTarget as unknown as EventTarget, onOpen)}
      style={({ pressed }) => [{ width: w }, styles.card, pressed && styles.pressed]}
    >
      <View style={[styles.tile, { height: h }]} aria-hidden>
        <Hall
          w={w}
          h={h}
          tint={lightOfEvent(e.slug, e.accent)}
          reach={[0.8, 1.05]}
          round={16}
          dim={0.62}
        />
        <div className="tile-sign" style={{ position: 'relative' }} {...{ [SIGN]: '' }}>
          <Sign
            slug={e.slug}
            name={e.headline}
            area={w * h * 0.2}
            maxW={w * 0.76}
            maxH={h * 0.62}
          />
        </div>
      </View>
      <Text style={styles.title}>{e.headline}</Text>
      <Text style={styles.small}>
        {next
          ? `Next: ${formatWindow(next.from, next.to)}`
          : e.firstYear === e.lastYear
            ? `In ${e.lastYear}`
            : `${e.editions} times, ${e.firstYear} to ${e.lastYear}`}
      </Text>
    </Pressable>
  );
}
const TILES =
  '@media (hover:hover) and (prefers-reduced-motion:no-preference){' +
  '.tile-sign{transition:transform 360ms cubic-bezier(.2,.8,.2,1)}' +
  '[role=link]:hover .tile-sign{transform:scale(1.05)}}';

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
      return it ? [{ ...e, headline: it.headline, accent: lightOfEvent(e.slug, it.accent) }] : [];
    });
  }, [events, today]);
  // Twenty of them are four whole rows of five, or ten of two.
  const [across, between] = area.width >= 1000 ? [5, 20] : area.width >= 700 ? [4, 18] : [2, 14];
  const w = Math.floor((c.column - between * (across - 1)) / across);
  const tile = { w, h: Math.round(w * 0.64), gap: between };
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
      <style>{POSTERS + TILES}</style>
      {coming.length > 0 ? (
        <World coming={coming} today={today} area={area} c={c} onOpen={open} />
      ) : (
        <View style={{ height: Math.max(620, area.height - 36) }} />
      )}
      {events.length > 0 ? (
        <PaperSheet foot style={[styles.sheet, wide && styles.sheetWide]}>
          <WhatYouMissed events={events} today={today} c={c} onOpen={open} />
          <Section title="Every event, January to December" c={c}>
            <View
              style={[
                styles.wall,
                { paddingHorizontal: c.edge, columnGap: tile.gap, rowGap: wide ? 30 : 22 },
              ]}
            >
              {year.map(({ e }) => (
                <Tile
                  key={e.slug}
                  e={e}
                  next={next(e.slug)}
                  w={tile.w}
                  h={tile.h}
                  onOpen={() => open(e.slug)}
                />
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
  row: { flexDirection: 'row' },
  wall: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { alignItems: 'center', justifyContent: 'center' },
  card: { transitionProperty: 'transform', transitionDuration: '200ms' } as object,
  pressed: { transform: [{ scale: 0.98 }] },
  name: {
    marginTop: 16,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 24,
    color: PAPER_TEXT.primary,
  },
  title: {
    marginTop: 10,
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
  small: {
    marginTop: 4,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: PAPER_TEXT.muted,
  },
});
