// The first screen: two sides nose to nose with a light between them, and one line about
// what this is. Every face is somebody's page. Where they stand is lib/landing/crowd.
import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import Animated, {
  cubicBezier,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { COLORS, INK_TEXT, SURFACE } from '../../constants/colors';
import type { BackAgain } from '../../hooks/useBackAgain';
import { useInView } from '../../hooks/useInView';
import { figureUrl } from '../../lib/game/figures';
import { crowdLayout, type Head, type Somebody } from '../../lib/landing/crowd';
import { boxStyle } from '../game/packet/GuessField';
import { Text } from '../ui/Text';
import { CallButton } from './CallButton';
import { Embers } from './Embers';
import { EMBER } from '../../lib/debate/light';
import { GRAIN, INK, ink, lamp } from './light';

const SETTLE = cubicBezier(0.16, 1, 0.3, 1);
const SPRING = cubicBezier(0.3, 1.5, 0.5, 1);
const walkOn = (from: number) => ({
  from: { opacity: 0, transform: [{ translateX: from }] },
  to: { opacity: 1, transform: [{ translateX: 0 }] },
});
const [FROM_LEFT, FROM_RIGHT] = [walkOn(-110), walkOn(110)];
const GLOW_UP = {
  animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
  animationDuration: 1400,
  animationTimingFunction: 'ease-out',
  animationFillMode: 'backwards',
} as object;
/** There is more down there. */
const NOD = {
  animationName: {
    '0%': { transform: [{ translateY: -2 }] },
    '50%': { transform: [{ translateY: 4 }] },
    '100%': { transform: [{ translateY: -2 }] },
  },
  animationDuration: 2200,
  animationIterationCount: 'infinite',
  animationTimingFunction: 'ease-in-out',
} as object;
/** Whoever is nearest moves most, in points either way. */
const DEPTH = 7;

/** Our own copy will do for a small one. Up close it has to be the big one. */
export const pictureOf = (id: string, width: number) =>
  width > 230 ? figureUrl(id, width) : `/backup/figure/${encodeURIComponent(id)}.avif`;

function Face({
  head,
  lit,
  still,
  look,
}: {
  head: Head;
  lit: boolean;
  still: boolean;
  look: SharedValue<number>;
}) {
  const { spot, side, place, last } = head;
  const near = useAnimatedStyle(() => ({
    transform: [{ translateX: look.value * -DEPTH * (place + 0.6) }],
  }));
  return (
    // Everybody covers the back of the head of whoever is nearer the middle.
    <Animated.View
      pointerEvents="none"
      style={[styles.head, boxStyle(spot), { zIndex: 20 + place }, near]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          still
            ? null
            : ({
                animationName: side === 'left' ? FROM_LEFT : FROM_RIGHT,
                animationDuration: 1100,
                animationDelay: 160 + place * 120,
                animationTimingFunction: SETTLE,
                animationFillMode: 'backwards',
              } as object),
        ]}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [{ translateY: lit ? -8 : 0 }, { scale: lit ? 1.03 : 1 }],
              transitionProperty: 'transform',
              transitionDuration: still ? 0 : 340,
              transitionTimingFunction: SPRING,
            } as object,
            styles.lit,
          ]}
        >
          <Image
            source={{ uri: pictureOf(head.id, spot.w) }}
            style={[StyleSheet.absoluteFill, spot.flip && styles.flip, !last && styles.worn]}
            contentFit="fill"
            accessible={false}
            priority="high"
          />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

export function Crowd({
  width,
  height,
  top,
  measured,
  onMeet,
  back,
  onExplore,
  onFight,
  onPlay,
  onMore,
}: {
  width: number;
  height: number;
  top: number;
  /** False in the pre-rendered page, which does not know what it will be shown on. */
  measured: boolean;
  onMeet: (who: Somebody) => void;
  back: BackAgain;
  onExplore: () => void;
  onFight: () => void;
  onPlay: () => void;
  /** Down to the next thing. */
  onMore: () => void;
}) {
  const still = useReducedMotion();
  const [over, setOver] = useState<string | null>(null);
  const stage = useRef<View>(null);
  const going = useInView(stage);
  const look = useSharedValue(0);
  const layout = useMemo(() => crowdLayout({ width, height, top }), [width, height, top]);
  const lit = layout.heads.find((h) => h.id === over);
  const { light } = layout;
  /** They know what this is, and there is something new for them. */
  const waiting = back.before && !back.opened;
  const title = 'Every universe. Every icon.';

  if (!measured) {
    return (
      <View style={styles.unmeasured}>
        <Text role="heading" aria-level={1} style={[styles.title, styles.fluid]}>
          {title}
        </Text>
      </View>
    );
  }
  return (
    <View
      ref={stage}
      style={[styles.stage, { height: layout.height }]}
      onPointerMove={(e) => {
        if (still || e.nativeEvent.pointerType !== 'mouse') return;
        look.set(withSpring(e.nativeEvent.clientX / width - 0.5, { damping: 30, stiffness: 90 }));
      }}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundImage: lamp(
              `50% ${light.y + light.head * 0.1}px`,
              `${Math.max(width * 0.74, light.head * 3.6)}px ${light.head * 2.75}px`,
              EMBER,
            ),
          } as object,
          still ? null : GLOW_UP,
        ]}
      />
      <Embers height={layout.height} going={going} />
      {layout.heads.map((head) => (
        <Face key={head.id} head={head} lit={over === head.id} still={still} look={look} />
      ))}
      {/* Away from the light it is dark, and nobody has a bottom edge. */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.dark,
          {
            backgroundImage: [
              `linear-gradient(to bottom, ${ink(0)} ${light.y + light.head * 0.55}px, ${ink(0.86)} ${layout.floor - light.head * 0.3}px, ${INK} ${layout.floor}px)`,
              `linear-gradient(to right, ${ink(0.34)}, ${ink(0)} 16%, ${ink(0)} 84%, ${ink(0.34)})`,
            ].join(','),
          } as object,
        ]}
      />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.grain]} />

      <View style={[styles.centre, boxStyle(layout.title)]}>
        <Text
          role="heading"
          aria-level={1}
          style={[styles.title, { fontSize: layout.title.size, lineHeight: layout.title.step }]}
        >
          {layout.title.lines.join(layout.wide ? ' ' : '\n')}
        </Text>
      </View>
      <View style={[styles.centre, boxStyle(layout.line)]}>
        <Text style={[styles.line, layout.wide && styles.lineWide]}>
          {waiting && back.streak > 0
            ? `${back.streak} ${back.streak === 1 ? 'day' : 'days'} in a row. Today’s packet is waiting for you.`
            : 'Meet 34,000 characters, see who they’re tied to, and settle who wins.'}
        </Text>
      </View>
      <View style={[styles.buttons, boxStyle(layout.buttons)]}>
        <CallButton label="Start exploring" tight={width < 360} onPress={onExplore} />
        {waiting ? (
          <CallButton label="Today’s packet" tight={width < 360} quiet onPress={onPlay} />
        ) : (
          <CallButton label="Pick a fight" tight={width < 360} quiet onPress={onFight} />
        )}
      </View>

      {layout.heads.map((head) => (
        <Pressable
          key={head.id}
          role="link"
          accessibilityLabel={`Meet ${head.name}`}
          onPress={() => onMeet(head)}
          onHoverIn={() => setOver(head.id)}
          onHoverOut={() => setOver((id) => (id === head.id ? null : id))}
          onFocus={() => setOver(head.id)}
          onBlur={() => setOver(null)}
          style={[styles.touch, boxStyle(head.touch), { zIndex: 60 }]}
        />
      ))}
      {layout.wide ? (
        <Pressable
          role="button"
          accessibilityLabel="See more"
          onPress={onMore}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
            styles.more,
            { left: width / 2 - 24, top: layout.height - 64 },
            hovered && styles.moreOver,
          ]}
        >
          <Animated.View
            style={
              still ? null : [NOD, { animationPlayState: going ? 'running' : 'paused' } as object]
            }
          >
            <Ionicons name="chevron-down" size={24} color={COLORS.beige} />
          </Animated.View>
        </Pressable>
      ) : null}
      {lit ? (
        <View pointerEvents="none" style={[styles.tag, { left: lit.tag.x - 110, top: lit.tag.y }]}>
          <Text style={styles.tagText} numberOfLines={1}>
            {lit.name}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { width: '100%', overflow: 'hidden', backgroundColor: SURFACE.ink },
  unmeasured: { minHeight: '100vh', paddingTop: 84, paddingHorizontal: 20 } as object,
  fluid: { fontSize: 'clamp(38px, 7.6vw, 118px)', lineHeight: 1.05 } as object,
  head: { position: 'absolute' },
  flip: { transform: [{ scaleX: -1 }] },
  /** Lit from behind, and in the way of the light for whoever is behind them. */
  lit: {
    filter:
      'drop-shadow(0 0 1.5px rgba(255,150,84,0.75)) drop-shadow(0 0 22px rgba(11,24,32,0.72))',
  } as object,
  /** The straight edge at the back of the painting. */
  worn: { maskImage: 'linear-gradient(to right, transparent, #000 5%)' } as object,
  dark: { zIndex: 50 },
  more: {
    position: 'absolute',
    zIndex: 61,
    width: 48,
    height: 48,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreOver: { backgroundColor: 'rgba(245,235,220,0.16)' },
  grain: {
    zIndex: 51,
    opacity: 0.16,
    backgroundImage: GRAIN,
    mixBlendMode: 'overlay',
  } as object,
  centre: { position: 'absolute', alignItems: 'center', justifyContent: 'center', zIndex: 55 },
  title: { fontFamily: 'Flame-Regular', color: COLORS.beige, textAlign: 'center' },
  line: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: INK_TEXT.muted,
    textAlign: 'center',
    maxWidth: 330,
    textWrap: 'balance',
  } as object,
  lineWide: { fontSize: 18, lineHeight: 26, maxWidth: 720 },
  buttons: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    zIndex: 62,
  },
  touch: { position: 'absolute', cursor: 'pointer', outlineStyle: 'none' } as object,
  tag: { position: 'absolute', width: 220, alignItems: 'center', zIndex: 61 },
  tagText: {
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 999,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 24,
    color: COLORS.deepNavy,
    backgroundColor: COLORS.beige,
  },
});
