// One of the two on the debate stage. Nearly everybody anybody has heard of has been cut
// out of their painting, and stands in the light. The rest are still in theirs, and the
// edges of it melt into the dark.
import { memo, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import MaskedView from '@react-native-masked-view/masked-view';
import Animated, { cubicBezier } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { Fighter } from '../../lib/clash/clash';
import { paintingOf, paintingWidth } from '../../lib/debate/painting';
import type { Standing } from '../../lib/debate/stand';
import { figureUrl } from '../../lib/game/figures';
import type { Box } from '../../lib/game/packetLayout';
import type { MatchupSide } from '../../lib/home/matchupVote';
import { boxStyle } from '../game/packet/GuessField';
import { HeroMonogram } from '../HeroImage';
import { SETTLE, SLAM_MS } from './FacingPair';

const isWeb = Platform.OS === 'web';

/** In fast, and hard stop: they have run into each other. */
const SLAM = cubicBezier(0.6, 0, 0.9, 0.55);

export type Stance = 'even' | 'keen' | 'behind' | 'won' | 'lost';
/** In heads towards the middle, how big, and how much of the light they are in. */
const STANCE: Record<Stance, [number, number, number]> = {
  even: [0, 1, 1],
  keen: [0.05, 1.03, 1],
  behind: [-0.04, 0.99, 0.5],
  won: [0, 1.08, 1],
  lost: [-0.3, 0.96, 0.24],
};

/** Room round a cut-out for the light on its edge, which a mask would take off. */
const ROOM = 24;
/** How far in from the back of a cut-out it takes to be all there. */
const BACK = 0.3;

/** Gone by the edges, or by the edge behind them, from a little way in. */
export function Melted({
  from,
  children,
}: {
  from: 'round' | 'left' | 'right';
  children: ReactNode;
}) {
  if (isWeb) {
    const mask =
      from === 'round'
        ? 'radial-gradient(50% 50% at 50% 46%, #000 50%, transparent 100%)'
        : `linear-gradient(to ${from === 'left' ? 'right' : 'left'}, transparent ${ROOM}px, #000 ${BACK * 100}%)`;
    return (
      <View style={[styles.room, { maskImage: mask, WebkitMaskImage: mask } as object]}>
        {children}
      </View>
    );
  }
  return (
    <MaskedView
      style={styles.room}
      maskElement={
        from === 'round' ? (
          <Svg width="100%" height="100%">
            <Defs>
              <RadialGradient id="melt" cx="50%" cy="46%" r="50%">
                <Stop offset="0.5" stopColor="#000" stopOpacity={1} />
                <Stop offset="1" stopColor="#000" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#melt)" />
          </Svg>
        ) : (
          <LinearGradient
            colors={['transparent', '#000']}
            locations={[0.04, BACK]}
            start={{ x: from === 'left' ? 0 : 1, y: 0 }}
            end={{ x: from === 'left' ? 1 : 0, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        )
      }
    >
      {children}
    </MaskedView>
  );
}

export const StageFighter = memo(function StageFighter({
  who,
  side,
  head,
  spot,
  place,
  stance,
  win,
  apart,
  arriving,
  still,
  onReady,
}: {
  who: Fighter;
  side: MatchupSide;
  head: number;
  /** Where they stand, or null when they have not been cut out. */
  spot: Standing | null;
  /** Where their painting goes then. */
  place: Box;
  stance: Stance;
  /** How far in to the middle they come if they win. */
  win: number;
  /** Not on yet. */
  apart: boolean;
  /** On the way. */
  arriving: boolean;
  still: boolean;
  /** The picture is in, or is not coming. */
  onReady: (side: MatchupSide) => void;
}) {
  const loaded = () => onReady(side);
  const inward = side === 'a' ? 1 : -1;
  const [x, scale, lit] = STANCE[stance];
  const at = spot ?? place;
  const painting = spot ? null : paintingOf(who, paintingWidth(place.w));
  const settling = stance === 'won' || stance === 'lost' ? 620 : 260;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.at,
        boxStyle(at),
        {
          opacity: apart ? 0 : 1,
          // In the dark, not see-through.
          filter: `brightness(${lit})`,
          transform: [
            { translateX: inward * (stance === 'won' ? win : head * (apart ? -1.5 : x)) },
            { scale },
          ],
          transitionProperty: ['transform', 'opacity', 'filter'],
          transitionDuration: still || apart ? 0 : arriving ? SLAM_MS : settling,
          transitionTimingFunction: arriving ? SLAM : SETTLE,
        } as object,
      ]}
    >
      {spot ? (
        <Melted from={side === 'a' ? 'left' : 'right'}>
          <Image
            source={{ uri: figureUrl(who.id, spot.w) }}
            style={[styles.inRoom, spot.flip && styles.turned, isWeb && styles.rim]}
            contentFit="fill"
            accessible={false}
            priority="high"
            loading="eager"
            onLoad={loaded}
            onError={loaded}
          />
        </Melted>
      ) : painting ? (
        <Melted from="round">
          <Image
            source={{ uri: painting }}
            style={[styles.inRoom, side === 'b' && styles.turned]}
            contentFit="cover"
            contentPosition="top"
            accessible={false}
            priority="high"
            loading="eager"
            onLoad={loaded}
            onError={loaded}
          />
        </Melted>
      ) : (
        <Nobody who={who} size={place.w * 0.5} onReady={loaded} />
      )}
    </Animated.View>
  );
});

/** There is no picture to wait for. */
function Nobody({ who, size, onReady }: { who: Fighter; size: number; onReady: () => void }) {
  return (
    <View style={styles.nobody}>
      <View style={{ width: size, height: size }}>
        <HeroMonogram seed={who.id} name={who.name} style={styles.fill} onLoad={onReady} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  turned: { transform: [{ scaleX: -1 }] },
  /** Lit from behind, and in the way of the light. */
  rim: {
    filter:
      'drop-shadow(0 0 1.5px rgba(255,255,255,0.5)) drop-shadow(0 0 22px rgba(11,24,32,0.55))',
  } as object,
  room: { position: 'absolute', top: -ROOM, bottom: -ROOM, left: -ROOM, right: -ROOM },
  inRoom: { position: 'absolute', top: ROOM, bottom: ROOM, left: ROOM, right: ROOM },
  fill: { width: '100%', height: '100%' },
  nobody: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
