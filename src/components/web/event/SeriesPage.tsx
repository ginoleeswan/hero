// An event: what it is, when it is on next, and every year of it there has been.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { formatWindow } from '../../../hooks/useEventDossier';
import type { EventHub } from '../../../lib/db/events.editions';
import { comingUp, untilWords } from '../../../lib/events/schedule';
import { CallButton } from '../../landing/CallButton';
import { PaperSheet } from '../../ui/PaperSheet';
import { Text } from '../../ui/Text';
import { columnOf, More, Section } from '../character/parts';
import { Opening, said } from './Opening';
import { Shell } from './Shell';
import { Years, yearOf } from './Years';

/** It is all of its years, so it is nobody from any one of them: there is the crowd. */
const NOBODY: never[] = [];
const noone = () => {};

export function SeriesPage({
  slug,
  hub,
  today,
  area,
}: {
  slug: string;
  /** Nothing yet, and then what it is called is there without the rest of it. */
  hub: EventHub | null;
  today: string;
  area: { width: number; height: number };
}) {
  const router = useRouter();
  const c = columnOf(area.width);
  const { wide } = c;
  const editions = hub?.editions ?? [];
  const next = useMemo(() => comingUp(today).find((e) => e.slug === slug), [slug, today]);
  const [latest] = editions;
  const live = hub?.isLive && latest;
  const years = editions.map((e) => +yearOf(e.editionSlug));
  const [from, to] = [Math.min(...years), Math.max(...years)];

  const open = (e: string) => router.push(`/event/${slug}/${e}`);
  return (
    <Shell>
      <Opening
        slug={slug}
        headline={hub?.headline}
        accent={hub?.accent}
        who={NOBODY}
        area={area}
        c={c}
        eyebrow={live ? 'On now' : null}
        onMeet={noone}
      >
        {next && !live ? (
          <Text style={[said.when, wide && said.whenWide]}>
            {`Next: ${formatWindow(next.from, next.to)}, ${next.city}  ·  ${untilWords(next.from, next.to, today)}`}
          </Text>
        ) : null}
        {hub?.blurb ? <Text style={[said.what, wide && said.whatWide]}>{hub.blurb}</Text> : null}
        {latest ? (
          <View style={said.go}>
            <CallButton
              label={live ? 'See what’s happening' : `See ${yearOf(latest.editionSlug)}`}
              onPress={() => open(latest.editionSlug)}
            />
            <CallButton label="Every event" quiet onPress={() => router.push('/event')} />
          </View>
        ) : null}
      </Opening>
      <PaperSheet
        foot={!!hub}
        style={[styles.sheet, wide && styles.sheetWide, !hub && styles.rest]}
      >
        {hub && latest ? (
          <Section
            title={from === to ? 'The one so far' : `Every year, ${from} to ${to}`}
            c={c}
            first
          >
            <Years hub={hub} c={c} today={today} onOpen={open} />
          </Section>
        ) : null}
        {hub ? (
          <View style={[styles.all, { paddingHorizontal: c.edge }]}>
            <More label="Every event" onPress={() => router.push('/event')} />
          </View>
        ) : null}
      </PaperSheet>
    </Shell>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingTop: 34, paddingBottom: 48 },
  sheetWide: { paddingTop: 60, paddingBottom: 80 },
  rest: { minHeight: '70lvh' } as object,
  all: { marginTop: 32 },
});
