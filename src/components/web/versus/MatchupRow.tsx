// A named row of match-ups on the Arena's paper. A rail that runs off the edge
// of a phone, and a grid of whole rows on anything wider.
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { PAPER_TEXT } from '../../../constants/colors';
import { Text } from '../../ui/Text';

interface Props {
  title: string;
  blurb: string;
  /** The page's side padding when this is a rail, for it to run past. Null for a grid. */
  bleed: number | null;
  children: ReactNode;
}

export const MATCHUP_GAP = { grid: 24, rail: 14 };

export function MatchupRow({ title, blurb, bleed, children }: Props) {
  return (
    <View style={s.wrap}>
      <View>
        <Text role="heading" aria-level={2} style={[s.title, bleed === null && s.titleWide]}>
          {title}
        </Text>
        <Text style={s.blurb}>{blurb}</Text>
      </View>
      {bleed === null ? (
        <View style={s.grid}>{children}</View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -bleed }}
          contentContainerStyle={[s.rail, { paddingHorizontal: bleed }]}
        >
          {children}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 16 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 30,
    color: PAPER_TEXT.primary,
  },
  titleWide: { fontSize: 30, lineHeight: 38 },
  blurb: {
    marginTop: 2,
    fontFamily: 'Nunito_400Regular',
    fontSize: 15,
    lineHeight: 21,
    color: PAPER_TEXT.muted,
  },
  rail: { gap: MATCHUP_GAP.rail, paddingVertical: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: MATCHUP_GAP.grid },
});
