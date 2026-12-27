// Who people are suddenly reading about, and by how much: all of them are somebody to go to.
import { Pressable, StyleSheet, View } from 'react-native';
import { ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import type { WikiTrendingHero } from '../../../lib/db/trending';
import { timesOf } from '../../../lib/home/stories';
import { over } from '../../film/Sections';
import { Text } from '../../ui/Text';
import { Rail, Section, type Column } from '../character/parts';
import { IconHead } from './IconHead';

const FACE = { wide: 116, narrow: 88 };
const MOST = 12;

export function Movers({
  heroes,
  c,
  onMeet,
}: {
  heroes: WikiTrendingHero[];
  c: Column;
  onMeet: (id: string, name: string) => void;
}) {
  // Not much more than usual is not news.
  const who = heroes.filter((h) => h.spikePct >= 20).slice(0, MOST);
  if (who.length < 3) return null;
  const w = FACE[c.wide ? 'wide' : 'narrow'];
  return (
    <Section title="Everybody’s reading about" c={c}>
      <Text style={[styles.blurb, { paddingHorizontal: c.edge }]}>
        How many more readers they had on Wikipedia this week than last.
      </Text>
      <Rail c={c} gap={c.wide ? 22 : 14}>
        {who.map((h) => (
          <Pressable
            key={h.id}
            role="link"
            accessibilityLabel={`${h.name}, ${timesOf(h.spikePct)} as many readers as last week`}
            onPress={() => onMeet(h.id, h.name)}
            style={(s) => [styles.one, { width: w + 12 }, ...over(s)]}
          >
            <IconHead id={h.id} icon={h.avatar_url} size={w} picture={h} />
            <View style={styles.words}>
              <Text style={styles.name} numberOfLines={2}>
                {h.name}
              </Text>
              <Text style={styles.times}>{timesOf(h.spikePct)}</Text>
            </View>
          </Pressable>
        ))}
      </Rail>
    </Section>
  );
}

const styles = StyleSheet.create({
  blurb: {
    marginTop: -10,
    marginBottom: 20,
    fontFamily: 'Nunito_400Regular',
    fontSize: 15,
    lineHeight: 22,
    color: PAPER_TEXT.muted,
  },
  one: { alignItems: 'center' },
  words: { alignItems: 'center', marginTop: 8 },
  name: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13.5,
    lineHeight: 19,
    color: PAPER_TEXT.primary,
    textAlign: 'center',
  },
  times: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 29, color: ORANGE_INK },
});
