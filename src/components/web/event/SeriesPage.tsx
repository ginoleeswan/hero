// An event: what it is, when it is on next, and every year of it there has been.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS } from '../../../constants/colors';
import { formatWindow } from '../../../hooks/useEventDossier';
import type { EventHub } from '../../../lib/db/events.editions';
import { comingUp, untilWords } from '../../../lib/events/schedule';
import { CallButton } from '../../landing/CallButton';
import { PaperSheet } from '../../ui/PaperSheet';
import { Text } from '../../ui/Text';
import { columnOf, More, Section } from '../character/parts';
import type { Somebody } from './Lit';
import { Opening, said } from './Opening';
import { Shell } from './Shell';
import { Year, yearOf } from './Years';

export function SeriesPage({
  hub,
  today,
  area,
}: {
  hub: EventHub;
  today: string;
  area: { width: number; height: number };
}) {
  const router = useRouter();
  const c = columnOf(area.width);
  const { wide, column } = c;
  const { editions } = hub;
  // Somebody from each of the years, before anybody else from any of them.
  const who = useMemo(() => {
    const all = new Map<string, Somebody>();
    for (let i = 0; i < 3; i++) {
      for (const e of editions) if (e.faces[i]) all.set(e.faces[i].heroId, e.faces[i]);
    }
    return [...all.values()];
  }, [editions]);
  const next = useMemo(() => comingUp(today).find((e) => e.slug === hub.slug), [hub.slug, today]);
  const [latest] = editions;
  const live = hub.isLive && latest;
  const years = editions.map((e) => +yearOf(e.editionSlug));
  const [from, to] = [Math.min(...years), Math.max(...years)];

  const open = (e: string) => router.push(`/event/${hub.slug}/${e}`);
  const gap = wide ? 28 : 26;
  const third = (column - gap * 2) / 3;
  return (
    <Shell>
      <Opening
        slug={hub.slug}
        headline={hub.headline}
        tint={hub.accent ?? COLORS.orange}
        who={who}
        area={area}
        c={c}
        eyebrow={live ? 'On now' : null}
        onMeet={(id) => router.push(`/character/${encodeURIComponent(id)}`)}
      >
        {next && !live ? (
          <Text style={[said.when, wide && said.whenWide]}>
            {`Next: ${formatWindow(next.from, next.to)}, ${next.city}  ·  ${untilWords(next.from, next.to, today)}`}
          </Text>
        ) : null}
        {hub.blurb ? <Text style={[said.what, wide && said.whatWide]}>{hub.blurb}</Text> : null}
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
      <PaperSheet foot style={[styles.sheet, wide && styles.sheetWide]}>
        {latest ? (
          <Section
            title={from === to ? 'The one so far' : `Every year, ${from} to ${to}`}
            c={c}
            first
          >
            <View
              style={[
                styles.grid,
                { paddingHorizontal: c.edge, columnGap: gap, rowGap: wide ? 44 : 26 },
              ]}
            >
              {editions.map((e, i) => {
                const big = i < (wide ? 2 : 1);
                const w = wide ? (big ? (column - gap) / 2 : third) : big ? column : 128;
                return (
                  <Year
                    key={e.editionSlug}
                    hub={hub}
                    e={e}
                    w={w}
                    h={Math.round(w * (big ? 0.58 : wide ? 0.6 : 0.94))}
                    big={big}
                    row={!wide && !big}
                    today={today}
                    onOpen={() => open(e.editionSlug)}
                  />
                );
              })}
            </View>
          </Section>
        ) : null}
        <View style={[styles.all, { paddingHorizontal: c.edge }]}>
          <More label="Every event" onPress={() => router.push('/event')} />
        </View>
      </PaperSheet>
    </Shell>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingTop: 34, paddingBottom: 48 },
  sheetWide: { paddingTop: 60, paddingBottom: 80 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  all: { marginTop: 32 },
});
