// The best known of all of them, in order. The number is behind them, as it is on the cover.
import { Pressable, StyleSheet, View } from 'react-native';
import { PAPER_TEXT } from '../../../constants/colors';
import { numberWidth } from '../../../lib/cover/layout';
import type { Hero } from '../../../types';
import { over } from '../../film/Sections';
import { Text } from '../../ui/Text';
import { More, Rail, Section, type Column } from '../character/parts';
import { IconHead } from './IconHead';

const SIZE = { wide: { w: 186, h: 176 }, narrow: { w: 138, h: 130 } };
const MOST = 10;

function One({
  hero,
  n,
  wide,
  onPress,
}: {
  hero: Hero;
  n: number;
  wide: boolean;
  onPress: () => void;
}) {
  const { w, h } = SIZE[wide ? 'wide' : 'narrow'];
  const digits = String(n);
  const face = h * 0.76;
  // As big as it can be with the most of it to be seen, which for two of them is not as big.
  const size = Math.min(h * 1.24, (w * 0.86) / numberWidth(digits));
  return (
    <Pressable
      role="link"
      accessibilityLabel={`${n}. ${hero.name}`}
      onPress={onPress}
      style={(s) => [{ width: w }, ...over(s)]}
    >
      <View style={{ width: w, height: h }}>
        <Text
          aria-hidden
          style={[
            styles.number,
            { fontSize: size, lineHeight: size, width: w * 1.2, bottom: -size * 0.1, letterSpacing: digits.length > 1 ? -size * 0.05 : 0 },
          ]}
        >
          {digits}
        </Text>
        <View style={styles.face}>
          <IconHead id={hero.id} icon={hero.avatar_url} size={face} />
        </View>
      </View>
      <Text style={[styles.name, wide && styles.nameWide]} numberOfLines={2}>
        {hero.name}
      </Text>
    </Pressable>
  ); // prettier-ignore
}

export function Famous({
  heroes,
  c,
  onMeet,
  onAll,
}: {
  heroes: Hero[];
  c: Column;
  onMeet: (id: string, name: string) => void;
  onAll: () => void;
}) {
  if (heroes.length < 5) return null;
  return (
    <Section title="The most famous of all" c={c}>
      <Rail c={c} gap={c.wide ? 26 : 16}>
        {heroes.slice(0, MOST).map((hero, i) => (
          <One
            key={hero.id}
            hero={hero}
            n={i + 1}
            wide={c.wide}
            onPress={() => onMeet(hero.id, hero.name)}
          />
        ))}
      </Rail>
      <View style={{ paddingHorizontal: c.edge, marginTop: 8 }}>
        <More label="The whole list" onPress={onAll} />
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  number: { position: 'absolute', fontFamily: 'Flame-Regular', color: 'rgba(41,60,67,0.24)' },
  face: { position: 'absolute', right: 0, bottom: 0 },
  name: { marginTop: 10, fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 23, color: PAPER_TEXT.primary },
  nameWide: { fontSize: 23, lineHeight: 29 },
}); // prettier-ignore
