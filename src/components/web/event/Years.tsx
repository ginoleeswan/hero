// The years of an event, each of them something to look at and open and not a line in a list.
import { Pressable, StyleSheet, View } from 'react-native';
import { COLORS, ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import { whenItWas } from '../../../hooks/useEventDossier';
import type { EventEditionSummary, EventHub } from '../../../lib/db/events.editions';
import { saidOf } from '../../../lib/events/words';
import { Text } from '../../ui/Text';
import { Rail, Section, type Column } from '../character/parts';
import { Lit, standing } from './Lit';

export const yearOf = (editionSlug: string) => editionSlug.slice(0, 4);

type Hover = { pressed: boolean; hovered?: boolean };
const lift = ({ pressed, hovered }: Hover) => [
  styles.card,
  hovered && styles.over,
  pressed && styles.pressed,
];

/** What there is to know about one before it is opened: only if it is out of the ordinary. */
function flagOf(hub: EventHub, e: EventEditionSummary, today: string): string | null {
  if (hub.isLive && e.statedFrom && e.statedFrom <= today && (e.statedTo ?? '') >= today) return 'On now'; // prettier-ignore
  if (hub.editions.length > 2 && e.spikeRatio !== null && e.spikeRatio === hub.bestSpike) return 'The biggest year'; // prettier-ignore
  return null;
}

export function Year({
  hub,
  e,
  w,
  h,
  big = false,
  row = false,
  short = false,
  today,
  onOpen,
}: {
  hub: EventHub;
  e: EventEditionSummary;
  w: number;
  h: number;
  big?: boolean;
  /** With what there is to say beside it, on a phone. */
  row?: boolean;
  /** Only which one it is. */
  short?: boolean;
  today: string;
  onOpen: () => void;
}) {
  const year = yearOf(e.editionSlug);
  const said = short ? null : saidOf(e);
  const flag = flagOf(hub, e, today);
  const plain = standing(e.faces).length === 0;
  return (
    <Pressable
      role="link"
      aria-label={`${hub.headline} ${year}`}
      onPress={onOpen}
      style={(s) => [row ? styles.row : { width: w }, ...lift(s)]}
    >
      <Lit
        slug={hub.slug}
        tint={hub.accent ?? COLORS.orange}
        who={e.faces}
        w={w}
        h={h}
        over={row ? 14 : big ? 30 : 22}
        year={year}
      />
      <View style={row ? styles.beside : null}>
        <View style={[styles.head, row && styles.headRow, plain && styles.alone]}>
          {plain ? null : (
            <Text style={[styles.year, big && styles.yearBig, row && styles.yearRow]}>{year}</Text>
          )}
          {flag ? <Text style={styles.flag}>{flag}</Text> : null}
        </View>
        {said ? (
          <Text style={[styles.said, big && styles.saidBig]} numberOfLines={row ? 4 : undefined}>
            {said}
          </Text>
        ) : null}
        <Text style={styles.small}>{whenItWas(e)}</Text>
      </View>
    </Pressable>
  );
}

/** At the end of one of them, all of the others. */
export function OtherYears({
  hub,
  edition,
  c,
  first,
  today,
  onOpen,
}: {
  hub: EventHub;
  edition: string;
  c: Column;
  first: boolean;
  today: string;
  onOpen: (edition: string) => void;
}) {
  const rest = hub.editions.filter((e) => e.editionSlug !== edition);
  if (rest.length === 0) return null;
  const w = c.wide ? 264 : 190;
  return (
    <Section title={`More from ${hub.headline}`} c={c} first={first}>
      <Rail c={c} gap={c.wide ? 24 : 14}>
        {rest.map((e) => (
          <Year
            key={e.editionSlug}
            hub={hub}
            e={e}
            w={w}
            h={Math.round(w * 0.62)}
            short
            today={today}
            onOpen={() => onOpen(e.editionSlug)}
          />
        ))}
      </Rail>
    </Section>
  );
}

const styles = StyleSheet.create({
  card: { transitionProperty: 'transform', transitionDuration: '260ms' } as object,
  over: { transform: [{ translateY: -4 }] },
  pressed: { transform: [{ scale: 0.98 }] },
  row: { width: '100%', flexDirection: 'row', gap: 16 },
  beside: { flex: 1, paddingTop: 12 },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginTop: 12 },
  headRow: { marginTop: 0, flexWrap: 'wrap', columnGap: 10 },
  alone: { marginTop: 10 },
  year: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 30, color: PAPER_TEXT.primary },
  yearBig: { fontSize: 38, lineHeight: 48 },
  yearRow: { fontSize: 23, lineHeight: 28 },
  flag: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13.5, lineHeight: 19, color: ORANGE_INK },
  said: {
    marginTop: 3,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 22,
    color: PAPER_TEXT.primary,
  },
  saidBig: { marginTop: 4, fontSize: 18, lineHeight: 27 },
  small: {
    marginTop: 5,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: PAPER_TEXT.muted,
  },
});
