// A name set as large as its box allows, on one line or two, arriving a letter
// at a time. Names run from "Q" to "Teenage Mutant…", and no fixed size suits
// both, so the words are measured once at a known size and scaled from there.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { INK_TEXT } from '../../../constants/colors';
import { Text } from '../../ui/Text';
import { Rise } from './Rise';

const PROBE = 100;
/** Flame's ink runs past its em box; anything tighter clips the g and the y. */
const LEADING = 1.24;

/** Split at the space that leaves the two halves closest in length. */
export function balance(name: string): string[] {
  const words = name.split(' ');
  if (words.length < 2) return [name];
  let best = [name];
  let gap = Infinity;
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    const d = Math.abs(lines[0].length - lines[1].length);
    if (d < gap) {
      gap = d;
      best = lines;
    }
  }
  return best;
}

export function FitName({
  name,
  width,
  height,
  max,
  align,
  still,
}: {
  name: string;
  width: number;
  height: number;
  max: number;
  align: 'left' | 'center';
  still: boolean;
}) {
  const halves = balance(name);
  const [whole, setWhole] = useState(0);
  const [widest, setWidest] = useState(0);
  const sizeFor = (natural: number, lines: number) =>
    Math.min(max, (width / natural) * PROBE * 0.985, height / lines / LEADING);

  const oneLine = whole ? sizeFor(whole, 1) : 0;
  const twoLines = halves.length > 1 && widest ? sizeFor(widest, 2) : 0;
  const lines = twoLines > oneLine * 1.12 ? halves : [name];
  const size = Math.max(oneLine, lines.length > 1 ? twoLines : 0);
  const measured = whole > 0 && (halves.length < 2 || widest > 0);

  let letter = 0;
  return (
    <View
      accessible
      role="heading"
      accessibilityLabel={name}
      style={[styles.box, { width, height }, align === 'center' && styles.centre]}
    >
      <View style={styles.probe} aria-hidden pointerEvents="none">
        <View style={styles.natural} onLayout={(e) => setWhole(e.nativeEvent.layout.width)}>
          <Text style={[styles.type, styles.probeType]}>{name}</Text>
        </View>
        {halves.length > 1 ? (
          <View style={styles.natural} onLayout={(e) => setWidest(e.nativeEvent.layout.width)}>
            {halves.map((line) => (
              <Text key={line} style={[styles.type, styles.probeType]}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}
      </View>
      {measured
        ? lines.map((line) => (
            <View key={line} style={styles.line} aria-hidden>
              {[...line].map((c, i) => (
                <Rise key={i} letter still={still} delay={120 + letter++ * 32}>
                  <Text style={[styles.type, { fontSize: size, lineHeight: size * LEADING }]}>
                    {c === ' ' ? '\u00a0' : c}
                  </Text>
                </Rise>
              ))}
            </View>
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { justifyContent: 'flex-end' },
  centre: { alignItems: 'center' },
  line: { flexDirection: 'row' },
  // Wide enough that nothing wraps, and out of the flow so it costs nothing.
  probe: { position: 'absolute', left: 0, top: 0, width: 4000, opacity: 0 },
  natural: { alignSelf: 'flex-start' },
  type: { fontFamily: 'Flame-Regular', color: INK_TEXT.primary, letterSpacing: 0 },
  probeType: { fontSize: PROBE, lineHeight: PROBE * LEADING },
});
