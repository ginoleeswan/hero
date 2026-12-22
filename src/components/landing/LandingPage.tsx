// The landing page: five scenes, one idea in each, and every one of them is the real thing
// rather than a picture of it: everybody, your favourite and who they know, two of them to
// settle a fight, one in disguise in today's packet, and you. All of it is one dark stage, lit
// from behind, and only the colour of the light changes. Whoever you name is with you all the
// way down. Web only: the app opens on Explore.
import { useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { SURFACE } from '../../constants/colors';
import { useBackAgain } from '../../hooks/useBackAgain';
import { useCircle } from '../../hooks/useCircle';
import { useCoverStar } from '../../hooks/useCoverStar';
import { useStageArea } from '../../hooks/useStageArea';
import { circleOf, type Person } from '../../lib/landing/circles';
import { fightOf } from '../../lib/landing/fights';
import { withViewTransition } from '../../lib/viewTransition';
import { PageEndCap } from '../web/PageEndCap';
import { TOPBAR_HEIGHT } from '../web/TopBar';
import { Crowd } from './Crowd';
import { Favourite } from './Favourite';
import { LandingFight } from './LandingFight';
import { LandingPacket } from './LandingPacket';
import { LandingYou } from './LandingYou';
import { onstage } from './YourHero';

const NOBODY: never[] = [];
/** On the stage until they say who: he has somebody of every kind around him. */
const THOR: Person = { id: '659', name: 'Thor', world: 'Marvel', art: null };

export function LandingPage() {
  const router = useRouter();
  const { width, height, ready } = useStageArea();
  const back = useBackAgain();
  const mine = useCoverStar(null, NOBODY, false);
  const { star } = mine;
  const first = useMemo((): Person => (star ? { ...onstage(star), world: '', art: onstage(star).art ?? null } : THOR), [star]); // prettier-ignore
  const around = useCircle(first, ready);
  const favourite = useRef<View>(null);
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
          down(favourite);
        }}
        onExplore={() => go('/explore')}
        onFight={() => down(fight)}
        onPlay={() => go('/play')}
        onMore={() => down(favourite)}
      />
      <View ref={favourite} style={[styles.over, width >= 768 && width < 900 && styles.under]}>
        {ready ? (
          <Favourite
            width={width}
            height={height}
            around={around}
            chosen={star !== null || around.from !== null}
            onName={name}
            onMeet={meet}
          />
        ) : null}
      </View>
      <View ref={fight}>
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
          <LandingYou width={width} height={height} mine={mine} onJoin={() => go('/signup')} />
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
  /** On a tablet the name is the first thing in it, and the bar stays where it is. */
  under: { scrollMarginTop: 48 } as object,
});
