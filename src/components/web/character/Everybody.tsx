// All of them at once, for whoever wants to look and not go along a row: a face and a name each,
// and every one of them goes to their page. Nothing of it is there until it is asked for.
import { Pressable, StyleSheet, View } from 'react-native';
import { INK_TEXT, PAPER_TEXT } from '../../../constants/colors';
import type { Group } from '../../../lib/character/circle';
import { FACE_TAB, Head, type Pickable } from '../../ui/FaceTab';
import { Text } from '../../ui/Text';
import type { Column } from './parts';

const GAP = { wide: 14, narrow: 10 };
/** Fewer than this can all be seen by going along the row. */
export const CROWD = 12;

const WORDS: Record<Group['key'], string> = {
  enemy: 'enemies',
  ally: 'allies',
  teammate: 'teammates',
  story: 'in the story',
};
export const allOf = ({ key, people }: Pick<Group, 'key' | 'people'>, open: boolean) =>
  open ? 'Show fewer' : `See all ${people.length} ${WORDS[key]}`;

export function Everybody({
  people,
  c,
  dark = false,
  onGo,
}: {
  people: Pickable[];
  c: Column;
  dark?: boolean;
  onGo: (who: Pickable) => void;
}) {
  const gap = GAP[c.wide ? 'wide' : 'narrow'];
  const across = Math.max(4, Math.round((c.column + gap) / (FACE_TAB[c.wide ? 'wide' : 'narrow'] + gap))); // prettier-ignore
  const w = Math.floor((c.column - gap * (across - 1)) / across);
  return (
    <View style={[styles.all, { width: c.column, columnGap: gap }]}>
      {people.map((p) => (
        <Pressable
          key={p.id}
          role="link"
          accessibilityLabel={p.name}
          onPress={() => onGo(p)}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
            { width: w },
            hovered && styles.over,
          ]}
        >
          <Head hero={p} w={w} on={false} dark={dark} />
          <Text numberOfLines={2} style={[styles.name, dark && styles.light]}>
            {p.name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  all: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, alignSelf: 'center', marginTop: 26 },
  over: { transform: [{ translateY: -3 }] },
  name: {
    marginTop: 8,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: PAPER_TEXT.primary,
    textAlign: 'center',
  },
  light: { color: INK_TEXT.primary },
});
