// The first thing on the landing page, and most of it: a stage that stays where it is while you
// scroll. It opens on everybody, one of them steps out, everything there is to do with somebody
// is shown on him, and then it pulls back and there are forty-eight thousand of them. What is
// where, and when, is lib/landing/story.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SURFACE } from '../../constants/colors';
import { EMBER, lightOf, type Light } from '../../lib/debate/light';
import type { BackAgain } from '../../hooks/useBackAgain';
import type { Key } from '../../lib/landing/scroll';
import type { Somebody } from '../../lib/landing/crowd';
import { SCREENS, STOPS, storyLayout, WHEN } from '../../lib/landing/story';
import { Crowd, CrowdWaiting } from './Crowd';
import { Everyone } from './Everyone';
import { GRAIN, lamp } from './light';
import { Move, Pinned } from './Scrub';
import { Family, File, Films, Layer, Named, Words } from './StoryParts';
import { Said, Web } from './Threads';

/** What colour the light behind him is, part by part. */
const LIGHTS: { light: Light; from: number; to: number }[] = [
  { light: lightOf('#d8321a'), from: WHEN.file[0], to: WHEN.ties[0] },
  // Whoever they are talking about has a light of their own, and there is nothing else.
  { light: lightOf('#1d6f9e'), from: WHEN.films[0], to: WHEN.family[0] },
  { light: EMBER, from: WHEN.family[0], to: WHEN.dive[1] },
];
/** The last one is nearly out before the next is up: blue and orange together are grey. */
const lit = (from: number, to: number): Key[] => [
  [from + 0.02, { o: 0 }],
  [from + 0.32, { o: 1 }],
  [to - 0.12, { o: 1 }],
  [to + 0.12, { o: 0 }],
];

export function Story({
  width,
  height,
  top,
  measured,
  back,
  onMeet,
  onOpen,
  onExplore,
  onFight,
  onPlay,
  onFind,
}: {
  width: number;
  height: number;
  top: number;
  /** False in the pre-rendered page, which does not know what it will be shown on. */
  measured: boolean;
  back: BackAgain;
  /** Somebody in the crowd, who the next thing will be about. */
  onMeet: (who: Somebody) => void;
  onOpen: (path: string) => void;
  onExplore: () => void;
  onFight: () => void;
  onPlay: () => void;
  /** On to where any name will do. */
  onFind: () => void;
}) {
  const still = useReducedMotion();
  const at = useMemo(() => storyLayout({ width, height, top }), [width, height, top]);
  if (!measured || !at) return <CrowdWaiting />;
  const { face } = at;
  const meet = (id: string) => onOpen(`/character/${id}`);
  const reach = Math.max(width * 0.8, face.size * 4.2);
  return (
    <Pinned screens={SCREENS} height={height} stops={STOPS} still={still} style={styles.stage}>
      {(held) => (
        <>
          <Layer z={0}>
            {LIGHTS.map(({ light, from, to }) => (
              <Move key={from} keys={lit(from, to)} style={StyleSheet.absoluteFill}>
                <View
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      backgroundImage: lamp(
                        `50% ${face.y + face.size * 0.3}px`,
                        `${reach}px ${Math.min(face.size * 3.6, height * 0.62)}px`,
                        light,
                      ),
                    } as object,
                  ]}
                />
              </Move>
            ))}
          </Layer>
          <Layer z={8}>
            <Named at={at} />
            <Films at={at} front={false} onOpen={onOpen} />
            <Web at={at} over={false} onMeet={meet} />
          </Layer>
          <Crowd
            width={width}
            height={height}
            top={top}
            star={at}
            moving={held === null}
            back={back}
            onMeet={onMeet}
            onExplore={onExplore}
            onFight={onFight}
            onPlay={onPlay}
          />
          <Layer z={26}>
            <Web at={at} over onMeet={meet} />
          </Layer>
          <Said at={at} />
          <Family at={at} />
          <Layer z={44}>
            <Films at={at} front onOpen={onOpen} />
          </Layer>
          <File at={at} />
          <Words at={at} part="file" onGo={() => onOpen('/character/208')} />
          <Words at={at} part="ties" onGo={onFind} />
          <Words at={at} part="films" onGo={onExplore} />
          <Words at={at} part="family" onGo={() => onOpen('/house/skywalker')} />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.grain]} />
          <Layer z={90}>
            <Everyone at={at} onMeet={(id) => onOpen(`/character/${id}`)} onFind={onFind} />
          </Layer>
        </>
      )}
    </Pinned>
  );
}

const styles = StyleSheet.create({
  stage: { backgroundColor: SURFACE.ink },
  grain: {
    zIndex: 51,
    opacity: 0.16,
    backgroundImage: GRAIN,
    mixBlendMode: 'overlay',
  } as object,
});
