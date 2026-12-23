// Their whole story, a chapter to a book, all of them bound in their own colour. The thicker it
// is, the more there is in it, and any of them opens at that chapter. They are pushed up against
// one another as they come by.
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, SURFACE } from '../../../constants/colors';
import { spineOf, thickness, type Chapter } from '../../../lib/character/chapters';
import { lightOf } from '../../../lib/debate/light';
import { groundOf } from '../../../lib/profile/star';
import { Move, Passing } from '../../landing/Scrub';
import { Text } from '../../ui/Text';
import { widthInFlame } from './flame';
import type { Column } from './parts';

/** How much shorter than the tallest each one is, and how much of their light is in it. */
const CUT = [0, 16, 6, 0, 22, 10, 2, 18, 8];
const TONE = [0.56, 0.3, 0.68, 0.44, 0.2, 0.6, 0.36, 0.72, 0.26];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mixed = (a: string, b: string, k: number) => {
  const [x, y] = [rgb(a), rgb(b)];
  return `rgb(${x.map((v, i) => Math.round(v * k + y[i] * (1 - k))).join(',')})`;
};
/** Round, the way the back of a book is. */
const ROUND =
  'linear-gradient(90deg, rgba(0,0,0,0.34) 0%, rgba(0,0,0,0) 13%, rgba(255,255,255,0.15) 30%, rgba(255,255,255,0) 54%, rgba(0,0,0,0.3) 100%)';
/** From the top and the bottom of it to its title. */
const BAND = 28;
const GAP = 2;
/** How far apart they are to begin with. */
const APART = 22;

export function Shelf({
  c,
  id,
  chapters,
  onOpen,
}: {
  c: Column;
  id: string;
  chapters: Chapter[];
  onOpen: (chapter: Chapter) => void;
}) {
  const still = useReducedMotion();
  const tall = c.wide ? 264 : 212;
  const books = useMemo(() => {
    const light = lightOf(groundOf(id));
    const wide = thickness(chapters, c.wide ? [48, 128] : [44, 98], { room: c.column, gap: GAP });
    return chapters.map((chapter, i) => {
      const h = tall - CUT[i % CUT.length];
      const said = spineOf(chapter.title);
      const size = Math.min(c.wide ? 22 : 19, (h - BAND * 2) / widthInFlame(said));
      return { chapter, said, h, w: wide[i], size: Math.max(12.5, size), colour: mixed(light[1], SURFACE.ink, TONE[i % TONE.length]) }; // prettier-ignore
    });
  }, [chapters, c.wide, c.column, id, tall]);
  return (
    <Passing still={still}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.row, { paddingHorizontal: c.edge }]}
      >
        {books.map(({ chapter, said, h, w, size, colour }, i) => (
          <Move
            key={chapter.title}
            keys={[
              [0.06, { x: APART * i }],
              [0.4, { x: 0 }],
            ]}
          >
            <Pressable
              role="link"
              accessibilityLabel={chapter.title}
              onPress={() => onOpen(chapter)}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                styles.book,
                { width: w, height: h, backgroundColor: colour, backgroundImage: ROUND } as object,
                (hovered || pressed) && styles.out,
              ]}
            >
              <View style={styles.bands} />
              <Text style={[styles.title, { fontSize: size, lineHeight: size * 1.2 }]}>{said}</Text>
              <View style={styles.bands} />
            </Pressable>
          </Move>
        ))}
      </ScrollView>
      <View style={styles.board} />
    </Passing>
  );
}

const styles = StyleSheet.create({
  // Room at the top for one that is on its way out.
  row: { alignItems: 'flex-end', gap: GAP, paddingTop: 12 },
  book: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    transitionProperty: 'transform',
    transitionDuration: '260ms',
    transitionTimingFunction: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
  } as object,
  out: { transform: [{ translateY: -12 }] },
  bands: {
    alignSelf: 'stretch',
    height: 5,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(245,235,220,0.42)',
  },
  title: {
    fontFamily: 'Flame-Regular',
    color: COLORS.beige,
    whiteSpace: 'nowrap',
    writingMode: 'vertical-rl',
  } as object,
  board: {
    height: 7,
    backgroundImage: 'linear-gradient(to bottom, rgba(41,60,67,0.34), rgba(41,60,67,0.12))',
  } as object,
});
