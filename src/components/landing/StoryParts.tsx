// The four things there are to do with somebody, each around him on the stage: his page, who
// he knows, what he is in, and his family. Where and when is lib/landing/story.
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { COLORS, INK_TEXT } from '../../constants/colors';
import { TESTS } from '../../lib/clash/clash';
import { flameWidth } from '../../lib/game/fit';
import { passing, type Key } from '../../lib/landing/scroll';
import type { Poster } from '../../lib/landing/leads';
import { orbit, SAYS, WHEN, type Kin, type StoryLayout } from '../../lib/landing/story';
import { boxStyle } from '../game/packet/GuessField';
import { TEST_ART, testIcon } from '../clash/clashArt';
import { Text } from '../ui/Text';
import { runOut } from './Bust';
import { CallButton } from './CallButton';
import { cutout, sized } from './cutout';
import { Move } from './Scrub';

/** What this part of it is, over him, and where it goes, under him. */
export function Words({
  at,
  part,
  onGo,
}: {
  at: StoryLayout;
  part: keyof typeof SAYS;
  onGo: () => void;
}) {
  const { head, go, wide, lead } = at;
  const [from, to] = WHEN[part];
  const { title, line, go: label } = SAYS[part];
  return (
    <>
      <View pointerEvents="none" style={[styles.words, boxStyle(head)]}>
        <Move keys={passing(from, to - 0.02, { by: 30, out: 0.14 })}>
          <Text
            role="heading"
            aria-level={2}
            style={[
              styles.title,
              wide ? styles.one : styles.two,
              { fontSize: head.size, lineHeight: head.step },
            ]}
          >
            {title}
          </Text>
        </Move>
        <Move keys={passing(from + 0.05, to - 0.04, { by: 30, out: 0.14 })}>
          <Text style={[styles.line, wide && styles.lineWide]}>{line}</Text>
        </Move>
      </View>
      <Move
        keys={passing(from + 0.12, to - 0.04, { by: 20, out: 0.12 })}
        style={[styles.go, boxStyle(go)]}
      >
        <CallButton
          label={typeof label === 'string' ? label : label(lead.name)}
          quiet
          onPress={onGo}
        />
      </Move>
    </>
  );
}

/** Both of his names, one after the other, going by behind him. */
export function Named({ at }: { at: StoryLayout }) {
  const { wide, width, named, lead } = at;
  const { size, y } = named;
  const gap = size * 0.9;
  const [first, second] = lead.names.map((name) => flameWidth(name) * size * 1.03);
  const [from, to] = WHEN.file;
  const enter = wide ? width * 0.86 : width * 0.9;
  const keys: Key[] = [
    [from - 0.14, { x: enter, o: 0 }, 'linear'],
    [from + 0.04, { x: enter - (enter + first + gap + second) * 0.14, o: 1 }, 'linear'],
    [to - 0.06, { x: -(first + gap + second) * 0.9, o: 1 }, 'linear'],
    [to + 0.06, { x: -(first + gap + second), o: 0 }],
  ];
  return (
    <Move keys={keys} pointerEvents="none" style={[styles.named, { top: y }]}>
      <Text aria-hidden style={[styles.huge, { fontSize: size, lineHeight: size * 1.24 }]}>
        {lead.names[0]}
        <Text style={{ fontSize: size, letterSpacing: gap }}> </Text>
        {lead.names[1]}
      </Text>
    </Move>
  );
}

/** What is known about him: three facts and six numbers. */
export function File({ at }: { at: StoryLayout }) {
  const { facts, wide, width, lead } = at;
  const [from, to] = WHEN.file;
  const each = (i: number, by = 24) => passing(from + 0.2 + i * 0.04, to - 0.04, { by, out: 0.14 });
  return (
    <>
      <View style={[styles.facts, wide && styles.factsWide, boxStyle(facts.left)]}>
        {lead.facts.map(([what, is], i) => (
          <Move key={what} keys={each(i)}>
            <Text style={[styles.what, wide && styles.whatWide]}>{what}</Text>
            <Text style={[styles.is, wide && styles.isWide, width < 360 && styles.isTight]}>
              {is}
            </Text>
          </Move>
        ))}
      </View>
      <View style={[styles.stats, wide && styles.statsWide, boxStyle(facts.right)]}>
        {TESTS.map((test, i) => (
          <Move key={test} keys={each(i * 0.7 + 1.4)} style={wide ? styles.statWide : styles.stat}>
            <Image
              source={{ uri: testIcon(test, wide ? 52 : 40) }}
              style={wide ? styles.iconWide : styles.icon}
              contentFit="contain"
              accessible={false}
            />
            <View accessibilityLabel={`${TEST_ART[test].label} ${lead.stats[i]}`}>
              {wide ? <Text style={styles.whatWide}>{TEST_ART[test].label}</Text> : null}
              <Text style={[styles.number, wide && styles.isWide]}>{lead.stats[i]}</Text>
            </View>
          </Move>
        ))}
      </View>
    </>
  );
}

/** What he is in, going round him. Behind him and in front of him are two layers. */
export function Films({
  at,
  front,
  onOpen,
}: {
  at: StoryLayout;
  front: boolean;
  onOpen: (path: string) => void;
}) {
  const { ring, lead } = at;
  const [from, to] = WHEN.films;
  return lead.films.map((film, i) => {
    const way = orbit(i, lead.films.length, ring);
    const keys = way.map((k): Key => {
      const come = Math.min(1, Math.max(0, (k.at - from - 0.02) / 0.14));
      const go = Math.min(1, Math.max(0, (to - 0.02 - k.at) / 0.12));
      const here = k.front === front ? 1 : 0;
      return [
        k.at,
        { x: k.x, y: k.y, s: k.s, r: (k.x / ring.reach) * 7, o: here * come * go * (front ? 1 : 0.5) }, // prettier-ignore
        'linear',
      ];
    });
    return (
      <Move
        key={film.id}
        keys={keys}
        pointerEvents={front ? 'box-none' : 'none'}
        style={[
          styles.at,
          { left: ring.x - ring.w / 2, top: ring.y - ring.h / 2, width: ring.w, height: ring.h },
        ]}
      >
        <PosterCard film={film} front={front} onOpen={onOpen} />
      </Move>
    );
  });
}

function PosterCard({
  film,
  front,
  onOpen,
}: {
  film: Poster;
  front: boolean;
  onOpen: (path: string) => void;
}) {
  const picture = (
    <Image
      source={{ uri: film.uri }}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      accessible={false}
    />
  );
  if (!front) return <View style={styles.poster}>{picture}</View>;
  return (
    <Pressable
      role="link"
      accessibilityLabel={film.title}
      onPress={() => onOpen(`/title/${film.id}`)}
      style={styles.poster}
    >
      {picture}
    </Pressable>
  );
}

/** Everybody at home, as they would be on a poster. */
export function Family({ at }: { at: StoryLayout }) {
  const [from, to] = WHEN.family;
  return at.kin.map((kin, i) => (
    <Relative key={kin.id} at={at} kin={kin} i={i} span={[from, to]} />
  ));
}

function Relative({
  at,
  kin: { id, name, word, spot, tag, z, way, gone },
  i,
  span: [from, to],
}: {
  at: StoryLayout;
  kin: Kin;
  i: number;
  span: readonly [number, number];
}) {
  const { width, wide } = at;
  const begin = from + 0.04 + i * 0.06;
  const leave = to - 0.22;
  return (
    <>
      <Move
        pointerEvents="none"
        keys={[
          [begin, { x: way * width * 0.4, y: way === 0 ? 160 : 70, s: 1.12, o: 0 }, 'cubic-bezier(0.16, 1, 0.3, 1)'], // prettier-ignore
          [begin + 0.34, { x: 0, y: 0, s: 1, o: 1 }, 'linear'],
          [leave, { x: way * -3, y: -6 }],
          [to, { x: way * width * 0.5, y: way === 0 ? 220 : 60, s: 1.2, o: 0 }],
        ]}
        style={[styles.at, boxStyle(spot), { zIndex: 30 + z }]}
      >
        <View style={[StyleSheet.absoluteFill, styles.shaded]}>
          <Image
            source={{ uri: sized(id, spot.w) }}
            placeholder={{ uri: cutout(id) }}
            placeholderContentFit="fill"
            style={[
              StyleSheet.absoluteFill,
              spot.flip && styles.flip,
              runOut(gone, spot.h, spot.painted),
            ]}
            contentFit="fill"
            accessible={false}
          />
        </View>
      </Move>
      <Move
        pointerEvents="none"
        keys={passing(begin + 0.24, leave + 0.1, { by: 16, out: 0.1 })}
        style={[styles.tag, { left: tag.x - tag.w / 2, top: tag.y, width: tag.w }]}
      >
        <Text
          style={[styles.kinName, wide && styles.kinNameWide, width < 360 && styles.kinNameTight]}
        >
          {name}
        </Text>
        <Text style={[styles.word, wide && styles.wordWide, styles.kinWord]}>{word}</Text>
      </Move>
    </>
  );
}

/** A layer of the stage, so high up it. */
export const Layer = ({ z, children }: { z: number; children: ReactNode }) => (
  <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: z }]}>
    {children}
  </View>
);

const SHADE = '0 1px 14px rgba(11,24,32,0.9)';
const styles = StyleSheet.create({
  at: { position: 'absolute' },
  words: { position: 'absolute', zIndex: 80, alignItems: 'center' },
  title: { fontFamily: 'Flame-Regular', color: COLORS.beige, textAlign: 'center' },
  one: { whiteSpace: 'nowrap' } as object,
  two: { textWrap: 'balance' } as object,
  line: {
    marginTop: 8,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: 'rgba(245,235,220,0.84)',
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
  lineWide: { fontSize: 18, lineHeight: 27 },
  go: { position: 'absolute', zIndex: 82, alignItems: 'center' },

  named: { position: 'absolute', left: 0 },
  huge: { fontFamily: 'Flame-Regular', color: COLORS.beige, whiteSpace: 'nowrap' } as object,

  facts: {
    position: 'absolute',
    zIndex: 78,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  factsWide: { flexDirection: 'column', gap: 20, justifyContent: 'flex-start' },
  what: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 17, color: INK_TEXT.muted },
  whatWide: { fontFamily: 'Nunito_700Bold', fontSize: 15, lineHeight: 20, color: INK_TEXT.muted },
  is: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 22, color: COLORS.beige },
  isWide: { fontSize: 30, lineHeight: 37 },
  isTight: { fontSize: 14.5, lineHeight: 20 },
  stats: {
    position: 'absolute',
    zIndex: 78,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statsWide: { flexWrap: 'wrap', alignContent: 'flex-start', rowGap: 20 },
  stat: { alignItems: 'center', width: 48 },
  statWide: { flexDirection: 'row', alignItems: 'center', gap: 12, width: '48%' },
  icon: { width: 40, height: 40 },
  iconWide: { width: 52, height: 52 },
  number: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 22, color: COLORS.beige },

  word: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, lineHeight: 17, textAlign: 'center' },
  wordWide: { fontSize: 15, lineHeight: 21 },

  poster: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    borderRadius: 12,
    borderCurve: 'continuous',
    backgroundColor: COLORS.navy,
    boxShadow: '0 18px 34px -10px rgba(11,24,32,0.75)',
  } as object,

  flip: { transform: [{ scaleX: -1 }] },
  // Not on what has the mask: that would end the shadow where the picture does, in a line.
  shaded: { filter: 'drop-shadow(0 0 18px rgba(11,24,32,0.8))' } as object,
  tag: { position: 'absolute', zIndex: 60, alignItems: 'center' },
  kinName: {
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 22,
    color: COLORS.beige,
    textAlign: 'center',
    textShadow: SHADE,
  } as object,
  kinNameTight: { fontSize: 15, lineHeight: 19 },
  kinNameWide: { fontSize: 23, lineHeight: 29 },
  kinWord: { color: '#ffb27a', textShadow: SHADE } as object,
});
