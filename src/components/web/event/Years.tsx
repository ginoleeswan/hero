// The years of an event, as a wall of posters: which year it was across the top of each, and
// whoever everybody was looking up while it was on along the bottom.
import { Pressable, StyleSheet, View } from 'react-native';
import { ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import { lightOfEvent } from '../../../constants/eventBrands';
import { whenItWas } from '../../../hooks/useEventDossier';
import type { EventEditionSummary, EventHub } from '../../../lib/db/events.editions';
import { saidOf } from '../../../lib/events/words';
import { Text } from '../../ui/Text';
import { Rail, Section, type Column } from '../character/parts';
import { Poster, POSTERS } from './Poster';
import { turnTo } from './turn';

export const yearOf = (editionSlug: string) => editionSlug.slice(0, 4);

/** How many of them there are to a row, and how much of a gap there is between them. */
export const wallOf = ({ width, column }: Column) => {
  const [n, gap] = width >= 1100 ? [4, 26] : width >= 700 ? [3, 24] : [2, 14];
  return { n, gap, w: Math.floor((column - gap * (n - 1)) / n) };
};
/** How high a poster is for how wide it is. */
export const TALL = 1.27;

/** What there is to know about one before it is opened: only if it is out of the ordinary. */
function flagOf(hub: EventHub, e: EventEditionSummary, today: string): string | null {
  if (hub.isLive && e.statedFrom && e.statedFrom <= today && (e.statedTo ?? '') >= today) return 'On now'; // prettier-ignore
  if (hub.editions.length > 2 && e.spikeRatio !== null && e.spikeRatio === hub.bestSpike) return 'The biggest year'; // prettier-ignore
  return null;
}

function Year({
  hub,
  e,
  w,
  short = false,
  twice,
  nth,
  eager,
  today,
  onOpen,
}: {
  hub: EventHub;
  e: EventEditionSummary;
  w: number;
  /** Only which one it is. */
  short?: boolean;
  /** Whether there was another one the same year. */
  twice: boolean;
  nth: number;
  eager?: boolean;
  today: string;
  onOpen: () => void;
}) {
  const year = yearOf(e.editionSlug);
  const said = short ? null : saidOf(e);
  const flag = flagOf(hub, e, today);
  return (
    <Pressable
      role="link"
      aria-label={`${hub.headline} ${year}`}
      onPress={(p) => turnTo(`${hub.slug}/${year}`, p.currentTarget as unknown as EventTarget, onOpen)} // prettier-ignore
      style={({ pressed }) => [{ width: w }, styles.card, pressed && styles.pressed]}
    >
      <Poster
        slug={hub.slug}
        name={hub.headline}
        tint={lightOfEvent(hub.slug, hub.accent)}
        who={e.faces}
        year={year}
        nth={nth}
        month={
          twice
            ? whenItWas(e)
                ?.replace(/ \d{4}$/, '')
                .replace(/^.*\d /, '')
            : undefined
        }
        w={w}
        h={Math.round(w * TALL)}
        eager={eager}
      />
      {flag ? <Text style={styles.flag}>{flag}</Text> : null}
      {said ? (
        <Text style={[styles.said, !flag && styles.top]} numberOfLines={w < 200 ? 5 : undefined}>
          {said}
        </Text>
      ) : null}
      <Text style={[styles.small, !said && !flag && styles.top]}>{whenItWas(e)}</Text>
    </Pressable>
  );
}

const twiceIn = (hub: EventHub, e: EventEditionSummary) =>
  hub.editions.filter((o) => yearOf(o.editionSlug) === yearOf(e.editionSlug)).length > 1;

export function Years({
  hub,
  c,
  today,
  onOpen,
}: {
  hub: EventHub;
  c: Column;
  today: string;
  onOpen: (edition: string) => void;
}) {
  const { w, n, gap } = wallOf(c);
  return (
    <View
      style={[styles.wall, { paddingHorizontal: c.edge, columnGap: gap, rowGap: c.wide ? 44 : 30 }]}
    >
      <style>{POSTERS}</style>
      {hub.editions.map((e, i) => (
        <Year
          key={e.editionSlug}
          hub={hub}
          e={e}
          w={w}
          twice={twiceIn(hub, e)}
          nth={i}
          eager={i < n}
          today={today}
          onOpen={() => onOpen(e.editionSlug)}
        />
      ))}
    </View>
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
  return (
    <Section title={`More from ${hub.headline}`} c={c} first={first}>
      <style>{POSTERS}</style>
      <Rail c={c} gap={c.wide ? 22 : 14}>
        {rest.map((e, i) => (
          <Year
            key={e.editionSlug}
            hub={hub}
            e={e}
            w={c.wide ? 214 : 160}
            short
            twice={twiceIn(hub, e)}
            nth={i}
            today={today}
            onOpen={() => onOpen(e.editionSlug)}
          />
        ))}
      </Rail>
    </Section>
  );
}

const styles = StyleSheet.create({
  wall: { flexDirection: 'row', flexWrap: 'wrap' },
  card: { transitionProperty: 'transform', transitionDuration: '200ms' } as object,
  pressed: { transform: [{ scale: 0.98 }] },
  top: { marginTop: 14 },
  flag: {
    marginTop: 12,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13.5,
    lineHeight: 19,
    color: ORANGE_INK,
  },
  said: {
    marginTop: 2,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 22,
    color: PAPER_TEXT.primary,
  },
  small: {
    marginTop: 5,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: PAPER_TEXT.muted,
  },
});
