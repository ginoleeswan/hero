// Every name they have gone by, on a poster. The lines come up one after another.
import { Fragment, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import type { Key } from '../../../lib/landing/scroll';
import { BETWEEN, lockup, within } from '../../../lib/character/names';
import { Move, Passing } from '../../landing/Scrub';
import { Text } from '../../ui/Text';
import { useFlame, widthInFlame } from './flame';
import { More } from './parts';

const LEADING = 1.12;

/** Each of them a little after the one above it. */
const comes = (i: number): Key[] => [
  [0.05 + Math.min(i, 7) * 0.025, { y: 26, o: 0 }],
  [0.24 + Math.min(i, 7) * 0.025, { y: 0, o: 1 }],
];

export function Names({
  names,
  width,
  wide,
}: {
  names: string[];
  /** Of the poster. */
  width: number;
  wide: boolean;
}) {
  const still = useReducedMotion();
  const [all, setAll] = useState(false);
  const ready = useFlame();
  const lines = useMemo(() => {
    // One or two of them on their own would be shouting.
    const most = names.length < 3 ? 44 : wide ? 88 : 68;
    return lockup(names, { width, measure: widthInFlame, most, least: wide ? 34 : 22 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `ready` is when everything measures as something else
  }, [names, width, wide, ready]);
  const shown = all ? lines : within(lines, wide ? 330 : 340, LEADING);
  return (
    <View style={styles.names}>
      <Text style={styles.label}>Also known as</Text>
      <Passing still={still} style={{ width }}>
        {shown.map(({ names: row, size }, i) => (
          <Move key={row.join()} keys={comes(i)}>
            <Text
              style={[
                styles.line,
                { fontSize: size, lineHeight: Math.round(size * LEADING) },
                widthInFlame(row[0]) * size <= width && styles.whole,
              ]}
            >
              {row.map((name, i) => (
                <Fragment key={name}>
                  {i > 0 ? <Text style={styles.dot}>{'•'}</Text> : null}
                  {name}
                </Fragment>
              ))}
            </Text>
          </Move>
        ))}
      </Passing>
      {shown.length < lines.length ? (
        <More role="button" label={`All ${names.length} names`} onPress={() => setAll(true)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  names: { gap: 8 },
  // Safari makes some of them a hair wider than it said they were, and then "Kal-El" came apart.
  whole: { whiteSpace: 'nowrap' } as object,
  label: { fontFamily: 'Nunito_700Bold', fontSize: 14.5, lineHeight: 20, color: PAPER_TEXT.muted },
  line: { fontFamily: 'Flame-Regular', color: PAPER_TEXT.primary },
  dot: {
    display: 'inline-block',
    width: `${BETWEEN}em`,
    textAlign: 'center',
    color: COLORS.orange,
  } as object,
});
