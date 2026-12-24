// All of the families there are, a world at a time. Whichever of them there is the most to see
// of is the big one, the rest are next to it, and whoever nobody has painted is there by name.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PAPER_TEXT } from '../../../constants/colors';
import type { HouseSearchResult } from '../../../lib/db/houses';
import { layOut, worldsOf, type World } from '../../../lib/family/houses';
import { INK } from '../../landing/light';
import { PaperSheet } from '../../ui/PaperSheet';
import { Text } from '../../ui/Text';
import { columnOf, Section, type Column } from '../character/parts';
import { PageEndCap } from '../PageEndCap';
import { Family, facesOf, Named, pictured } from './Families';
import { Opening } from './Opening';

/** One each from as many of them as there is room for, and not two from the one family. */
const WHO = ['targaryen', 'wayne', 'maximoff', 'skywalker', 'el', 'richards'];
const GAP = 28;

function WorldOf({
  world: { universe, lead, rest, named },
  c,
  first,
  onOpen,
}: {
  world: World<HouseSearchResult>;
  c: Column;
  first: boolean;
  onOpen: (slug: string) => void;
}) {
  // prettier-ignore
  const { wide, column } = c;
  const gap = wide ? GAP : 16;
  const [half, small] = [(column - gap) / 2, wide ? (column - gap * 3) / 4 : (column - gap) / 2];
  const { bigs, beside, cells, last } = layOut([lead, ...rest], named.length > 0, wide);
  const family = (house: HouseSearchResult, w: number, big = false, tall?: number) =>
    <Family key={house.slug} house={house} w={w} big={big} tall={tall} eager={first} onOpen={onOpen} />; // prettier-ignore
  const grid = (some: HouseSearchResult[], width: number, end = false) => (
    <View style={[styles.grid, { width, columnGap: gap, rowGap: wide ? 34 : 26 }]}>
      {some.map((h) => family(h, small))}
      {end && named.length > 0 ? <Named houses={named} w={small} onOpen={onOpen} /> : null}
    </View>
  );
  return (
    <Section title={universe} c={c} first={first}>
      <View style={{ paddingHorizontal: c.edge, gap: wide ? 34 : 26 }}>
        {bigs.length > 0 ? (
          <View style={styles.beside}>
            {/* As high as two of the others are, with what they are called. */}
            {bigs.map((h) =>
              family(
                h,
                wide ? half : column,
                true,
                beside.length > 0 ? small * 1.82 + 60 : undefined,
              ),
            )}
            {beside.length > 0 ? grid(beside, half) : null}
          </View>
        ) : null}
        {cells.length > 0 || named.length > 0 ? grid(cells, column, true) : null}
        {last ? family(last, column, true) : null}
      </View>
    </Section>
  );
}

export function FamiliesPage({
  houses,
  area,
}: {
  houses: HouseSearchResult[];
  area: { width: number; height: number };
}) {
  const router = useRouter();
  const c = columnOf(area.width);
  const worlds = useMemo(() => worldsOf(houses, pictured), [houses]);
  const people = useMemo(() => WHO.flatMap((slug) => facesOf(slug).slice(0, 1)), []);
  const open = (slug: string) => router.push(`/house/${slug}`);
  // Two worlds with the one family each are next to one another, where there is room.
  const [many, one] = [worlds.filter((w) => w.rest.length + w.named.length > 0 || !c.wide), worlds.filter((w) => w.rest.length + w.named.length === 0 && c.wide)]; // prettier-ignore
  return (
    <View style={styles.page}>
      <Opening
        house={{ name: 'The great families', words: null, seat: null, sigil_tint: null, blurb: 'Open one to see everybody in it on one tree, and to find out how any two of them are related.' }} // prettier-ignore
        members={people}
        area={area}
        c={c}
      />
      <PaperSheet foot style={[styles.sheet, c.wide && styles.sheetWide]}>
        {houses.length === 0 ? (
          <View style={styles.coming} />
        ) : (
          <>
            {many.map((world, i) => (
              <WorldOf key={world.universe} world={world} c={c} first={i === 0} onOpen={open} />
            ))}
            {one.length > 0 ? (
              <View style={[styles.pair, { paddingHorizontal: c.edge }]}>
                {one.map(({ universe, lead }) => (
                  <View key={universe}>
                    <Text role="heading" aria-level={2} style={styles.title}>
                      {universe}
                    </Text>
                    <Family house={lead} w={(c.column - GAP) / 2} big onOpen={open} />
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}
      </PaperSheet>
      <PageEndCap sheetFoot={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', minHeight: '100lvh', backgroundColor: INK, overflowX: 'clip' } as object,
  sheet: { paddingTop: 32, paddingBottom: 56 },
  sheetWide: { paddingTop: 60, paddingBottom: 88 },
  /** A whole screen, so that what is under it is not seen moving down. */
  coming: { minHeight: '100lvh' } as object,
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  beside: { flexDirection: 'row', justifyContent: 'space-between' },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, marginTop: 76 },
  title: {
    marginBottom: 20,
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: PAPER_TEXT.primary,
  },
});
