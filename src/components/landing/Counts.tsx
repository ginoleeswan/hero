// How much of it there is, in four numbers. They count up the first time they are seen.
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../constants/colors';
import { useInViewOnce } from '../../hooks/useInViewOnce';
import { FLAME_LINE, fitLine } from '../../lib/game/fit';
import { COUNTS } from '../../lib/landing/show';
import { Text } from '../ui/Text';

const MS = 1300;
/** Where they count from. The top of them shows before they are really being looked at. */
const FROM = 0.6;

export function Counts({ width }: { width: number }) {
  const ref = useRef<View>(null);
  const seen = useInViewOnce(ref, { rootMargin: '0px', threshold: 0 });
  const still = useReducedMotion();
  const [share, setShare] = useState(FROM);
  useEffect(() => {
    if (!seen || still) return;
    let frame = 0;
    const began = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - began) / MS);
      setShare(1 - (1 - FROM) * (1 - t) ** 4);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [seen, still]);
  const wide = width >= 768;
  // The longest of them, in half a phone.
  const size = wide ? 46 : Math.floor(fitLine('310,000+', width / 2 - 32, 38));
  const at = still ? 1 : share;
  return (
    <View ref={ref} role="list" style={[styles.row, wide && styles.rowWide]}>
      {COUNTS.map(({ n, plus, of }) => (
        <View
          key={of}
          role="listitem"
          accessibilityLabel={`${n.toLocaleString('en-US')}${plus ? '+' : ''} ${of}`}
          style={[styles.one, wide && styles.oneWide]}
        >
          <Text
            aria-hidden
            style={[styles.n, { fontSize: size, lineHeight: Math.ceil(size * FLAME_LINE) }]}
          >
            {Math.round(n * at).toLocaleString('en-US')}
            {plus ? <Text style={styles.plus}>+</Text> : null}
          </Text>
          <Text aria-hidden style={[styles.of, wide && styles.ofWide]}>
            {of}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 26, width: '100%', maxWidth: 1184 },
  rowWide: { flexWrap: 'nowrap' },
  one: { width: '50%', alignItems: 'center' },
  oneWide: { width: '25%' },
  n: {
    fontFamily: 'Flame-Regular',
    color: COLORS.beige,
    fontVariant: ['tabular-nums'],
  },
  plus: { color: COLORS.orange },
  of: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13.5,
    lineHeight: 19,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
  ofWide: { fontSize: 15, lineHeight: 21 },
});
