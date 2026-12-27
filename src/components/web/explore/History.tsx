// Who was in a comic for the first time in this month, however long ago that was. It is not
// when they were born: Gandalf had been in a book for forty years.
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import type { DebutIssue } from '../../../lib/db/anniversaries';
import { POSTER, over } from '../../film/Sections';
import { Text } from '../../ui/Text';
import { Rail, Section, type Column } from '../character/parts';

/** The ones we have painted, if there are any: a parody has its film's actors in it too. */
const whoIn = ({ characters }: DebutIssue) => {
  const painted = characters.filter((p) => p.portrait_url);
  return (painted.length > 0 ? painted : characters)
    .slice(0, 2)
    .map((p) => p.name)
    .join(' and ');
};

export function History({
  debuts,
  c,
  onIssue,
}: {
  debuts: DebutIssue[];
  c: Column;
  onIssue: (id: string) => void;
}) {
  const known = debuts.filter((d) => d.cover_url && d.characters.length > 0);
  if (known.length < 3) return null;
  const w = POSTER[c.wide ? 'wide' : 'narrow'];
  const month = new Date().toLocaleDateString('en-GB', { month: 'long' });
  return (
    <Section title="Their first comic" c={c}>
      <Text style={[styles.blurb, { paddingHorizontal: c.edge }]}>
        Every one of these came out in {month}.
      </Text>
      <Rail c={c} gap={c.wide ? 20 : 14}>
        {known.map((d) => (
          <Pressable
            key={d.issueId}
            role="link"
            accessibilityLabel={`${whoIn(d)}, first seen in ${d.seriesName}, ${d.year}`}
            onPress={() => onIssue(d.issueId)}
            style={(s) => [{ width: w }, ...over(s)]}
          >
            <View style={[styles.cover, { width: w, height: w * 1.52 }]}>
              <Image
                source={{ uri: d.cover_url! }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                accessible={false}
              />
            </View>
            <Text style={styles.ago}>
              {d.yearsAgo} {d.yearsAgo === 1 ? 'year' : 'years'} ago
            </Text>
            <Text style={styles.who} numberOfLines={2}>
              {whoIn(d)}
            </Text>
            <Text style={styles.where} numberOfLines={2}>
              {[d.seriesName, d.issueNumber && `#${d.issueNumber}`].filter(Boolean).join(' ')},{' '}
              {d.year}
            </Text>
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
  cover: {
    borderRadius: 12,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: 'rgba(41,60,67,0.13)',
  },
  ago: {
    marginTop: 12,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 23,
    color: ORANGE_INK,
  },
  who: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 14.5,
    lineHeight: 20,
    color: PAPER_TEXT.primary,
  },
  where: { fontFamily: 'Nunito_400Regular', fontSize: 13, lineHeight: 18, color: PAPER_TEXT.muted },
});
