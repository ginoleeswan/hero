// What you have added to the encyclopedia: the characters who are better for it, in a
// line under each thing you did.
import { memo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import { useAdded, type AddedPart } from '../../../hooks/useAdded';
import type { MyContribution } from '../../../lib/db/contributions';
import { addedLine } from '../../../lib/profile/added';
import { Text } from '../../ui/Text';
import { PortraitPanel } from './PortraitPanel';
import { Section } from './Section';

const GAP = 8;
/** The rest are not downloaded until somebody asks for them. */
const FIRST = 8;
/** With room there is nothing to swipe: they are all there, in rows of this many. */
const ACROSS = 6;

const Line = memo(function Line({
  part,
  wide,
  room,
}: {
  part: AddedPart;
  wide: boolean;
  room: number;
}) {
  const router = useRouter();
  const [all, setAll] = useState(false);
  const first = wide ? ACROSS * 2 : FIRST;
  // One more is no reason to hide any.
  const shown = all || part.heroes.length <= first ? part.heroes : part.heroes.slice(0, first - 1);
  const more = part.heroes.length - shown.length;
  const w = wide ? Math.floor(((room - GAP * (ACROSS - 1)) / ACROSS) * 10) / 10 : 108;
  const h = Math.round(w * 1.34);
  const cards = (
    <>
      {shown.map((hero) => (
        <PortraitPanel
          key={hero.id}
          hero={hero}
          width={w}
          height={h}
          role="link"
          label={hero.name}
          onPress={() => router.push({ pathname: '/character/[id]', params: { id: hero.id } })}
        />
      ))}
      {more > 0 ? (
        <Pressable
          onPress={() => setAll(true)}
          role="button"
          accessibilityLabel={`Show ${more} more`}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
            styles.more,
            { width: w, height: h },
            (pressed || hovered) && styles.moreOver,
          ]}
        >
          <Text style={styles.count}>+{more}</Text>
          <Text style={styles.moreText}>Show all</Text>
        </Pressable>
      ) : null}
    </>
  );
  return (
    <View>
      <Text style={styles.title} numberOfLines={1}>
        {part.title}
      </Text>
      <Text style={styles.small}>{part.line}</Text>
      {wide ? (
        <View style={styles.wall}>{cards}</View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.rail}
          contentContainerStyle={styles.row}
        >
          {cards}
        </ScrollView>
      )}
    </View>
  );
});

export function Added({
  contributions,
  wide,
  room,
}: {
  contributions: MyContribution[];
  wide: boolean;
  /** How wide it can be. */
  room: number;
}) {
  const parts = useAdded(contributions);
  if (parts.length === 0) return null;
  return (
    <Section title="What you have added" line={addedLine(contributions)}>
      <View style={styles.parts}>
        {parts.map((part) => (
          <Line key={part.key} part={part} wide={wide} room={room} />
        ))}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  parts: { gap: 28 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 20,
    lineHeight: 26,
    color: PAPER_TEXT.primary,
  },
  small: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 19, color: PAPER_TEXT.muted },
  wall: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, marginTop: 12 },
  // To both edges of the phone, starting level with everything else.
  rail: { marginTop: 12, marginHorizontal: -20 },
  row: { gap: GAP, paddingHorizontal: 20 },
  more: {
    borderRadius: 16,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    backgroundColor: 'rgba(231,115,51,0.1)',
  },
  moreOver: { backgroundColor: 'rgba(231,115,51,0.18)' },
  count: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 30, color: ORANGE_INK },
  moreText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: ORANGE_INK },
});
