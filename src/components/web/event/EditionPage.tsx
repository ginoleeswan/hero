// One year of an event: who everybody was looking up, what happened, everything that was
// announced, how big it was, and then the other years.
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS } from '../../../constants/colors';
import { whenItWas, windowLengthDays } from '../../../hooks/useEventDossier';
import { useClipsGone } from '../../../hooks/useClipsGone';
import { groupAnnouncements, type EventDossier } from '../../../lib/db/events.dossier';
import type { EventHub } from '../../../lib/db/events.editions';
import { leading, others } from '../../../lib/events/leads';
import { saidOf } from '../../../lib/events/words';
import { TrailerPlayer } from '../../film/FilmTrailer';
import { CallButton } from '../../landing/CallButton';
import { PaperSheet } from '../../ui/PaperSheet';
import { Text } from '../../ui/Text';
import { columnOf, More } from '../character/parts';
import { Announced, clipOf, Trailers } from './Clips';
import { HowBig } from './HowBig';
import { standing } from './Lit';
import { Fights, LookedUp } from './Moved';
import { Opening, said } from './Opening';
import { Shell } from './Shell';
import { OtherYears, yearOf } from './Years';

export function EditionPage({
  dossier,
  hub,
  edition,
  today,
  area,
}: {
  dossier: EventDossier;
  /** All of its years, once they are known. */
  hub: EventHub | null;
  edition: string;
  today: string;
  area: { width: number; height: number };
}) {
  const router = useRouter();
  const [playing, setPlaying] = useState<string | null>(null);
  const c = columnOf(area.width);
  const { wide } = c;
  const { event, surges, revealed, collisions } = dossier;
  const tint = event.accent ?? COLORS.orange;
  const groups = useMemo(() => leading(groupAnnouncements(dossier.announcements), surges), [dossier.announcements, surges]); // prettier-ignore
  const trailers = useMemo(() => others(dossier.trailers, groups), [dossier.trailers, groups]);
  const pictures = useMemo(() => new Map(dossier.trailers.flatMap((t) => (t.backdropUrl ? [[t.titleId, t.backdropUrl]] : []))), [dossier.trailers]); // prettier-ignore
  const what = saidOf({
    recap: event.recap,
    faces: standing(surges).slice(0, 3),
    announcements: groups.length,
  });
  // Only when somebody has said when it was. What we worked out ourselves is a day out as often as not.
  const days = event.statedPublished ? windowLengthDays(event.statedFrom, event.statedTo) : null;
  const when = [
    whenItWas(event),
    days && days > 1 && wide ? `${days} days` : null,
    event.venueCity,
  ].filter(Boolean);

  const go = {
    meet: (id: string) => router.push(`/character/${encodeURIComponent(id)}`),
    film: (id: string) => router.push(`/title/${encodeURIComponent(id)}`),
    fight: (a: string, b: string) => router.push(`/compare/${encodeURIComponent(a)}/${encodeURIComponent(b)}`), // prettier-ignore
    year: (slug: string, e?: string) => router.push(e ? `/event/${slug}/${e}` : `/event/${slug}`),
  };
  const clips = useMemo(() => groups.flatMap((g) => clipOf(g.thumbnailUrl) ?? []), [groups]);
  const gone = useClipsGone(clips);
  const lead = groups.find((g) => !gone.has(clipOf(g.thumbnailUrl) ?? ''));
  const plays = lead ? clipOf(lead.thumbnailUrl) : (trailers[0]?.videoKey ?? null);
  const any = groups.length > 0 || trailers.length > 0 || surges.length > 0;
  const rest = hub && hub.editions.length > 1;
  return (
    <Shell>
      <Opening
        slug={event.slug}
        headline={event.headline}
        tint={tint}
        year={yearOf(edition)}
        who={surges}
        area={area}
        c={c}
        onMeet={go.meet}
      >
        <Text style={[said.when, wide && said.whenWide]}>{when.join('  ·  ')}</Text>
        {what ? <Text style={[said.what, wide && said.whatWide]}>{what}</Text> : null}
        <View style={said.go}>
          {plays ? (
            <CallButton
              label={
                lead
                  ? wide && lead.titleName.length < 25
                    ? `Watch ${lead.titleName}`
                    : 'Watch a clip'
                  : 'Watch a trailer'
              }
              icon="play"
              role="button"
              onPress={() => setPlaying(plays)}
            />
          ) : null}
          <CallButton
            label={rest ? `All ${hub.editions.length} years` : 'Every year'}
            quiet
            onPress={() => go.year(event.slug)}
          />
        </View>
      </Opening>
      {any ? (
        <PaperSheet foot style={[styles.sheet, wide && styles.sheetWide]}>
          <Announced
            groups={groups}
            pictures={pictures}
            gone={gone}
            c={c}
            first
            onPlay={setPlaying}
            onOpen={go.film}
          />
          <LookedUp surges={surges} c={c} first={groups.length === 0} onMeet={go.meet} />
          <Fights revealed={revealed} surges={surges} c={c} first={false} onFight={go.fight} />
          <Trailers
            trailers={trailers}
            c={c}
            first={groups.length === 0 && surges.length === 0}
            onPlay={setPlaying}
            onOpen={go.film}
          />
        </PaperSheet>
      ) : null}
      <View style={[styles.dark, wide && styles.darkWide, !any && styles.next]}>
        <HowBig event={event} collisions={collisions} tint={tint} c={c} onEdition={go.year} />
      </View>
      <PaperSheet foot style={[styles.sheet, wide && styles.sheetWide]}>
        {hub ? (
          <OtherYears
            hub={hub}
            edition={edition}
            c={c}
            first
            today={today}
            onOpen={(e) => go.year(event.slug, e)}
          />
        ) : (
          <View style={styles.waiting} />
        )}
        <View style={[styles.all, { paddingHorizontal: c.edge }]}>
          <More label="Every event" onPress={() => router.push('/event')} />
        </View>
      </PaperSheet>
      {playing ? (
        <TrailerPlayer trailerKey={playing} open onClose={() => setPlaying(null)} />
      ) : null}
    </Shell>
  );
}

const styles = StyleSheet.create({
  sheet: { paddingTop: 34, paddingBottom: 48 },
  sheetWide: { paddingTop: 60, paddingBottom: 80 },
  dark: { paddingTop: 44, paddingBottom: 48 },
  darkWide: { paddingTop: 72, paddingBottom: 76 },
  next: { paddingTop: 12 },
  waiting: { height: 230 },
  all: { marginTop: 22 },
});
