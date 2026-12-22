// The picture on the sign-up page, for somebody who has just put their name to a hero on
// the landing page: the two of them, still there, instead of a stranger in a mask.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS, INK_TEXT } from '../../constants/colors';
import { useCoverStar } from '../../hooks/useCoverStar';
import { useKeptName } from '../../hooks/useKeptName';
import { FLAME_LINE, fitLine } from '../../lib/game/fit';
import { Text } from '../ui/Text';
import { NOSE, onstage, YourHero, type Onstage } from './YourHero';

const NOBODY: never[] = [];

/** Whether there is anything to carry on from. */
export function useYourStart(): { who: Onstage; name: string } | null {
  const { star } = useCoverStar(null, NOBODY, false);
  const { name } = useKeptName();
  return star ? { who: onstage(star), name: name.trim() } : null;
}

export function YourStart({
  who,
  name,
  under = 0,
}: {
  who: Onstage;
  name: string;
  under?: number;
}) {
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  const head = Math.min(h * 0.24, w * 0.23);
  // What is showing of it is above whatever comes up over the bottom.
  const eyes = Math.max(head * 1.7, (h - under) * 0.5);
  const left = head * (NOSE + 0.75);
  const title = name || 'Nearly you';
  const size = Math.floor(fitLine(title, w - left - Math.max(20, w * 0.05), head * 0.72));
  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={({ nativeEvent: { layout } }) => setSize({ w: layout.width, h: layout.height })}
    >
      {w > 0 ? (
        <>
          <YourHero who={who} width={w} head={head} eyes={eyes} reach={[3, 2.1]} />
          <View style={[styles.words, { left, top: eyes - size * FLAME_LINE }]}>
            <Text
              numberOfLines={1}
              style={[styles.name, { fontSize: size, lineHeight: Math.ceil(size * FLAME_LINE) }]}
            >
              {title}
            </Text>
            <Text style={[styles.line, w > 600 && styles.lineWide]}>One step to go.</Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  words: { position: 'absolute', right: 0 },
  name: { fontFamily: 'Flame-Regular', color: COLORS.beige },
  line: { fontFamily: 'Nunito_700Bold', fontSize: 15, lineHeight: 21, color: INK_TEXT.muted },
  lineWide: { fontSize: 18, lineHeight: 26 },
});
