// Their whole story as a collector's set: a chapter to a book, thicker the more there is in it,
// and one picture across the backs of all of them. They come together as they go by, and so does
// the picture. Any of them comes up out of the row, and opens at that chapter.
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS } from '../../../constants/colors';
import {
  minutesOf,
  peeking,
  spineOf,
  takes,
  THICK,
  thickness,
  type Chapter,
} from '../../../lib/character/chapters';
import { emblemsOf } from '../../../lib/character/drawings';
import { across, snapped, titled, type Cast } from '../../../lib/character/spines';
import { whole } from '../../../lib/debate/stand';
import { lightOf } from '../../../lib/debate/light';
import { groundOf } from '../../../lib/profile/star';
import { faceUri } from '../../film/faceUri';
import { boxStyle } from '../../game/packet/GuessField';
import { runOut } from '../../landing/Bust';
import { GRAIN, ink, lamp } from '../../landing/light';
import { Move, Passing } from '../../landing/Scrub';
import { Text } from '../../ui/Text';
import { useFlame, widthInFlame } from './flame';
import { Sticker } from './PowerStage';
import type { Column } from './parts';

/** How tall they are, how much of that is the picture, and the biggest a title can be. */
const SIZE = {
  wide: { tall: 396, art: 226, title: 20 },
  phone: { tall: 336, art: 190, title: 17 },
  // With nobody to paint on them, what each one is about is on it instead.
  plain: { tall: 316, art: 92, title: 20 },
};
/** Under the title: which one it is. */
const FOOT = 38;
const emblem = (across: number) => Math.min(66, across - 14);
/** How far one of them comes up. There is this much more of it behind the edge of the shelf. */
const UP = 14;
/** How far apart they are to begin with, and when they are together: once all of them shows. */
const APART = 22;
const CLOSED = 0.3;

/** Round, the way the back of a book is, with a line of light along the top of it. */
const ROUND =
  'linear-gradient(to bottom, rgba(245,235,220,0.3), rgba(245,235,220,0) 2px), ' +
  'linear-gradient(90deg, rgba(4,10,14,0.66) 0, rgba(4,10,14,0.2) 2px, rgba(255,255,255,0.13) 6px, rgba(255,255,255,0.05) 38%, rgba(4,10,14,0) 62%, rgba(4,10,14,0.16) calc(100% - 7px), rgba(4,10,14,0.5) calc(100% - 1.5px), rgba(4,10,14,0.82) 100%)';

interface Touch {
  pressed: boolean;
  hovered?: boolean;
  focused?: boolean;
}

export function Shelf({
  c,
  id,
  cast,
  chapters,
  onOpen,
}: {
  c: Column;
  id: string;
  cast: Cast;
  chapters: Chapter[];
  onOpen: (chapter: Chapter) => void;
}) {
  const still = useReducedMotion();
  const ready = useFlame();
  const set = useMemo(() => {
    const widths = snapped(
      peeking(
        thickness(chapters, c.wide ? THICK.wide : THICK.phone, { room: c.column, gap: 0 }),
        c.column + c.edge,
      ),
    );
    const size = c.wide ? SIZE.wide : SIZE.phone;
    const picture = across(id, cast, { widths, art: size.art, room: c.column });
    return { widths, picture, ...(picture ? size : SIZE.plain) };
  }, [chapters, cast, c.wide, c.column, c.edge, id]);
  const { widths, picture, tall, art } = set;
  const titles = useMemo(
    () =>
      chapters.map((chapter, i) =>
        titled(spineOf(chapter.title), {
          long: tall - art - FOOT - 20,
          across: widths[i] - 12,
          // There is more room to say it on a thick one.
          most: Math.min(set.title * 1.4, Math.max(set.title, widths[i] * 0.17)),
          measure: widthInFlame,
        }),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `ready` is when everything measures as something else
    [chapters, widths, tall, art, set.title, ready],
  );
  const emblems = useMemo(
    () => (picture ? null : emblemsOf(chapters.map((chapter) => chapter.title))),
    [picture, chapters],
  );
  const light = lightOf(groundOf(id));
  // Straight from a lamp to ink is mud. It goes by way of its own colour, nearly out.
  const foot = `color-mix(in srgb, ${light[3]} 30%, ${ink(1)})`;
  const total = widths.reduce((a, b) => a + b, 0);
  const lit = picture?.light ?? { x: total / 2, y: tall * 0.3 };
  const reach = `${Math.max(c.wide ? 620 : 420, total * 0.52)}px ${tall}px`;
  // From the middle, and no further than the edge of what they are in. More of them than there is
  // room for come in from the side they carry on to.
  const last = widths.length - 1;
  const fits = total <= c.column;
  const apart = fits ? Math.min(APART, (c.edge * 2) / Math.max(1, last)) : APART;
  const starts = widths.map((_, i) => widths.slice(0, i).reduce((a, b) => a + b, 0));

  return (
    <Passing still={still}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ height: tall + UP }}
        contentContainerStyle={{ paddingHorizontal: c.edge }}
      >
        {chapters.map((chapter, i) => {
          const [x, w] = [starts[i], widths[i]];
          const { lines, size } = titles[i];
          const long = takes(minutesOf(chapter.words));
          return (
            <Move
              key={chapter.title}
              keys={[
                [0.06, { x: apart * (fits ? i - last / 2 : i) }],
                [CLOSED, { x: 0 }],
              ]}
            >
              <View style={[styles.slot, { height: tall + UP }]}>
                <Pressable
                  role="link"
                  accessibilityLabel={long ? `${chapter.title}, ${long}` : chapter.title}
                  onPress={() => onOpen(chapter)}
                  style={({ pressed, hovered, focused }: Touch) => [
                    styles.book,
                    {
                      width: w,
                      height: tall + UP,
                      backgroundColor: light[3],
                      backgroundImage: lamp(`${lit.x - x}px ${lit.y}px`, reach, light),
                    } as object,
                    (hovered || pressed || focused) && styles.out,
                  ]}
                >
                  {picture?.seats.map(({ id: who, spot, eyes }, n) =>
                    spot.x < x + w && spot.x + spot.w > x ? (
                      <Image
                        key={who}
                        source={{ uri: faceUri(who, spot.w) }}
                        style={[
                          styles.at,
                          boxStyle({ ...spot, x: spot.x - x }),
                          spot.flip && styles.flip,
                          n > 0 && styles.behind,
                          runOut(
                            Math.min(spot.h, tall - spot.y),
                            spot.h,
                            spot.painted,
                            whole(who) ? eyes - spot.y : null,
                          ),
                        ]}
                        contentFit="fill"
                        accessible={false}
                      />
                    ) : null,
                  )}
                  <View
                    style={[
                      styles.over,
                      {
                        backgroundImage: `${ROUND}, linear-gradient(to bottom, color-mix(in srgb, ${foot} 0%, transparent) ${art - 56}px, color-mix(in srgb, ${foot} 66%, transparent) ${art + 22}px, color-mix(in srgb, ${foot} 88%, transparent) ${tall}px)`,
                      } as object,
                    ]}
                  />
                  <View style={[styles.over, styles.cloth]} />
                  {emblems ? (
                    <View
                      style={[
                        styles.emblem,
                        { left: (w - emblem(w)) / 2, width: emblem(w), height: emblem(w) },
                      ]}
                    >
                      <Sticker name={emblems[i]} />
                    </View>
                  ) : null}
                  <View style={[styles.title, { top: art + 10, height: tall - art - FOOT - 20 }]}>
                    <Text style={[styles.said, { fontSize: size, lineHeight: size * 1.16 }]}>
                      {lines.join('\n')}
                    </Text>
                  </View>
                  <View style={[styles.foot, { top: tall - FOOT }]}>
                    <Text style={styles.which}>{i + 1}</Text>
                  </View>
                </Pressable>
              </View>
            </Move>
          );
        })}
      </ScrollView>
      <View style={styles.board} />
    </Passing>
  );
}

const styles = StyleSheet.create({
  // Not `hidden`: that can still be scrolled, and is, by a keyboard on its way to one of them.
  slot: { paddingTop: UP, overflow: 'clip' } as object,
  book: {
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    overflow: 'hidden',
    // Inside of it, or the ones on either side are over it.
    outlineOffset: -4,
    transitionProperty: 'transform',
    transitionDuration: '260ms',
    transitionTimingFunction: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
  } as object,
  out: { transform: [{ translateY: -UP }] },
  at: { position: 'absolute' },
  flip: { transform: [{ scaleX: -1 }] },
  // Out of the light.
  behind: { filter: 'brightness(0.78) saturate(0.92)' } as object,
  over: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  cloth: { backgroundImage: GRAIN, opacity: 0.16, mixBlendMode: 'overlay' } as object,
  emblem: { position: 'absolute', top: 20 },
  title: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  said: {
    fontFamily: 'Flame-Regular',
    color: COLORS.beige,
    whiteSpace: 'pre',
    writingMode: 'vertical-rl',
  } as object,
  foot: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: 'rgba(245,235,220,0.34)',
  },
  which: { fontFamily: 'Flame-Regular', fontSize: 15, lineHeight: 20, color: COLORS.beige },
  // The edge of the shelf, with what is on it dark along the top.
  board: {
    height: 12,
    backgroundImage:
      'linear-gradient(to bottom, rgba(41,60,67,0.46), rgba(41,60,67,0) 5px), linear-gradient(rgba(150,108,52,0.2), rgba(150,108,52,0.2))',
    boxShadow: '0 12px 14px -8px rgba(41,60,67,0.3)',
  } as object,
});
