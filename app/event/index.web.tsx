// All of the events. What is on it is src/components/web/event/EventsPage.
import { useState } from 'react';
import { SURFACE } from '../../src/constants/colors';
import { EventsPage } from '../../src/components/web/event/EventsPage';
import { SeoHead } from '../../src/components/web/SeoHead';
import { useEventIndex } from '../../src/hooks/useEventDossier';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { useStageArea } from '../../src/hooks/useStageArea';
import { dayHere } from '../../src/lib/events/schedule';

export default function EventIndexPageWeb() {
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  const { index } = useEventIndex();
  const area = useStageArea();
  const [today] = useState(() => dayHere(new Date()));
  return (
    <>
      <SeoHead
        title="Comic conventions and showcases: what’s next, and what happened | Mythique"
        description="When and where the next comic conventions and game showcases are, and what was announced at every one of them, year by year."
        path="/event"
      />
      <EventsPage index={index} today={today} area={area} />
    </>
  );
}
