// What is there before they are: the dark, and where their name and the start of the story go.
// Everything on it is where it will be, so that nothing moves when they arrive.
import { StyleSheet, View } from 'react-native';
import { openingOf } from '../../../lib/character/opening';
import { INK } from '../../landing/light';
import { PaperSheet } from '../../ui/PaperSheet';
import { SkeletonBlock } from '../Skeleton';
import { TOPBAR_HEIGHT } from '../TopBar';
import { columnOf } from './parts';
import type { SkeletonOpacity } from './types';

export function CharacterSkeleton({
  area,
  opacity,
}: {
  area: { width: number; height: number };
  opacity: SkeletonOpacity;
}) {
  const { width, height } = area;
  // About as long as most of them are.
  const { beside, edge, art, name, height: foot } = openingOf('Somebody', { width, height, top: TOPBAR_HEIGHT }); // prettier-ignore
  const c = columnOf(width);
  const bars: [w: number, h: number][] = beside
    ? [[88, 20], [Math.min(460, width * 0.4), name.size], [260, 22], [320, 52], [250, 52]]
    : [[74, 18], [Math.min(280, width * 0.66), name.size], [210, 20], [260, 46], [236, 52]]; // prettier-ignore
  return (
    <View style={styles.page}>
      <View
        style={[
          styles.words,
          beside
            ? { minHeight: foot + 24, paddingLeft: edge, paddingTop: TOPBAR_HEIGHT, justifyContent: 'center' }
            : { paddingHorizontal: edge, paddingTop: art.h - name.lineHeight - 34, paddingBottom: 46 },
        ]}
      >
        {bars.map(([w, h], i) => (
          <SkeletonBlock key={i} opacity={opacity} width={w} height={h} borderRadius={10} dark />
        ))}
      </View>
      <PaperSheet style={[styles.sheet, { paddingHorizontal: c.edge }]}>
        <SkeletonBlock opacity={opacity} width={150} height={28} borderRadius={8} />
        {(['92%', '86%', '54%'] as const).map((w) => (
          <View key={w} style={styles.line}>
            <SkeletonBlock opacity={opacity} width={w} height={18} />
          </View>
        ))}
      </PaperSheet>
    </View>
  ); // prettier-ignore
}

const styles = StyleSheet.create({
  page: { width: '100%', minHeight: '100lvh', backgroundColor: INK } as object,
  words: { gap: 14 },
  sheet: { paddingTop: 32, paddingBottom: 56, gap: 14, minHeight: '60vh' } as object,
  line: { maxWidth: 700 },
});
