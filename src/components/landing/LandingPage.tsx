// The landing page: four scenes, one idea in each, and every one of them is the real thing
// rather than a picture of it: everybody, two of them to settle a fight, one in disguise in
// today's packet, and you. All of it is one dark stage, lit from behind, and only the colour
// of the light changes. Web only: the app opens on Explore.
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { SURFACE } from '../../constants/colors';
import { useBackAgain } from '../../hooks/useBackAgain';
import { useStageArea } from '../../hooks/useStageArea';
import { withViewTransition } from '../../lib/viewTransition';
import { PageEndCap } from '../web/PageEndCap';
import { TOPBAR_HEIGHT } from '../web/TopBar';
import { Crowd } from './Crowd';
import { LandingFight } from './LandingFight';
import { LandingPacket } from './LandingPacket';
import { LandingYou } from './LandingYou';

export function LandingPage() {
  const router = useRouter();
  const { width, height, ready } = useStageArea();
  const back = useBackAgain();
  const next = useRef<View>(null);
  const still = useReducedMotion();
  const go = (path: string) =>
    withViewTransition(() => router.push(path as Parameters<typeof router.push>[0]));
  const meet = ({ id }: { id: string }) => go(`/character/${id}`);
  return (
    <View style={styles.page}>
      <Crowd
        width={width}
        height={height}
        top={TOPBAR_HEIGHT}
        measured={ready}
        back={back}
        onMeet={meet}
        onExplore={() => go('/explore')}
        onFight={() => go('/versus')}
        onPlay={() => go('/play')}
        onMore={() =>
          // RNW renders View as a DOM element at runtime.
          (next.current as unknown as HTMLElement | null)?.scrollIntoView({
            behavior: still ? 'auto' : 'smooth',
          })
        }
      />
      <View ref={next}>
        <LandingFight
          width={width}
          height={height}
          measured={ready}
          onMeet={meet}
          onArena={() => go('/versus')}
        />
      </View>
      {ready ? (
        <>
          <LandingPacket width={width} back={back} onPlay={() => go('/play')} />
          <LandingYou width={width} height={height} onJoin={() => go('/signup')} />
        </>
      ) : null}
      <PageEndCap sheetFoot={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: SURFACE.ink },
});
