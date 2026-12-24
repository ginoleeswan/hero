// The top of a family's page while the rest of it is on its way. What it is called is known
// a good while before everybody in it is, so that is there already, where it is going to be.
import { StyleSheet, View } from 'react-native';
import type { HouseChrome } from '../../../hooks/useHouse';
import { INK } from '../../landing/light';
import { PaperSheet } from '../../ui/PaperSheet';
import { columnOf } from '../character/parts';
import { Opening } from './Opening';
import houseFaces from '../../../lib/family/houseFaces.json';

const FACES = houseFaces as Record<string, string[] | undefined>;

export function HousePageSkeleton({
  chrome,
  area,
}: {
  chrome: HouseChrome | null;
  area: { width: number; height: number };
}) {
  const c = columnOf(area.width);
  return (
    <View style={styles.page}>
      {chrome ? (
        <Opening
          house={chrome}
          members={FACES[chrome.slug] ?? []}
          count={chrome.memberCount}
          area={area}
          c={c}
        />
      ) : (
        <View style={{ height: area.height * 0.72 }} />
      )}
      <PaperSheet style={styles.sheet}>{null}</PaperSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', minHeight: '100lvh', backgroundColor: INK } as object,
  sheet: { minHeight: '60lvh' } as object,
});
