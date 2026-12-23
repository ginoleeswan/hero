// What a part of the Arena is called, what it is, and sometimes something to do about it.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { PAPER_TEXT } from '../../constants/colors';
import { Text } from '../ui/Text';

export function SectionTitle({
  title,
  blurb,
  wide,
  edge,
  live = false,
  children,
}: {
  title: string;
  blurb: string;
  wide: boolean;
  edge: number;
  /** It says something else when you choose something else. */
  live?: boolean;
  children?: ReactNode;
}) {
  return (
    <View style={[styles.row, { paddingHorizontal: edge }]}>
      <View style={styles.words}>
        <Text
          role="heading"
          aria-level={2}
          aria-live={live ? 'polite' : undefined}
          style={[styles.title, wide && styles.titleWide]}
        >
          {title}
        </Text>
        <Text style={styles.blurb}>{blurb}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 },
  words: { flexShrink: 1, gap: 2 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 37,
    color: PAPER_TEXT.primary,
  },
  titleWide: { fontSize: 38, lineHeight: 47 },
  blurb: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 15,
    lineHeight: 21,
    color: PAPER_TEXT.muted,
  },
});
