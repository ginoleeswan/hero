// The picture on the cover: a painting, a name across it, and the same person again in
// front of the name. Tap somebody else and they walk on while the light changes to
// theirs. With nobody chosen it is a shape in the dark that keeps being somebody new.
import { memo, useEffect, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { cubicBezier, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { COLORS, INK_TEXT, SURFACE } from '../../../constants/colors';
import { hasRealArt } from '../../../constants/heroImages';
import { paintingOf, paintingWidth } from '../../../lib/debate/painting';
import { figureUrl } from '../../../lib/game/figures';
import type { Box } from '../../../lib/game/packetLayout';
import {
  crownAt,
  starSpot,
  tintOf,
  woven,
  type Star,
  type TitleSpot,
} from '../../../lib/profile/star';
import { HeroMonogram } from '../../HeroImage';
import { Text } from '../../ui/Text';
import { Halo, InHalo } from './Halo';

const isWeb = Platform.OS === 'web';
const EXPO = cubicBezier(0.16, 1, 0.3, 1);
/** The last one is gone, and so is no longer drawn. */
const GONE_MS = 620;

const FADE = { from: { opacity: 0 }, to: { opacity: 1 } };
const WALK_ON = {
  from: { opacity: 0, transform: [{ translateY: 46 }, { scale: 0.965 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};
const RISE = {
  from: { opacity: 0, transform: [{ translateY: 70 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }] },
};

const enter = (animationName: object, ms: number, still: boolean, delay = 0) =>
  still
    ? null
    : ({
        animationName,
        animationDuration: ms,
        animationDelay: delay,
        animationTimingFunction: EXPO,
        animationFillMode: 'backwards',
      } as object);

const at = ({ x, y, w, h }: Box) =>
  ({ position: 'absolute', left: x, top: y, width: w, height: h }) as const;

/** Where the pointer is, each way from the middle, from -1 to 1. And how far down the page is. */
export interface Depth {
  x: SharedValue<number>;
  y: SharedValue<number>;
  scroll: SharedValue<number>;
}

export interface StageProps {
  star: Star | null;
  /** Whose shape it could be while there is nobody. */
  shapes: Star[];
  /** Which of them it is now. */
  turn: number;
  title: string;
  spot: TitleSpot;
  width: number;
  height: number;
  /** How far up from the bottom it starts to go dark. */
  floor: number;
  /** Where their collar is. Their chin is above it. */
  collar: number;
  still: boolean;
  depth: Depth;
}

type Part = Pick<StageProps, 'width' | 'height' | 'collar' | 'still'> & {
  star: Star;
  spot: TitleSpot;
};

/**
 * Their colour. It comes from in front of the face, and there is none behind the head:
 * nearly all of them were painted off that side, and in the dark that edge is not there.
 * Faded over a light it was, and they looked like ghosts.
 */
const Light = memo(function Light({
  star,
  spot,
  width,
  height,
  collar,
  still,
}: Omit<Part, 'star'> & { star: Star | null }) {
  const top = crownAt(spot);
  const tall = collar - top;
  const oval = {
    x: width / 2 + tall * 0.27,
    y: top + tall * 0.5,
    across: tall * 0.68,
    down: tall * 0.86,
  };
  return (
    <Animated.View style={[styles.fill, styles.ink, enter(FADE, 700, still)]}>
      <Halo oval={oval} color={tintOf(star?.id)} depth={0.62} />
    </Animated.View>
  );
});

const Painting = memo(function Painting({ star, spot, width, collar, still }: Part) {
  const { painting, mirror } = starSpot(star.id, { width, title: spot, collar });
  const uri = paintingOf(
    { art: star.portrait_url ?? star.image_url ?? null },
    paintingWidth(painting.w),
  );
  if (!uri) return null;
  const { w, h } = painting;
  return (
    <Animated.View style={[at(painting), enter(FADE, 700, still, 60)]}>
      <InHalo oval={{ x: w * 0.62, y: h * 0.47, across: w * 0.38, down: h * 0.47 }}>
        <Image
          source={{ uri }}
          style={[styles.fill, mirror && styles.mirror]}
          contentFit="cover"
          contentPosition="top"
          priority="high"
          accessible={false}
        />
      </InHalo>
    </Animated.View>
  );
});

/**
 * The side they were painted off, in shadow, which goes round the back of a head: a
 * straight one is an edge, however soft it is. It is tall, so that the top of the head
 * stays solid: the name is behind that, and must not show through.
 */
function InShadow({
  figure: { w, h },
  left,
  right,
  children,
}: {
  figure: { w: number; h: number };
  left: boolean;
  right: boolean;
  children: ReactNode;
}) {
  if (!left && !right) return <>{children}</>;
  const across = left && right ? w / 2 : w * 0.94;
  return (
    <InHalo
      oval={{ x: left ? across : w - across, y: h * 0.5, across, down: h * 1.25 }}
      solid={0.64}
    >
      {children}
    </InHalo>
  );
}

const Figure = memo(function Figure({ star, spot, width, collar, still }: Part) {
  const { figure, mirror, cropped, short } = starSpot(star.id, {
    width,
    title: spot,
    collar,
  });
  if (figure) {
    return (
      <Animated.View
        style={[at(figure), styles.stand, isWeb && styles.shadow, enter(WALK_ON, 760, still)]}
      >
        <InShadow
          figure={figure}
          left={cropped.left && short.left}
          right={cropped.right && short.right}
        >
          <Image
            source={figureUrl(star.id, figure.w)}
            style={[styles.fill, mirror && styles.mirror]}
            contentFit="fill"
            priority="high"
            accessible={false}
          />
        </InShadow>
      </Animated.View>
    );
  }
  if (hasRealArt(star.portrait_url ?? star.image_url)) return null;
  // No picture of them anywhere.
  const across = collar - spot.base - 40;
  return (
    <HeroMonogram
      seed={star.id}
      name={star.name}
      style={[styles.nobody, { left: (width - across) / 2, top: spot.base + 20, width: across, height: across }]} // prettier-ignore
    />
  );
});

const Shape = memo(function Shape({ star, spot, width, collar, still }: Part) {
  const { figure, mirror, cropped, short } = starSpot(star.id, {
    width,
    title: spot,
    collar,
  });
  if (!figure) return null;
  return (
    <Animated.View style={[at(figure), enter(FADE, 520, still)]}>
      <InShadow
        figure={figure}
        left={cropped.left && short.left}
        right={cropped.right && short.right}
      >
        <Image
          source={figureUrl(star.id, figure.w)}
          style={[styles.fill, mirror && styles.mirror]}
          contentFit="fill"
          tintColor={SHAPE}
          accessible={false}
        />
      </InShadow>
    </Animated.View>
  );
});
const SHAPE = '#0d1f28';

/** The one before stays underneath until the new one has arrived. */
function useBoth(star: Star | null): Star[] {
  const [pair, setPair] = useState<Star[]>(star ? [star] : []);
  const last = pair.at(-1);
  if (star && last?.id !== star.id) setPair(last ? [last, star] : [star]);
  else if (!star && last) setPair([]);
  useEffect(() => {
    if (pair.length < 2) return;
    const timer = setTimeout(() => setPair((p) => p.slice(-1)), GONE_MS);
    return () => clearTimeout(timer);
  }, [pair]);
  return pair;
}

/** The name. `front` is the same again with only the letters that go before the head. */
function Lines({ spot, front = false }: { spot: TitleSpot; front?: boolean }) {
  return spot.lines.map((line, i) => (
    <Text
      key={`${i} ${line}`}
      numberOfLines={1}
      style={[
        styles.words,
        { fontSize: spot.size, lineHeight: spot.lineHeight },
        i > 0 && { marginTop: spot.step - spot.lineHeight },
      ]}
    >
      {front
        ? woven(line).map((part, n) => (
            <Text key={n} style={part.front ? null : styles.unseen}>
              {part.text}
            </Text>
          ))
        : line}
    </Text>
  ));
}

export const StarStage = memo(function StarStage(props: StageProps) {
  const { star, shapes, turn, title, spot, width, height, floor, collar, still, depth } = props;
  const stars = useBoth(star);
  const shape = star ? null : shapes[turn % Math.max(1, shapes.length)];
  const part = { spot, width, height, collar, still };

  // The further back something is, the less it moves. The name sinks behind the head as
  // the page goes up.
  const far = useAnimatedStyle(() => ({
    transform: [{ translateX: depth.x.value * -5 }, { translateY: depth.scroll.value * 0.12 }],
  }));
  const words = useAnimatedStyle(() => ({
    transform: [
      { translateX: depth.x.value * 9 },
      { translateY: depth.y.value * 4 + depth.scroll.value * 0.42 },
    ],
  }));
  // It all goes behind the head as soon as the page moves.
  const front = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - depth.scroll.value / 60) }));
  const near = useAnimatedStyle(() => ({
    transform: [{ translateX: depth.x.value * -13 }, { translateY: depth.y.value * -3 + depth.scroll.value * 0.12 }], // prettier-ignore
  }));

  return (
    <View style={[styles.stage, { height }]}>
      <View style={styles.fill} pointerEvents="none">
        {stars.length > 1 ? <Light key={stars[0].id} {...part} star={stars[0]} still /> : null}
        <Light key={star?.id ?? 'nobody'} {...part} star={star} />
        <Animated.View style={[styles.fill, far]}>
          {stars.map((s, i) => (
            <View key={s.id} style={[styles.fill, fading(i < stars.length - 1, still)]}>
              <Painting {...part} star={s} />
            </View>
          ))}
          {/* A shape is only a hint, so the words are in front of that. */}
          {shape ? <Shape key={shape.id} {...part} star={shape} /> : null}
        </Animated.View>
      </View>

      <Animated.View style={[styles.fill, words]} pointerEvents="none">
        <Animated.View
          key={title}
          style={[styles.title, { top: spot.y }, enter(RISE, 900, still, 120)]}
        >
          <View role="heading" aria-level={1} accessibilityLabel={title}>
            <Lines spot={spot} />
          </View>
        </Animated.View>
      </Animated.View>

      <Animated.View style={[styles.fill, near]} pointerEvents="none">
        {stars.map((s, i) => (
          <View key={s.id} style={[styles.fill, fading(i < stars.length - 1, still)]}>
            <Figure {...part} star={s} />
          </View>
        ))}
      </Animated.View>

      {star ? (
        <Animated.View style={[styles.fill, words, front]} pointerEvents="none" aria-hidden>
          <Animated.View
            key={title}
            style={[styles.title, { top: spot.y }, enter(RISE, 900, still, 120)]}
          >
            <Lines spot={spot} front />
          </Animated.View>
        </Animated.View>
      ) : null}

      <LinearGradient
        colors={INTO_INK}
        locations={[0, 0.55, 1]}
        style={[styles.floor, { height: floor }]}
        pointerEvents="none"
      />
    </View>
  );
});

const INTO_INK = ['rgba(11,24,32,0)', 'rgba(11,24,32,0.82)', COLORS.deepNavy] as const;

const fading = (out: boolean, still: boolean) =>
  ({
    opacity: out ? 0 : 1,
    transitionProperty: 'opacity',
    transitionDuration: still ? 0 : 420,
  }) as object;

const styles = StyleSheet.create({
  stage: { width: '100%', overflow: 'hidden', backgroundColor: SURFACE.ink },
  fill: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  ink: { backgroundColor: SURFACE.ink },
  mirror: { transform: [{ scaleX: -1 }] },
  stand: { transformOrigin: 'bottom' },
  shadow: { filter: 'drop-shadow(0 6px 18px rgba(6,14,19,0.5))' } as object,
  nobody: { position: 'absolute', borderRadius: 24, overflow: 'hidden' },
  title: { position: 'absolute', left: 0, right: 0, paddingHorizontal: 12 },
  words: {
    fontFamily: 'Flame-Regular',
    color: INK_TEXT.primary,
    textAlign: 'center',
  },
  unseen: { color: 'transparent' },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
