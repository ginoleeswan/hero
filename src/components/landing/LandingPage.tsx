// The landing page: what this is, everything there is to do in it, and somewhere to start. It
// opens on everybody, says how much there is, and then each thing is shown by being the thing:
// who knows who, a page out of the encyclopedia, a fight to settle, today's packet to open, a
// wall of paintings. Dark for the stage, paper for reading, and dark again to finish. Whoever
// you name is with you all the way down. Web only: the app opens on Explore.
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SURFACE } from '../../constants/colors';
import { useBackAgain } from '../../hooks/useBackAgain';
import { useCircle } from '../../hooks/useCircle';
import { useCoverStar } from '../../hooks/useCoverStar';
import { useStageArea } from '../../hooks/useStageArea';
import { todayKey } from '../../lib/bootSignal';
import { circleOf, type Person } from '../../lib/landing/circles';
import { fightOf } from '../../lib/landing/fights';
import { leadFor } from '../../lib/landing/leads';
import { withViewTransition } from '../../lib/viewTransition';
import { PAPER_SHEET_FOOT, PAPER_SHEET_RADIUS, PaperSheet } from '../ui/PaperSheet';
import { PageEndCap } from '../web/PageEndCap';
import { TOPBAR_HEIGHT } from '../web/TopBar';
import { Connections } from './Connections';
import { LandingFight } from './LandingFight';
import { LandingPacket } from './LandingPacket';
import { LandingYou } from './LandingYou';
import { Pitch } from './Pitch';
import { Rally } from './Rally';
import { Ribbon, RIBBON } from './Ribbon';
import { Story } from './Story';

const NOBODY: never[] = [];
const MOST = 1184;

export function LandingPage() {
  const router = useRouter();
  const { width, height, ready } = useStageArea();
  const back = useBackAgain();
  // Once, so that nobody changes in the middle of it at midnight. `?lead=batman` is to look at one.
  const [lead] = useState(
    () =>
    leadFor(todayKey(new Date()), typeof window === 'undefined' ? null : new URLSearchParams(window.location?.search).get('lead')), // prettier-ignore
  );
  const mine = useCoverStar(null, NOBODY, false);
  const { star } = mine;
  const first = useMemo(
    (): Person =>
      star
        ? { id: star.id, name: star.name, world: '', art: star.portrait_url ?? star.image_url ?? null } // prettier-ignore
        : lead.next,
    [star, lead],
  );
  const around = useCircle(first, ready);
  const known = useRef<View>(null);
  const fight = useRef<View>(null);
  const go = (path: string) =>
    withViewTransition(() => router.push(path as Parameters<typeof router.push>[0]));
  const meet = ({ id }: { id: string }) => go(`/character/${id}`);
  /** Past all of the story in one go, which nobody wants to see at that speed. */
  const jump = (to: typeof fight) =>
    withViewTransition(() =>
      // RNW renders View as a DOM element at runtime.
      (to.current as unknown as HTMLElement | null)?.scrollIntoView({ behavior: 'instant' }),
    );
  /** From here on the page is about them. */
  const name = (who: Person) => {
    around.start(who);
    mine.choose({ id: who.id, name: who.name, portrait_url: who.art });
  };

  const { data } = around;
  const own = useMemo(() => {
    if (!star || !data) return null;
    const against = circleOf(data, star.id)?.groups.find((g) => g.side === 'against');
    return fightOf(star.id, against?.ties.map((t) => t.who.id) ?? []);
  }, [star, data]);

  const gutter = width >= 1200 ? 48 : width >= 768 ? 40 : 20;
  const column = Math.min(MOST, width - gutter * 2);
  const edge = (width - column) / 2;

  return (
    <View style={styles.page}>
      <Story
        lead={lead}
        width={width}
        height={height}
        top={TOPBAR_HEIGHT}
        measured={ready}
        back={back}
        onMeet={(who) => {
          name(data?.people.get(who.id) ?? { ...who, world: '', art: null });
          jump(known);
        }}
        onOpen={go}
        onExplore={() => go('/explore')}
        onFight={() => jump(fight)}
        onPlay={() => go('/play')}
        onFind={() => jump(known)}
      />
      {ready ? (
        <>
          <Ribbon width={width} />
          {/* It starts behind the ribbon, which is stuck across where the dark ends. */}
          <View style={[styles.paper, { marginTop: -RIBBON[width >= 768 ? 'wide' : 'small'] / 2 }]}>
            <View ref={known} style={styles.over}>
              <Connections
                width={column}
                edge={edge}
                around={around}
                chosen={star !== null || around.from !== null}
                onName={name}
                onMeet={meet}
              />
            </View>
            <Pitch width={width} />
          </View>
        </>
      ) : null}
      <View ref={fight} style={styles.dark}>
        <LandingFight
          width={width}
          height={height}
          measured={ready}
          own={own}
          onMeet={meet}
          onArena={() => go('/versus')}
        />
      </View>
      {ready ? (
        <>
          <View style={styles.under}>
            <Rally width={width} onGo={go} />
          </View>
          <PaperSheet foot>
            <LandingPacket width={width} back={back} onPlay={() => go('/play')} />
          </PaperSheet>
          <View style={{ paddingHorizontal: edge }}>
            <LandingYou width={column} edge={edge} mine={mine} onJoin={() => go('/signup')} />
          </View>
        </>
      ) : null}
      <PageEndCap sheetFoot={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: SURFACE.ink },
  /** The names that match can hang over the start of the next one. */
  over: { zIndex: 1 },
  dark: { paddingTop: 48 },
  paper: { backgroundColor: SURFACE.paper, ...PAPER_SHEET_FOOT },
  under: { paddingBottom: PAPER_SHEET_RADIUS },
});
