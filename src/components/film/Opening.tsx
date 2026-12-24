// The first screen of a film, laid out by lib/film/opening. The poster is there from the
// start, on its own and as big as it goes, and when it is known who is in the film it moves
// over for them. Tap anybody and it is them you find out about. On the web they part as you
// scroll away.
import { useMemo, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../constants/colors';
import { openingLayout, type OpeningLayout, type StandingFace } from '../../lib/film/opening';
import type { Face as Somebody, Sides } from '../../lib/film/people';
import type { Box } from '../../lib/game/packetLayout';
import type { Key } from '../../lib/landing/scroll';
import { boxStyle } from '../game/packet/GuessField';
import { cutout } from '../landing/cutout';
import { INK, ink } from '../landing/light';
import { Move, Passing } from '../landing/Scrub';
import { RadialBloom } from '../ui/RadialBloom';
import { Text } from '../ui/Text';
import { faceUri } from './faceUri';

const WEB = Platform.OS === 'web';
const SETTLE = cubicBezier(0.16, 1, 0.3, 1);
const SPRING = cubicBezier(0.3, 1.5, 0.5, 1);
const walkOn = (from: number) => ({
  from: { opacity: 0, transform: [{ translateX: from }] },
  to: { opacity: 1, transform: [{ translateX: 0 }] },
});
const [FROM_LEFT, FROM_RIGHT] = [walkOn(-90), walkOn(90)];
const FADE_UP = {
  animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
  animationDuration: 900,
  animationTimingFunction: 'ease-out',
  animationFillMode: 'backwards',
} as object;

export const smaller = (uri: string) => uri.replace(/\/t\/p\/w\d+\//, '/t/p/w92/');

/** Moves with the scroll on the web. The app has a stage that only scrolls. */
function Part({
  keys,
  style,
  children,
}: {
  keys: Key[];
  style?: React.ComponentProps<typeof View>['style'];
  children: ReactNode;
}) {
  if (!WEB)
    return (
      <View pointerEvents="box-none" style={style}>
        {children}
      </View>
    );
  return (
    <Move keys={keys} style={style}>
      {children}
    </Move>
  );
}

function Stage({
  still,
  rest,
  height,
  children,
}: {
  still: boolean;
  rest: number;
  height: number;
  children: ReactNode;
}) {
  if (!WEB) return <View style={[styles.stage, { height }]}>{children}</View>;
  return (
    <Passing opens still={still} rest={rest} style={[styles.stage, { height }]}>
      {children}
    </Passing>
  );
}

/** What the poster looks like out of focus, which is the light everybody is standing in. */
function Glow({
  uri,
  light,
  still,
}: {
  uri: string;
  light: OpeningLayout['light'];
  still: boolean;
}) {
  const { x, y, r } = light;
  const at = { left: x - r, top: y - r * 0.9, width: r * 2, height: r * 1.8 };
  return (
    <Animated.View pointerEvents="none" style={[styles.at, at, still ? null : FADE_UP]}>
      <Image
        source={{ uri: smaller(uri) }}
        style={[StyleSheet.absoluteFill, styles.glow]}
        contentFit="cover"
        blurRadius={WEB ? 0 : 14}
        accessible={false}
      />
      {WEB ? null : (
        <>
          <LinearGradient
            colors={[INK, ink(0.2), ink(0.2), INK]}
            locations={[0.02, 0.34, 0.6, 0.98]}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={[ink(0.8), ink(0), ink(0), ink(0.8)]}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </>
      )}
    </Animated.View>
  );
}

/** The poster on its own, seen from where it ends up. */
function fromAlone(alone: Box, to: Box) {
  const scale = alone.w / to.w;
  return {
    animationName: {
      from: {
        transform: [
          { translateX: alone.x + alone.w / 2 - (to.x + to.w / 2) },
          { translateY: alone.y + alone.h / 2 - (to.y + to.h / 2) },
          { scale },
        ],
      },
      to: { transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] },
    },
    animationDuration: 900,
    animationTimingFunction: SETTLE,
    animationFillMode: 'backwards',
  } as object;
}

function Figure({ face, lit, still }: { face: StandingFace; lit: boolean; still: boolean }) {
  const { spot, side, place, open } = face;
  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        still
          ? null
          : ({
              animationName: side === 'left' ? FROM_LEFT : FROM_RIGHT,
              animationDuration: 1000,
              animationDelay: 120 + place * 100,
              animationTimingFunction: SETTLE,
              animationFillMode: 'backwards',
            } as object),
      ]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [{ translateY: lit ? -6 : 0 }, { scale: lit ? 1.025 : 1 }],
            transitionProperty: 'transform',
            transitionDuration: still ? 0 : 320,
            transitionTimingFunction: SPRING,
          } as object,
          WEB && styles.lit,
        ]}
      >
        <Image
          source={{ uri: faceUri(face.id, spot.w) }}
          placeholder={WEB ? { uri: cutout(face.id) } : undefined}
          placeholderContentFit="fill"
          contentFit="fill"
          style={[
            StyleSheet.absoluteFill,
            spot.flip && styles.flip,
            WEB && (open ? styles.open : styles.worn),
          ]}
          accessible={false}
        />
      </Animated.View>
    </Animated.View>
  );
}

export function Opening({
  width,
  height,
  top,
  title,
  line,
  facts,
  posterUrl,
  behind,
  sides,
  onMeet,
  children,
}: {
  width: number;
  height: number;
  top: number;
  title: string;
  line: string | null;
  facts: string[];
  posterUrl: string | null;
  /** A picture from it, for when there is nobody to stand there. */
  behind: string | null;
  /** Null until it is known who is in it. */
  sides: Sides | null;
  onMeet: (who: Somebody) => void;
  /** What there is to do about it. */
  children?: ReactNode;
}) {
  const still = useReducedMotion();
  const [over, setOver] = useState<string | null>(null);
  const hasFacts = facts.length > 0;
  const l = useMemo(
    () =>
      openingLayout({
        width,
        height,
        top,
        title,
        line,
        facts: hasFacts,
        poster: posterUrl !== null,
        sides: sides ?? [[], []],
      }),
    [width, height, top, title, line, hasFacts, posterUrl, sides],
  );
  const lit = l.faces.find((f) => f.id === over);
  // How far down the dark under them nothing is left of anybody. Under the buttons, on a phone.
  const [first] = l.faces;
  const chin = first ? first.touch.y + first.touch.h : 0;
  const out = l.wide ? 1 : Math.min(1, Math.max(0.3, (l.buttons.y - chin) / (l.height - chin)));
  // At the top of the page this much of it has gone by already.
  const rest = height / (l.height + height);
  const by = (share: number) => rest + (1 - rest) * share;
  const leaving = (y: number): Key[] => [
    [by(0), {}, 'linear'],
    [by(0.5), { y, o: 1 }],
    [by(0.8), { y: y * 1.5, o: 0 }],
  ];
  const apart = ({ side, place }: StandingFace): Key[] => {
    const out = (side === 'left' ? -1 : 1) * width * (0.1 + place * 0.05);
    return [
      [by(0.04), {}, 'linear'],
      [by(1), { x: out, y: 30, s: 1.08 }],
    ];
  };

  return (
    <Stage still={still} rest={rest} height={l.height}>
      {posterUrl ? <Glow uri={posterUrl} light={l.light} still={still} /> : null}
      {!posterUrl && l.faces.length > 0 ? <Lamp light={l.light} /> : null}

      {behind ? (
        <Part
          keys={[
            [by(0), { s: 1.04 }, 'linear'],
            [by(1), { s: 1.14, y: 40 }],
          ]}
          style={[styles.at, styles.behind, { height: l.height }]}
        >
          <Animated.View style={[StyleSheet.absoluteFill, still ? null : FADE_UP]}>
            <Image
              source={{ uri: behind }}
              style={[StyleSheet.absoluteFill, styles.scene]}
              contentFit="cover"
              accessible={false}
            />
          </Animated.View>
          {WEB ? null : (
            <LinearGradient
              colors={[ink(0.72), ink(0.3), INK]}
              locations={[0, 0.5, 0.96]}
              style={StyleSheet.absoluteFill}
            />
          )}
        </Part>
      ) : null}

      {l.faces.map((face) => (
        <Part
          key={face.id}
          keys={apart(face)}
          style={[styles.at, boxStyle(face.spot), { zIndex: 20 + face.place }]}
        >
          <Figure face={face} lit={face.id === over} still={still} />
        </Part>
      ))}

      {/* Nobody has a bottom edge. */}
      {l.faces.length > 0 ? (
        <LinearGradient
          pointerEvents="none"
          colors={[ink(0), ink(0.82), INK, INK]}
          locations={[0, out * 0.62, out, 1]}
          style={[
            styles.at,
            styles.dark,
            {
              top: chin - 4,
              height: Math.max(80, l.height - chin + 4),
            },
          ]}
        />
      ) : (
        // Nor does the light.
        <LinearGradient
          pointerEvents="none"
          colors={[ink(0), ink(0.7), INK]}
          locations={[0, 0.6, 1]}
          style={[styles.at, styles.dark, { top: l.buttons.y - 40, bottom: 0 }]}
        />
      )}

      {l.poster && posterUrl ? (
        <Part
          keys={[
            [by(0), {}, 'linear'],
            [by(1), { y: 56, s: 0.95 }],
          ]}
          style={[styles.at, boxStyle(l.poster), { zIndex: l.wide ? 25 : 45 }]}
        >
          <Animated.View
            // It is where it was until there is somewhere else for it to be.
            key={sides ? 'there' : 'alone'}
            style={[
              StyleSheet.absoluteFill,
              styles.poster,
              l.alone && sides && !still && l.poster !== l.alone
                ? fromAlone(l.alone, l.poster)
                : null,
            ]}
          >
            <Image
              source={{ uri: posterUrl }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              priority="high"
              accessibilityLabel={`The poster for ${title}`}
            />
          </Animated.View>
        </Part>
      ) : null}

      <Part keys={leaving(-30)} style={[styles.centre, boxStyle(l.title)]}>
        <Text
          role="heading"
          aria-level={1}
          style={[styles.title, { fontSize: l.title.size, lineHeight: l.title.step }]}
        >
          {l.title.lines.join('\n')}
        </Text>
      </Part>
      {line ? (
        <Part keys={leaving(-24)} style={[styles.centre, boxStyle(l.line)]}>
          <Text style={[styles.line, l.wide && styles.lineWide]} numberOfLines={3}>
            {line}
          </Text>
        </Part>
      ) : null}
      {hasFacts ? (
        <Part keys={leaving(-18)} style={[styles.centre, styles.facts, boxStyle(l.facts)]}>
          {facts.map((fact, i) => (
            <View key={fact} style={styles.fact}>
              {i > 0 ? <View style={styles.dot} /> : null}
              <Text style={[styles.factText, l.wide && styles.factWide]}>{fact}</Text>
            </View>
          ))}
        </Part>
      ) : null}

      {l.faces.map((face) => (
        <Pressable
          key={face.id}
          role="link"
          accessibilityLabel={face.name}
          onPress={() => onMeet(face)}
          onHoverIn={() => setOver(face.id)}
          onHoverOut={() => setOver((id) => (id === face.id ? null : id))}
          onFocus={() => setOver(face.id)}
          onBlur={() => setOver(null)}
          style={[styles.touch, boxStyle(face.touch)]}
        />
      ))}
      {lit ? (
        <View
          pointerEvents="none"
          style={[
            styles.tag,
            { left: Math.max(8, Math.min(width - 208, lit.tag.x - 100)), top: lit.tag.y },
          ]}
        >
          <Text style={styles.tagText} numberOfLines={1}>
            {lit.name}
          </Text>
        </View>
      ) : null}

      <View pointerEvents="box-none" style={[styles.buttons, boxStyle(l.buttons)]}>
        {children}
      </View>
    </Stage>
  );
}

/** A film with no poster still has a light on. */
function Lamp({ light: { x, y, r } }: { light: OpeningLayout['light'] }) {
  if (!WEB) {
    // Goes out well before the edge of its box, so the box is that much bigger.
    const size = r * 2.6;
    return (
      <RadialBloom
        color="#ee6420"
        opacity={0.8}
        size={size}
        style={[styles.at, { left: x - size / 2, top: y - size / 2 }]}
      />
    );
  }
  return (
    <View
      pointerEvents="none"
      style={[styles.at, styles.lamp, { left: x - r, top: y - r * 0.9, width: r * 2, height: r * 1.8 }]} // prettier-ignore
    />
  );
}

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    backgroundColor: INK,
    ...Platform.select({ web: { overflow: 'clip' } as object, default: { overflow: 'hidden' } }),
  } as object,
  at: { position: 'absolute' },
  glow: Platform.select({
    web: {
      filter: 'blur(64px) saturate(1.7) brightness(1.12)',
      maskImage: 'radial-gradient(closest-side, #000 8%, rgba(0,0,0,0.6) 50%, transparent 98%)',
    } as object,
    default: { opacity: 0.9 },
  }) as object,
  lamp: Platform.select({
    web: {
      backgroundImage:
        'radial-gradient(closest-side, rgba(238,100,32,0.92), rgba(166,44,18,0.8) 38%, rgba(74,21,24,0.6) 66%, rgba(74,21,24,0) 100%)',
    } as object,
    default: {},
  }) as object,
  behind: { left: 0, right: 0, top: 0 },
  scene: Platform.select({
    web: {
      opacity: 0.8,
      maskImage:
        'linear-gradient(to bottom, rgba(0,0,0,0.1), rgba(0,0,0,0.2) 24%, rgba(0,0,0,0.76) 46%, rgba(0,0,0,0.66) 66%, transparent 92%)',
    } as object,
    default: {},
  }) as object,
  flip: { transform: [{ scaleX: -1 }] },
  lit: { filter: 'drop-shadow(0 0 20px rgba(11,24,32,0.6))' } as object,
  /** The straight edge at the back of the painting, behind whoever is in front of it. */
  worn: { maskImage: 'linear-gradient(to right, transparent, #000 4%, #000 96%, transparent)' } as object, // prettier-ignore
  /** Out in the open, where the light does not get to. */
  open: { maskImage: 'linear-gradient(to right, transparent 1%, rgba(0,0,0,0.5) 16%, #000 42%)' } as object, // prettier-ignore
  dark: { left: 0, right: 0, zIndex: 40 },
  poster: {
    borderRadius: 12,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: '#14262f',
    boxShadow: '0 24px 60px rgba(4,10,14,0.6)',
  },
  centre: { position: 'absolute', alignItems: 'center', justifyContent: 'center', zIndex: 50 },
  title: { fontFamily: 'Flame-Regular', color: COLORS.beige, textAlign: 'center' },
  line: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 22,
    color: INK_TEXT.primary,
    textAlign: 'center',
    ...Platform.select({ web: { textWrap: 'balance' } as object, default: {} }),
  } as object,
  lineWide: { fontSize: 18, lineHeight: 26 },
  facts: { flexDirection: 'row' },
  fact: { flexDirection: 'row', alignItems: 'center' },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 4,
    marginHorizontal: 9,
    backgroundColor: INK_TEXT.faint,
  },
  factText: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, lineHeight: 20, color: INK_TEXT.muted },
  factWide: { fontSize: 14.5 },
  touch: {
    position: 'absolute',
    zIndex: 44,
    ...Platform.select({ web: { cursor: 'pointer', outlineStyle: 'none' } as object, default: {} }),
  } as object,
  tag: { position: 'absolute', width: 200, alignItems: 'center', zIndex: 61 },
  tagText: {
    overflow: 'hidden',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.beige,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 24,
    color: COLORS.deepNavy,
  },
  buttons: {
    position: 'absolute',
    zIndex: 60,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
  },
});
