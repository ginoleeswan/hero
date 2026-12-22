// Everything there is to do, each with the thing itself in it rather than a picture of one:
// a page from the encyclopedia, posters that open, a family, and two teams about to fight.
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, ORANGE_INK, PAPER_TEXT } from '../../constants/colors';
import { TESTS } from '../../lib/clash/clash';
import type { Person } from '../../lib/landing/circles';
import { FAMILY, FILE, POSTERS, TEAMS, type Poster } from '../../lib/landing/show';
import { TEST_ART, testIcon } from '../clash/clashArt';
import { PAPER_CARD_SURFACE } from '../ui/PaperCard';
import { Text } from '../ui/Text';
import { Reveal } from '../web/Reveal';
import { TeamCard } from '../web/versus/TeamCard';
import { Framed } from './Framed';

const SPRING = cubicBezier(0.3, 1.5, 0.5, 1);
const GAP = { wide: 20, small: 14 };

function Card({
  title,
  line,
  go,
  onOpen,
  children,
  style,
}: {
  title: string;
  line: string;
  /** Where it goes, in words. */
  go: string;
  onOpen: () => void;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.card, style]}>
      <Text role="heading" aria-level={3} style={styles.title}>
        {title}
      </Text>
      <Text style={styles.line}>{line}</Text>
      {children}
      <Pressable
        role="link"
        onPress={onOpen}
        style={({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) => [
          styles.go,
          (hovered || pressed) && styles.goOver,
        ]}
      >
        <Text style={styles.goText}>{go}</Text>
      </Pressable>
    </View>
  );
}

export function Features({
  width,
  onGo,
}: {
  /** Of the column they are in. */
  width: number;
  onGo: (path: string) => void;
}) {
  const wide = width >= 860;
  const gap = wide ? GAP.wide : GAP.small;
  // Seven and five of twelve, and then the other way round.
  const big = wide ? Math.round((width - gap) * 0.56) : width;
  const small = wide ? width - gap - big : width;
  const file = <FileCard width={big} onOpen={() => onGo(`/character/${FILE.who.id}`)} />;
  const screen = <ScreenCard width={small} onGo={onGo} />;
  const family = <FamilyCard width={small} onOpen={() => onGo(FAMILY.path)} />;
  const teams = <TeamsCard width={big} onGo={onGo} />;
  if (!wide) {
    return (
      <View style={{ gap }}>
        {[file, screen, family, teams].map((card, i) => (
          <Reveal key={i}>{card}</Reveal>
        ))}
      </View>
    );
  }
  return (
    <View style={{ gap }}>
      <Reveal style={[styles.row, { gap }]}>
        {file}
        {screen}
      </Reveal>
      <Reveal style={[styles.row, { gap }]}>
        {family}
        {teams}
      </Reveal>
    </View>
  );
}

/** Their painting, and what is known about them beside it, or under it on a phone. */
function FileCard({ width, onOpen }: { width: number; onOpen: () => void }) {
  const wide = width >= 520;
  const art = wide ? { w: 236, h: 420 } : { w: width - 2, h: 280 };
  return (
    <View style={[styles.card, wide ? styles.file : styles.fileSmall, { width }]}>
      <Framed who={FILE.who} w={art.w} h={art.h} round={0} />
      <View style={[styles.about, wide && styles.aboutWide]}>
        <View>
          <Text role="heading" aria-level={3} style={styles.title}>
            The whole story on anyone
          </Text>
          <Text style={styles.line}>
            Powers, origins, real names, first appearances and the things only fans know.
          </Text>
        </View>
        <View style={styles.facts}>
          {FILE.facts.map(([what, is]) => (
            <View key={what}>
              <Text style={styles.what}>{what}</Text>
              <Text style={[styles.is, wide && styles.isWide]}>{is}</Text>
            </View>
          ))}
        </View>
        <View style={styles.stats}>
          {TESTS.map((test, i) => (
            <View
              key={test}
              accessibilityLabel={`${TEST_ART[test].label} ${FILE.stats[i]}`}
              style={styles.stat}
            >
              <Image
                source={{ uri: testIcon(test, 38) }}
                style={styles.icon}
                contentFit="contain"
                accessible={false}
              />
              <Text aria-hidden style={styles.number}>
                {FILE.stats[i]}
              </Text>
            </View>
          ))}
        </View>
        <Pressable role="link" onPress={onOpen} style={styles.go}>
          <Text style={styles.goText}>See Spider-Man’s page</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** From the middle outwards: how far across, how far round, and how far down. */
const FAN = [
  [0, 0, 0],
  [-1, -6, 10],
  [1, 6, 10],
  [-2, -12, 34],
  [2, 12, 34],
];

function ScreenCard({ width, onGo }: { width: number; onGo: (path: string) => void }) {
  const inner = width - 48;
  const w = Math.min(136, Math.round(inner * 0.33));
  const h = Math.round(w * 1.5);
  const step = Math.min(w * 0.66, (inner - w) / 4 - 7);
  return (
    <Card
      title="Every film, show and game"
      line="Who’s in it, the trailer, and where to watch it tonight."
      go="See what’s on"
      onOpen={() => onGo('/explore')}
      style={{ width }}
    >
      <View style={[styles.fan, { height: h + 44 }]}>
        {FAN.map((_, i) => FAN.length - 1 - i).map((i) => (
          <PosterCard
            key={POSTERS[i].id}
            poster={POSTERS[i]}
            w={w}
            h={h}
            x={inner / 2 - w / 2 + FAN[i][0] * step}
            y={6 + FAN[i][2]}
            round={FAN[i][1]}
            onOpen={() => onGo(`/title/${POSTERS[i].id}`)}
          />
        ))}
      </View>
    </Card>
  );
}

function PosterCard({
  poster,
  w,
  h,
  x,
  y,
  round,
  onOpen,
}: {
  poster: Poster;
  w: number;
  h: number;
  x: number;
  y: number;
  round: number;
  onOpen: () => void;
}) {
  const still = useReducedMotion();
  return (
    <Pressable
      role="link"
      accessibilityLabel={poster.title}
      onPress={onOpen}
      style={[styles.at, { left: x, top: y, width: w, height: h }]}
    >
      {({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) => (
        <Animated.View
          style={[
            styles.poster,
            {
              transform: [
                { translateY: hovered && !still ? -14 : 0 },
                { rotate: `${round}deg` },
                { scale: pressed ? 0.97 : 1 },
              ],
              transitionProperty: 'transform',
              transitionDuration: still ? 0 : 320,
              transitionTimingFunction: SPRING,
            } as object,
          ]}
        >
          <Image
            source={{ uri: poster.uri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            accessible={false}
          />
        </Animated.View>
      )}
    </Pressable>
  );
}

/** Three generations, and the lines between them. */
function FamilyCard({ width, onOpen }: { width: number; onOpen: () => void }) {
  const inner = width - 48;
  const size = Math.min(84, Math.round(inner * 0.24));
  const tall = size + 24;
  const drop = 26;
  const across = Math.min(inner - size, size * 3.1) / 2;
  const x = [inner / 2 - across, inner / 2, inner / 2 + across];
  const rows = [0, tall + drop, (tall + drop) * 2];
  const face = (who: Person, cx: number, y: number) => (
    <View key={who.id} style={[styles.at, styles.kin, { left: cx - 60, top: y }]}>
      <Framed who={who} w={size} h={size} round={999} close />
      <Text style={styles.kinName}>{who.name}</Text>
    </View>
  );
  const bar = (key: string, left: number, top: number, w: number, h: number) => (
    <View key={key} style={[styles.at, styles.bar, { left, top, width: w, height: h }]} />
  );
  const [luke, leia, han] = FAMILY.middle;
  const join = rows[1] - drop / 2;
  const wed = (x[1] + x[2]) / 2;
  return (
    <Card
      title="Family trees worth fighting over"
      line="Who’s whose father, and who won’t talk about it."
      go="See the family"
      onOpen={onOpen}
      style={{ width }}
    >
      <View style={[styles.tree, { height: rows[2] + tall }]}>
        {bar('down', inner / 2 - 1, tall, 2, drop / 2)}
        {bar('across', x[0] - 1, join - 1, x[1] - x[0] + 2, 2)}
        {bar('luke', x[0] - 1, join, 2, drop / 2)}
        {bar('leia', x[1] - 1, join, 2, drop / 2)}
        {bar('wed', x[1] + size / 2, rows[1] + size / 2 - 1, x[2] - x[1] - size, 2)}
        {bar('child', wed - 1, rows[1] + size / 2, 2, rows[2] - rows[1] - size / 2)}
        {face(FAMILY.top, inner / 2, rows[0])}
        {face(luke, x[0], rows[1])}
        {face(leia, x[1], rows[1])}
        {face(han, x[2], rows[1])}
        {face(FAMILY.last, wed, rows[2])}
      </View>
    </Card>
  );
}

function TeamsCard({ width, onGo }: { width: number; onGo: (path: string) => void }) {
  const [a, b] = TEAMS;
  return (
    <Card
      title="Build a team of five"
      line="Send them in against anybody else’s, and see who’s left standing."
      go="Pick your five"
      onOpen={() => onGo('/versus/team/draft')}
      style={{ width }}
    >
      <View style={styles.teams}>
        {a && b ? (
          <TeamCard
            a={a}
            b={b}
            width={width - 48}
            onOpen={() => onGo(`/versus/team/${a.id}-vs-${b.id}`)}
          />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  card: { ...PAPER_CARD_SURFACE, borderRadius: 24, padding: 24, overflow: 'hidden' },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 29,
    color: COLORS.navy,
    textWrap: 'balance',
  } as object,
  line: {
    marginTop: 6,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: PAPER_TEXT.muted,
    textWrap: 'pretty',
  } as object,
  go: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center', marginBottom: -12 },
  goOver: { opacity: 0.7 },
  goText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: ORANGE_INK },
  at: { position: 'absolute' },

  file: { flexDirection: 'row', padding: 0, height: 420 },
  fileSmall: { padding: 0 },
  about: { gap: 18, padding: 24 },
  aboutWide: { flex: 1, gap: 0, padding: 28, paddingBottom: 24, justifyContent: 'space-between' },
  facts: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  what: { fontFamily: 'Nunito_700Bold', fontSize: 12, lineHeight: 16, color: PAPER_TEXT.faint },
  is: { fontFamily: 'Flame-Regular', fontSize: 15, lineHeight: 20, color: COLORS.navy },
  isWide: { fontSize: 18, lineHeight: 24 },
  stats: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { alignItems: 'center' },
  icon: { width: 38, height: 38 },
  number: { fontFamily: 'Flame-Regular', fontSize: 15, lineHeight: 20, color: COLORS.navy },

  fan: { marginTop: 18, flexGrow: 1 },
  poster: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 12,
    borderCurve: 'continuous',
    backgroundColor: COLORS.navy,
    boxShadow: '0 12px 24px -10px rgba(11,24,32,0.55)',
  } as object,

  tree: { marginTop: 20, marginBottom: 6 },
  kin: { width: 120, alignItems: 'center' },
  kinName: {
    marginTop: 4,
    fontFamily: 'Flame-Regular',
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.navy,
  },
  bar: { backgroundColor: 'rgba(41,60,67,0.35)' },
  teams: { marginTop: 18, marginBottom: 6, flexGrow: 1, justifyContent: 'center' },
});
