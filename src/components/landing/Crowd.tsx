// The first screen: two sides nose to nose with a light between them, and one line about
// what this is. They part as you scroll, and one of them stays: see lib/landing/story. Tap anybody and
// they are who you find out about. Their names come up one after
// another to begin with, or nobody with a finger instead of a mouse would know that they can be.
// Where they stand is lib/landing/crowd.
import { useEffect, useMemo, useRef, useState } from 'react';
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
import { COLORS, INK_TEXT } from '../../constants/colors';
import type { BackAgain } from '../../hooks/useBackAgain';
import { useInView } from '../../hooks/useInView';
import { figureUrl } from '../../lib/game/figures';
import { flameWidth } from '../../lib/game/fit';
import { crowdLayout, type Head } from '../../lib/landing/crowd';
import type { Somebody } from '../../lib/landing/leads';
import type { Key } from '../../lib/landing/scroll';
import { ARRIVED, from, WHEN, type StoryLayout } from '../../lib/landing/story';
import { boxStyle } from '../game/packet/GuessField';
import { Text } from '../ui/Text';
import { CallButton } from './CallButton';
import { Embers } from './Embers';
import { EMBER } from '../../lib/debate/light';
import { INK, ink, lamp } from './light';
import { Move } from './Scrub';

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
const POP = {
  animationName: {
    from: { opacity: 0, transform: [{ translateY: 8 }, { scale: 0.86 }] },
    to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
  },
  animationDuration: 260,
  animationTimingFunction: SPRING,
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
/** Until the first name comes up, once everybody is on, and how long each of them stays. */
const NAMES = { after: 2300, each: 1500 };
/** The middle of a name, over whoever it is, unless that is half off the screen. */
function tagAt(name: string, x: number, width: number) {
  const half = (flameWidth(name) * 18 + 47) / 2 + 12;
  return Math.max(half, Math.min(width - half, x));
}
/** Whoever is nearest moves most, in points either way. */
const DEPTH = 7;

const ourCopy = (id: string) => `/backup/figure/${encodeURIComponent(id)}.avif`;
/** Our own copy will do for a small one. Up close it has to be the big one. */
export const pictureOf = (id: string, width: number) =>
  width > 230 ? figureUrl(id, width) : ourCopy(id);

function Face({
  head,
  lit,
  still,
  look,
  keys,
  star,
}: {
  head: Head;
  lit: boolean;
  still: boolean;
  look: SharedValue<number>;
  keys: Key[];
  /** As big as he will be, for the one who stays: only ever made smaller than that. */
  star: StoryLayout['star'] | null;
}) {
  const { side, place, last } = head;
  const spot = star ?? head.spot;
  const near = useAnimatedStyle(() => ({
    transform: [{ translateX: look.value * -DEPTH * (place + 0.6) }],
  }));
  return (
    // Everybody covers the back of the head of whoever is nearer the middle.
    <Move
      pointerEvents="none"
      keys={keys}
      style={[styles.head, boxStyle(spot), { zIndex: 20 + place }]}
    >
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, near]}>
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
              // On a slow connection a small one is there a second sooner than the big one.
              placeholder={{ uri: ourCopy(head.id) }}
              placeholderContentFit="fill"
              style={[
                StyleSheet.absoluteFill,
                spot.flip && styles.flip,
                star ? styles.soft : !last && styles.worn,
              ]}
              contentFit="fill"
              accessible={false}
              priority="high"
            />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Move>
  );
}

const TITLE = 'Every universe. Every icon.';

/** In the pre-rendered page, which does not know what it will be shown on. */
export const CrowdWaiting = () => (
  <View style={styles.unmeasured}>
    <Text role="heading" aria-level={1} style={[styles.title, styles.fluid]}>
      {TITLE}
    </Text>
  </View>
);

/** Off to their own side, the furthest out first, and a little nearer as they go by. */
function away({ spot, side, place }: Head, width: number): Key[] {
  const [a, b] = WHEN.apart;
  const begin = a + (2 - Math.min(2, place)) * 0.04;
  const off = side === 'left' ? -(spot.x + spot.w * 1.2) : width - spot.x + spot.w * 0.2;
  return [
    [begin, {}],
    [b - 0.02, { x: off, y: 24, s: 1.18 }],
    [b, { o: 0 }],
  ];
}

/** The one who stays, all the way to when he is one of everybody. */
function stay({ spot }: Head, { star, pose, web }: StoryLayout): Key[] {
  const [a, b] = WHEN.apart;
  return [
    [a, from(star, spot)],
    [b, { x: 0, y: 0, s: 1 }, 'linear'],
    // With the camera, as far as the films.
    ...web.star,
    [WHEN.family[0] - 0.02, { ...pose.films, s: pose.films.s * 1.04 }],
    [WHEN.family[0] + 0.36, pose.family, 'linear'],
    [
      WHEN.dive[0] - 0.04,
      { ...pose.family, s: pose.family.s * 1.02 },
      'cubic-bezier(0.6, 0, 0.4, 1)',
    ],
    [ARRIVED, pose.dive],
    [WHEN.dive[1] + 0.02, { o: 0 }],
  ];
}

export function Crowd({
  width,
  height,
  top,
  star,
  moving,
  onMeet,
  back,
  onExplore,
  onFight,
  onPlay,
}: {
  width: number;
  height: number;
  top: number;
  star: StoryLayout;
  /** False when it is a picture of one part of it, and not a stage. */
  moving: boolean;
  onMeet: (who: Somebody) => void;
  back: BackAgain;
  onExplore: () => void;
  onFight: () => void;
  onPlay: () => void;
}) {
  const still = useReducedMotion();
  const [over, setOver] = useState<string | null>(null);
  const stage = useRef<View>(null);
  const going = useInView(stage);
  const look = useSharedValue(0);
  const { lead } = star;
  const layout = useMemo(
    () => crowdLayout({ width, height, top, crowd: lead.crowd }),
    [width, height, top, lead],
  );
  // Once round, from the middle outwards, and then the first of them keeps theirs where there
  // is no mouse to find the others with.
  const [turn, setTurn] = useState(-1);
  const round = useMemo(() => [...layout.heads].sort((a, b) => a.place - b.place), [layout.heads]);
  const showing = moving && going && !still && turn < round.length;
  useEffect(() => {
    if (!showing) return;
    const wait = setTimeout(() => setTurn((n) => n + 1), turn < 0 ? NAMES.after : NAMES.each);
    return () => clearTimeout(wait);
  }, [showing, turn]);
  // They have seen how it works, and whoever stays is about to be fourteen times the size: a face
  // that hops up a little then is one that is not where its painting is.
  const all = round.length;
  useEffect(() => {
    const enough = () => setTurn(all);
    window.addEventListener('scroll', enough, { once: true, passive: true });
    return () => window.removeEventListener('scroll', enough);
  }, [all]);
  const named =
    round[turn] ?? (still || turn >= 0 ? (layout.wide ? undefined : round[0]) : undefined);
  const lit = layout.heads.find((h) => h.id === over) ?? named;
  const { light } = layout;
  /** They know what this is, and there is something new for them. */
  const waiting = back.before && !back.opened;
  const leaving = (by: number, start = 0.03): Key[] => [
    [start, {}],
    [start + 0.32, { y: -by, o: 0 }],
  ];
  const fade: Key[] = [
    [0.1, { o: 1 }],
    [0.62, { o: 0 }],
  ];

  return (
    <View
      ref={stage}
      pointerEvents="box-none"
      style={styles.stage}
      onPointerMove={(e) => {
        if (still || e.nativeEvent.pointerType !== 'mouse') return;
        look.set(withSpring(e.nativeEvent.clientX / width - 0.5, { damping: 30, stiffness: 90 }));
      }}
    >
      <Move keys={fade} pointerEvents="none" style={StyleSheet.absoluteFill}>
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
        <Embers height={layout.height} going={going && moving} />
      </Move>
      {layout.heads.map((head) => (
        <Face
          key={head.id}
          head={head}
          lit={lit?.id === head.id && (over !== null || showing)}
          still={still}
          look={look}
          star={head.id === lead.id ? star.star : null}
          keys={head.id === lead.id ? stay(head, star) : away(head, width)}
        />
      ))}
      {/* Away from the light it is dark, and nobody has a bottom edge. */}
      <Move
        keys={fade}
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

      <Move
        keys={leaving(70, 0)}
        pointerEvents="none"
        style={[styles.centre, boxStyle(layout.title)]}
      >
        <Text
          role="heading"
          aria-level={1}
          style={[styles.title, { fontSize: layout.title.size, lineHeight: layout.title.step }]}
        >
          {layout.title.lines.join(layout.wide ? ' ' : '\n')}
        </Text>
      </Move>
      <Move
        keys={leaving(56, 0.02)}
        pointerEvents="none"
        style={[styles.centre, boxStyle(layout.line)]}
      >
        <Text style={[styles.line, layout.wide && styles.lineWide]}>
          {waiting && back.streak > 0
            ? `${back.streak} ${back.streak === 1 ? 'day' : 'days'} in a row. Today’s packet is waiting for you.`
            : 'Know everyone. Settle every debate.'}
        </Text>
      </Move>
      <Move keys={leaving(44, 0.04)} style={[styles.buttons, boxStyle(layout.buttons)]}>
        <CallButton label="Start exploring" tight={width < 360} onPress={onExplore} />
        {waiting ? (
          <CallButton label="Today’s packet" tight={width < 360} quiet onPress={onPlay} />
        ) : (
          <CallButton label="Pick a fight" tight={width < 360} quiet onPress={onFight} />
        )}
      </Move>

      <Move keys={leaving(0)} style={[StyleSheet.absoluteFill, styles.fingers]}>
        {layout.heads.map((head) => (
          <Pressable
            key={head.id}
            role="button"
            accessibilityLabel={`${head.name}, and who they know`}
            onPress={() => onMeet(head)}
            onHoverIn={() => setOver(head.id)}
            onHoverOut={() => setOver((id) => (id === head.id ? null : id))}
            onFocus={() => setOver(head.id)}
            onBlur={() => setOver(null)}
            style={[styles.touch, boxStyle(head.touch), { zIndex: 60 }]}
          />
        ))}
        {moving && !still ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.more,
              { left: width / 2 - 24, top: height - (layout.wide ? 60 : 50) },
              NOD,
              { animationPlayState: going ? 'running' : 'paused' } as object,
            ]}
          >
            <Ionicons name="chevron-down" size={24} color={COLORS.beige} />
          </Animated.View>
        ) : null}
        {lit ? (
          <Animated.View
            key={lit.id}
            pointerEvents="none"
            style={[
              styles.tag,
              { left: tagAt(lit.name, lit.tag.x, width) - 110, top: lit.tag.y },
              still ? null : POP,
            ]}
          >
            <View style={styles.name}>
              <Text style={styles.tagText} numberOfLines={1}>
                {lit.name}
              </Text>
              <Ionicons name="chevron-down" size={15} color={COLORS.deepNavy} />
            </View>
          </Animated.View>
        ) : null}
      </Move>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Not a layer of its own: there are things behind the one who stays, and in front. */
  stage: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 'auto' } as object,
  fingers: { zIndex: 60 },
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
  /** His shoulder, which is in the open once everybody has gone. */
  soft: { maskImage: 'linear-gradient(to right, transparent, #000 16%)' } as object,
  dark: { zIndex: 50 },
  more: {
    position: 'absolute',
    zIndex: 61,
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: 220,
    paddingLeft: 16,
    paddingRight: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.beige,
    boxShadow: '0 6px 20px rgba(11,24,32,0.5)',
  } as object,
  tagText: {
    flexShrink: 1,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 24,
    color: COLORS.deepNavy,
  },
});
