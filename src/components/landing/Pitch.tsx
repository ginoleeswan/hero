// What all of it is for, in one sentence as big as the screen, that comes up a word at a time
// as it goes by. Everything above it is to look at, and everything below it is to play.
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { ORANGE_INK, PAPER_TEXT } from '../../constants/colors';
import { FLAME_LINE, fitLine } from '../../lib/game/fit';
import { Text } from '../ui/Text';
import { Move, Passing } from './Scrub';

const SMALL = ['More than', 'a wiki.', 'A universe', 'you can', 'play with.'];
const WIDE = ['More than a wiki.', 'A universe you can', 'play with.'];
/** Where in going by the first word comes up, and how long it is until the next. */
const [FIRST, NEXT, UP] = [0.2, 0.034, 0.08];

export function Pitch({ width }: { width: number }) {
  const still = useReducedMotion();
  const wide = width >= 768;
  const lines = wide ? WIDE : SMALL;
  const longest = lines.reduce((a, b) => (b.length > a.length ? b : a));
  const size = Math.floor(fitLine(longest, Math.min(width - 48, 1180), wide ? 132 : 92));
  const words = lines.map((line) => line.split(' '));
  return (
    <Passing still={still} style={[styles.scene, wide && styles.sceneWide]}>
      <View role="heading" aria-level={2} accessibilityLabel={lines.join(' ')}>
        {words.map((line, i) => {
          const before = words.slice(0, i).flat().length;
          return (
            <View key={lines[i]} aria-hidden style={[styles.line, { gap: size * 0.24 }]}>
              {line.map((word, k) => {
                const at = FIRST + (before + k) * NEXT;
                return (
                  <Move
                    key={word}
                    pointerEvents="none"
                    keys={[
                      [at, { o: 0.14, y: size * 0.1 }],
                      [at + UP, { o: 1, y: 0 }],
                    ]}
                  >
                    <Text
                      style={[
                        styles.word,
                        { fontSize: size, lineHeight: size * (FLAME_LINE - 0.14) },
                        i === lines.length - 1 && styles.play,
                      ]}
                    >
                      {word}
                    </Text>
                  </Move>
                );
              })}
            </View>
          );
        })}
      </View>
    </Passing>
  );
}

const styles = StyleSheet.create({
  scene: { alignItems: 'center', paddingVertical: 96 },
  sceneWide: { paddingVertical: 150 },
  line: { flexDirection: 'row', justifyContent: 'center' },
  word: { fontFamily: 'Flame-Regular', color: PAPER_TEXT.primary },
  play: { color: ORANGE_INK },
});
