// The picture on the cover: a painting to every edge, your name across it, and the same
// person again in front of the name. Tap somebody else and the whole of it changes to
// theirs. With nobody chosen it is a shape on a colour that keeps being somebody new.
import { memo, useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { cubicBezier, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { hasRealArt } from '../../../constants/heroImages';
import { paintingOf, paintingWidth } from '../../../lib/debate/painting';
import { figureUrl } from '../../../lib/game/figures';
import type { Box } from '../../../lib/game/packetLayout';
import {
  deepOf,
  groundOf,
  starSpot,
  woven,
  wordsOn,
  type Star,
  type TitleSpot,
} from '../../../lib/profile/star';
import { HeroMonogram } from '../../HeroImage';
import { Text } from '../../ui/Text';

const EXPO = cubicBezier(0.16, 1, 0.3, 1);
/** The last one is gone, and so is no longer drawn. */
const GONE_MS = 620;

const FADE = { from: { opacity: 0 }, to: { opacity: 1 } };
const STEP_UP = {
  from: { opacity: 0, transform: [{ scale: 1.07 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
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
  /** Where the name starts, when they are beside it and not in front of it. */
  beside: number | null;
  width: number;
  height: number;
  /** The top of their head, and how far down from that is shown. */
  crown: number;
  tall: number;
  /** The bar across the top, which has to be readable. */
  bar: number;
  still: boolean;
  depth: Depth;
}

type Part = Pick<StageProps, 'width' | 'crown' | 'tall' | 'still'> & { star: Star; fill: boolean };

/** `#rrggbb`, and none of it. Not `transparent`, which goes through grey on the way. */
const none = (hex: string) => `${hex}00`;

/**
 * The painting, going into its own colour where it stops: above their head, and on a
 * desktop in front of their face.
 */
const Painting = memo(function Painting({ star, still, ...where }: Part) {
  const { painting, mirror } = starSpot(star.id, where);
  const uri = paintingOf(
    { art: star.portrait_url ?? star.image_url ?? null },
    paintingWidth(painting.w),
  );
  if (!uri) return null;
  const ground = groundOf(star.id);
  return (
    <Animated.View style={[at(painting), enter(STEP_UP, 900, still)]}>
      <Image
        source={{ uri }}
        style={[styles.fill, mirror && styles.mirror]}
        contentFit="cover"
        contentPosition="top"
        priority="high"
        accessible={false}
      />
      <LinearGradient
        colors={[ground, ground, none(ground)]}
        locations={[0, 0.1, 1]}
        style={styles.above}
      />
      {where.fill ? null : (
        <LinearGradient
          colors={[none(ground), ground, ground]}
          locations={[0, 0.94, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.before}
        />
      )}
    </Animated.View>
  );
});

const Figure = memo(function Figure({ star, still, ...where }: Part) {
  const { figure, mirror } = starSpot(star.id, where);
  if (figure) {
    return (
      <Animated.View style={[at(figure), enter(STEP_UP, 900, still)]}>
        <Image
          source={figureUrl(star.id, figure.w)}
          style={[styles.fill, mirror && styles.mirror]}
          contentFit="fill"
          priority="high"
          accessible={false}
        />
      </Animated.View>
    );
  }
  if (hasRealArt(star.portrait_url ?? star.image_url)) return null;
  // No picture of them anywhere.
  const { width, crown, tall, fill } = where;
  const across = tall * 0.6;
  return (
    <HeroMonogram
      seed={star.id}
      name={star.name}
      style={[styles.nobody, { left: fill ? (width - across) / 2 : 48, top: crown + 50, width: across, height: across }]} // prettier-ignore
    />
  );
});

const Shape = memo(function Shape({ star, still, ...where }: Part) {
  const { figure, mirror } = starSpot(star.id, where);
  if (!figure) return null;
  return (
    <Animated.View style={[at(figure), enter(FADE, 520, still)]}>
      <Image
        source={figureUrl(star.id, figure.w)}
        style={[styles.fill, mirror && styles.mirror]}
        contentFit="fill"
        tintColor={deepOf(groundOf(star.id))}
        accessible={false}
      />
    </Animated.View>
  );
});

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
function Lines({
  spot,
  color,
  left,
  front = false,
}: {
  spot: TitleSpot;
  color: string;
  left: boolean;
  front?: boolean;
}) {
  return spot.lines.map((line, i) => (
    <Text
      key={`${i} ${line}`}
      numberOfLines={1}
      style={[
        styles.words,
        { fontSize: spot.size, lineHeight: spot.lineHeight, color },
        left && styles.left,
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
  const { star, shapes, turn, title, spot, beside, width, height, crown, tall, bar, still, depth } =
    props;
  const stars = useBoth(star);
  const shape = star ? null : shapes[turn % Math.max(1, shapes.length)];
  const part = { width, crown, tall, still, fill: beside === null };
  const ground = groundOf((star ?? shape)?.id);
  const deep = deepOf(ground);
  const color = wordsOn(ground);
  const place = [styles.title, { top: spot.y }, beside !== null && { left: beside, right: 0, paddingHorizontal: 0 }]; // prettier-ignore

  // They and their painting are one picture, so those never move apart. The name does,
  // and it sinks behind the head as the page goes up.
  const picture = useAnimatedStyle(() => ({
    transform: [{ translateY: depth.scroll.value * 0.12 }],
  }));
  const words = useAnimatedStyle(() => ({
    transform: [
      { translateX: depth.x.value * 10 },
      { translateY: depth.y.value * 5 + depth.scroll.value * 0.36 },
    ],
  }));
  // It all goes behind the head as soon as the page moves.
  const front = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - depth.scroll.value / 60) }));

  return (
    <Animated.View
      style={[
        styles.stage,
        { height, backgroundColor: ground },
        changing(['backgroundColor', 'height'], still),
      ]}
    >
      <Animated.View style={[styles.fill, picture]} pointerEvents="none">
        {stars.map((s, i) => (
          <View key={s.id} style={[styles.fill, fading(i < stars.length - 1, still)]}>
            <Painting {...part} star={s} />
          </View>
        ))}
        {/* A shape is only a hint, so the words are in front of that. */}
        {shape ? <Shape key={shape.id} {...part} star={shape} /> : null}
      </Animated.View>
      {/* The web has a bar here, which brings its own. */}
      {Platform.OS === 'web' ? null : (
        <LinearGradient
          colors={[`${deep}cc`, `${deep}66`, none(deep)]}
          locations={[0, 0.45, 1]}
          style={[styles.bar, { height: bar + 56 }]}
          pointerEvents="none"
        />
      )}

      <Animated.View style={[styles.fill, words]} pointerEvents="none">
        <Animated.View key={title} style={[place, enter(RISE, 900, still, 120)]}>
          <View role="heading" aria-level={1} accessibilityLabel={title}>
            <Lines spot={spot} color={color} left={beside !== null} />
          </View>
        </Animated.View>
      </Animated.View>

      <Animated.View style={[styles.fill, picture]} pointerEvents="none">
        {stars.map((s, i) => (
          <View key={s.id} style={[styles.fill, fading(i < stars.length - 1, still)]}>
            <Figure {...part} star={s} />
          </View>
        ))}
      </Animated.View>

      {star && beside === null ? (
        <Animated.View style={[styles.fill, words, front]} pointerEvents="none" aria-hidden>
          <Animated.View key={title} style={[place, enter(RISE, 900, still, 120)]}>
            <Lines spot={spot} color={color} left={false} front />
          </Animated.View>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
});

const changing = (transitionProperty: string[], still: boolean) =>
  ({ transitionProperty, transitionDuration: still ? 0 : 620 }) as object;

const fading = (out: boolean, still: boolean) =>
  ({
    opacity: out ? 0 : 1,
    transitionProperty: 'opacity',
    transitionDuration: still ? 0 : 420,
  }) as object;

const styles = StyleSheet.create({
  stage: { width: '100%', overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  mirror: { transform: [{ scaleX: -1 }] },
  above: { position: 'absolute', left: 0, right: 0, top: -1, height: '20%' },
  before: { position: 'absolute', right: -1, top: 0, bottom: 0, width: '30%' },
  bar: { position: 'absolute', left: 0, right: 0, top: 0 },
  nobody: { position: 'absolute', borderRadius: 24, overflow: 'hidden' },
  title: { position: 'absolute', left: 0, right: 0, paddingHorizontal: 12 },
  words: { fontFamily: 'Flame-Regular', textAlign: 'center' },
  left: { textAlign: 'left' },
  unseen: { color: 'transparent' },
});
