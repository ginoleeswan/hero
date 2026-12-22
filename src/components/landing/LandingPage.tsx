// The landing page: what this is, everything there is to do in it, and somewhere to start. It
// opens on everybody, says how much there is, and then each thing is shown by being the thing:
// who knows who, a page out of the encyclopedia, a fight to settle, today's packet to open, a
// wall of paintings. Dark for the stage, paper for reading, and dark again to finish. Whoever
// you name is with you all the way down. Web only: the app opens on Explore.
import { useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, SURFACE } from '../../constants/colors';
import { useBackAgain } from '../../hooks/useBackAgain';
import { useCircle } from '../../hooks/useCircle';
import { useCoverStar } from '../../hooks/useCoverStar';
import { useStageArea } from '../../hooks/useStageArea';
import { fitLine } from '../../lib/game/fit';
import { circleOf, type Person } from '../../lib/landing/circles';
import { fightOf } from '../../lib/landing/fights';
import { withViewTransition } from '../../lib/viewTransition';
import { Text } from '../ui/Text';
import { PageEndCap } from '../web/PageEndCap';
import { TOPBAR_HEIGHT } from '../web/TopBar';
import { Connections } from './Connections';
import { Counts } from './Counts';
import { Crowd } from './Crowd';
import { Features } from './Features';
import { LandingFight } from './LandingFight';
import { LandingPacket } from './LandingPacket';
import { LandingYou } from './LandingYou';
import { Ribbon } from './Ribbon';
import { Wall } from './Wall';

const NOBODY: never[] = [];
/** In the middle until they say who: he has somebody of every kind around him. */
const BATMAN: Person = { id: '69', name: 'Batman', world: 'DC Comics', real: 'Bruce Wayne', art: null }; // prettier-ignore
const MOST = 1184;
const PLAY = 'A universe you can play with.';

export function LandingPage() {
  const router = useRouter();
  const { width, height, ready } = useStageArea();
  const back = useBackAgain();
  const mine = useCoverStar(null, NOBODY, false);
  const { star } = mine;
  const first = useMemo(
    (): Person =>
      star
        ? { id: star.id, name: star.name, world: '', art: star.portrait_url ?? star.image_url ?? null } // prettier-ignore
        : BATMAN,
    [star],
  );
  const around = useCircle(first, ready);
  const known = useRef<View>(null);
  const fight = useRef<View>(null);
  const still = useReducedMotion();
  const go = (path: string) =>
    withViewTransition(() => router.push(path as Parameters<typeof router.push>[0]));
  const meet = ({ id }: { id: string }) => go(`/character/${id}`);
  const down = (to: typeof fight) =>
    // RNW renders View as a DOM element at runtime.
    (to.current as unknown as HTMLElement | null)?.scrollIntoView({
      behavior: still ? 'auto' : 'smooth',
    });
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
  const head = Math.floor(fitLine(PLAY, column, 52));

  return (
    <View style={styles.page}>
      <Crowd
        width={width}
        height={height}
        top={TOPBAR_HEIGHT}
        measured={ready}
        back={back}
        onMeet={(who) => {
          name(data?.people.get(who.id) ?? { ...who, world: '', art: null });
          down(known);
        }}
        onExplore={() => go('/explore')}
        onFight={() => down(fight)}
        onPlay={() => go('/play')}
        onMore={() => down(known)}
      />
      {ready ? (
        <>
          <View style={styles.counts}>
            <Counts width={width} />
          </View>
          <Ribbon width={width} />
          <View style={[styles.paper, styles.first, { paddingHorizontal: edge }]}>
            <View style={styles.head}>
              <Text
                role="heading"
                aria-level={2}
                style={[styles.title, { fontSize: head, lineHeight: Math.ceil(head * 1.22) }]}
              >
                More than a wiki.{'\n'}
                {PLAY}
              </Text>
            </View>
            <View ref={known} style={styles.over}>
              <Connections
                width={column}
                around={around}
                chosen={star !== null || around.from !== null}
                onName={name}
                onMeet={meet}
              />
            </View>
            <Features width={column} onGo={go} />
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
          <LandingPacket width={width} back={back} onPlay={() => go('/play')} />
          <View style={[styles.paper, styles.wall, { paddingHorizontal: edge }]}>
            <Wall width={column} edge={edge} onMeet={meet} onAll={() => go('/explore')} />
          </View>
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
  counts: { alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 48 },
  paper: { backgroundColor: COLORS.beige },
  /** Up under the ribbon, which is stuck over the join. */
  first: { marginTop: -24, paddingTop: 88, paddingBottom: 72, gap: 20 },
  wall: { paddingTop: 64, paddingBottom: 72 },
  head: { marginBottom: 12 },
  title: { fontFamily: 'Flame-Regular', color: COLORS.navy },
  /** The names that match can hang over the start of the next one. */
  over: { zIndex: 1, scrollMarginTop: 72 } as object,
  dark: { paddingTop: 24 },
});
