// An event, and every year of it: /event/d23. It is always this, whether or not it is on: the
// year that is on has an address of its own, and this has a way to it. What is on it is
// src/components/web/event/SeriesPage.
import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SURFACE } from '../../../src/constants/colors';
import { SeriesPage } from '../../../src/components/web/event/SeriesPage';
import { Nothing, Waiting } from '../../../src/components/web/event/Shell';
import { SeoHead } from '../../../src/components/web/SeoHead';
import { useEventHub } from '../../../src/hooks/useEventEditions';
import { useScreenChrome } from '../../../src/hooks/useScreenChrome';
import { useStageArea } from '../../../src/hooks/useStageArea';
import { dayHere } from '../../../src/lib/events/schedule';

export default function EventPageWeb() {
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { hub, notFound, failed, retry } = useEventHub(slug);
  const area = useStageArea();
  const [today] = useState(() => dayHere(new Date()));
  return (
    <>
      <SeoHead
        title={`${hub ? `${hub.headline}: when it’s on, and every year of it` : 'Event'} | Mythique`}
        description={
          hub
            ? `When ${hub.headline} is on next, and what was announced there, year by year.`
            : 'Events on Mythique.'
        }
        path={`/event/${slug}`}
      />
      {hub ? (
        <SeriesPage key={slug} hub={hub} today={today} area={area} />
      ) : notFound ? (
        <Nothing
          title="Not an event we follow"
          said="There are plenty that we do."
          label="See every event"
          onPress={() => router.push('/event')}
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
