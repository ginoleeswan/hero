// A row of people to go to, for the shelves that are only that.
import { Pressable, StyleSheet } from 'react-native';
import { PAPER_TEXT } from '../../../constants/colors';
import { over } from '../../film/Sections';
import { FACE_OVER, FACE_TAB, Head, type Pickable } from '../../ui/FaceTab';
import { Text } from '../../ui/Text';
import { Rail, Section, type Column } from '../character/parts';

export function PeopleRail({
  people,
  c,
  onMeet,
}: {
  people: Pickable[];
  c: Column;
  onMeet: (id: string, name: string) => void;
}) {
  const w = FACE_TAB[c.wide ? 'wide' : 'narrow'];
  return (
    <Rail c={c} gap={c.wide ? 18 : 12}>
      {people.map((p) => (
        <Pressable
          key={p.id}
          role="link"
          accessibilityLabel={p.name}
          onPress={() => onMeet(p.id, p.name)}
          style={(s) => [{ width: w, marginTop: -FACE_OVER * 0.4 }, ...over(s)]}
        >
          <Head hero={p} w={w} on={false} />
          <Text style={styles.name} numberOfLines={2}>
            {p.name}
          </Text>
        </Pressable>
      ))}
    </Rail>
  );
}

export function People({
  title,
  most = 16,
  ...rail
}: { title: string; most?: number } & Parameters<typeof PeopleRail>[0]) {
  if (rail.people.length === 0) return null;
  return (
    <Section title={title} c={rail.c}>
      <PeopleRail {...rail} people={rail.people.slice(0, most)} />
    </Section>
  );
}

const styles = StyleSheet.create({
  name: {
    marginTop: 8,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: PAPER_TEXT.primary,
    textAlign: 'center',
  },
});
