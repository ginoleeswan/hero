// One year of an event: /event/d23/2026. What is on it is
// src/components/web/event/EditionPage.
import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SURFACE } from '../../../src/constants/colors';
import { EditionPage } from '../../../src/components/web/event/EditionPage';
import { Nothing, Waiting } from '../../../src/components/web/event/Shell';
import { SeoHead } from '../../../src/components/web/SeoHead';
import { useEventEdition, useEventHub } from '../../../src/hooks/useEventEditions';
import { useScreenChrome } from '../../../src/hooks/useScreenChrome';
import { useStageArea } from '../../../src/hooks/useStageArea';
import { dayHere } from '../../../src/lib/events/schedule';

export default function EventEditionPageWeb() {
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  const router = useRouter();
  const { slug, edition } = useLocalSearchParams<{ slug: string; edition: string }>();
  const { dossier, notFound, failed, retry } = useEventEdition(slug, edition);
  const { hub } = useEventHub(slug);
  const area = useStageArea();
  const [today] = useState(() => dayHere(new Date()));
  const name = dossier ? `${dossier.event.headline} ${edition.slice(0, 4)}` : null;
  return (
    <>
      <SeoHead
        title={`${name ? `${name}: everything announced` : 'Event'} | Mythique`}
        description={
          dossier?.event.recap ??
          (name
            ? `What was announced at ${name}, and who everybody looked up.`
            : 'Events on Mythique.')
        }
        path={`/event/${slug}/${edition}`}
      />
      {dossier ? (
        <EditionPage
          key={`${slug}/${edition}`}
          dossier={dossier}
          hub={hub}
          edition={edition}
          today={today}
          area={area}
        />
      ) : notFound ? (
        <Nothing
          title="Not a year we have"
          said="It may not have been held, or it was before we started keeping track."
          label="See the years we do have"
          onPress={() => router.push(`/event/${encodeURIComponent(slug)}`)}
        />
      ) : failed ? (
        <Nothing
          title="That didn’t load"
          said="It is still there. It is probably the connection."
          label="Try again"
          role="button"
          onPress={retry}
        />
      ) : (
        <Waiting height={area.height} />
      )}
    </>
  );
}
