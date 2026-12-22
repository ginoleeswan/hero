// Where the poster and the name of a film are going to be, before anything is known about it.
// It is laid out by the same rules as the film, so that nothing moves when it is.
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStageArea } from '../../hooks/useStageArea';
import { openingLayout } from '../../lib/film/opening';
import { boxStyle } from '../game/packet/GuessField';
import { Skeleton } from '../ui/Skeleton';
import { SkeletonProvider } from '../ui/SkeletonProvider';
import { TOPBAR_HEIGHT } from '../web/TopBar';

const TINT = 'rgba(245,235,220,0.1)';

export function FilmSkeleton() {
  const insets = useSafeAreaInsets();
  const { width, height, ready } = useStageArea();
  if (!ready) return null;
  const l = openingLayout({
    width,
    height,
    top: Platform.OS === 'web' ? TOPBAR_HEIGHT : insets.top + 50,
    title: 'Something',
    line: ' ',
    facts: true,
    poster: true,
    sides: [[], []],
  });
  const bar = (b: { y: number; h: number }, w: number) => (
    <View style={[styles.at, styles.row, { top: b.y, height: b.h }]}>
      <Skeleton width={w} height={Math.round(b.h * 0.6)} borderRadius={8} color={TINT} />
    </View>
  );
  return (
    <SkeletonProvider>
      <View style={{ height: l.height }}>
        {bar(l.title, Math.min(width * 0.6, 420))}
        {bar(l.line, Math.min(width * 0.44, 260))}
        {bar(l.facts, Math.min(width * 0.5, 220))}
        {l.alone ? (
          <View style={[styles.at, boxStyle(l.alone)]}>
            <Skeleton width={l.alone.w} height={l.alone.h} borderRadius={12} color={TINT} />
          </View>
        ) : null}
      </View>
    </SkeletonProvider>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  row: { left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
});
