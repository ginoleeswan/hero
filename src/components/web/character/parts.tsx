// What every section of a character's page is made of: how wide it is, its heading, a row that
// goes on past the edge of the screen, and a row of choices.
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { COLORS, INK_TEXT, ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import { Text } from '../../ui/Text';
import { WebSectionPencil } from './EditAffordances';

export interface Column {
  width: number;
  /** In from the side of the screen, and what is left between. */
  edge: number;
  column: number;
  wide: boolean;
}

const MOST = 1184;

export function columnOf(width: number): Column {
  const gutter = width >= 1200 ? 48 : width >= 700 ? 40 : 20;
  const column = Math.min(MOST, width - gutter * 2);
  return { width, column, edge: (width - column) / 2, wide: width >= 900 };
}

export function Section({
  title,
  c,
  first = false,
  dark = false,
  onEdit,
  editing,
  editLabel,
  children,
}: {
  title: string;
  c: Column;
  /** On its sheet, which has room of its own at the top. */
  first?: boolean;
  dark?: boolean;
  onEdit?: () => void;
  editing?: boolean;
  editLabel?: string;
  children: ReactNode;
}) {
  return (
    <View
      role="region"
      aria-label={title}
      style={[styles.section, c.wide && styles.sectionWide, first && styles.first]}
    >
      <View style={[styles.head, c.wide && styles.headWide, { paddingHorizontal: c.edge }]}>
        <Text
          role="heading"
          aria-level={2}
          style={[styles.title, c.wide && styles.titleWide, dark && styles.light]}
        >
          {title}
        </Text>
        {onEdit ? <WebSectionPencil onPress={onEdit} active={editing} label={editLabel} /> : null}
      </View>
      {children}
    </View>
  );
}

export function Rail({
  c,
  gap = 14,
  centred = false,
  children,
}: {
  c: Column;
  gap?: number;
  /** Under something that is, and only for as long as all of them fit. */
  centred?: boolean;
  children: ReactNode;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[{ paddingHorizontal: c.edge, gap }, centred && styles.middle]}
    >
      {children}
    </ScrollView>
  );
}

/** One of a few, and only one at a time. */
export function Choices<K extends string>({
  options,
  picked,
  onPick,
  c,
  dark = false,
  snug = false,
  centred = false,
}: {
  options: { key: K; label: string; count?: number }[];
  picked: K;
  onPick: (key: K) => void;
  c: Column;
  dark?: boolean;
  /** What is under it brings its own room. */
  snug?: boolean;
  /** Over something that is the same on both sides. */
  centred?: boolean;
}) {
  if (options.length < 2) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      role="tablist"
      style={[styles.choices, snug && styles.snug]}
      contentContainerStyle={[
        styles.choicesIn,
        { paddingHorizontal: c.edge },
        centred && styles.centred,
      ]}
    >
      {options.map((o) => {
        const on = o.key === picked;
        return (
          <Pressable
            key={o.key}
            role="tab"
            aria-selected={on}
            onPress={() => onPick(o.key)}
            style={[
              styles.choice,
              dark ? styles.choiceDark : styles.choicePaper,
              on && (dark ? styles.onDark : styles.onPaper),
            ]}
          >
            <Text
              style={[
                styles.choiceText,
                dark && styles.light,
                on && (dark ? styles.textOnDark : styles.light),
              ]}
            >
              {o.label}
              {o.count ? <Text style={styles.count}>{`  ${o.count}`}</Text> : null}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Somewhere to go that is not the main thing to do. */
export function More({
  label,
  onPress,
  dark = false,
  role = 'link',
}: {
  label: string;
  onPress: () => void;
  dark?: boolean;
  role?: 'link' | 'button';
}) {
  return (
    <Pressable
      role={role}
      onPress={onPress}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.more,
        hovered && styles.moreOver,
      ]}
    >
      <Text style={[styles.moreText, dark && styles.moreDark]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  middle: { minWidth: '100%', justifyContent: 'center' },
  section: { marginTop: 48 },
  sectionWide: { marginTop: 76 },
  first: { marginTop: 0 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 },
  headWide: { marginBottom: 20 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 30,
    color: PAPER_TEXT.primary,
    flexShrink: 1,
  },
  titleWide: { fontSize: 30, lineHeight: 38 },
  light: { color: COLORS.beige },
  choices: { flexGrow: 0, marginBottom: 18 },
  snug: { marginBottom: 0 },
  choicesIn: { gap: 8 },
  centred: { marginHorizontal: 'auto' } as object,
  choice: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    justifyContent: 'center',
    transitionProperty: 'background-color',
    transitionDuration: '160ms',
  } as object,
  choicePaper: { backgroundColor: 'rgba(41,60,67,0.09)' },
  choiceDark: { backgroundColor: 'rgba(245,235,220,0.1)' },
  onPaper: { backgroundColor: COLORS.navy },
  onDark: { backgroundColor: COLORS.beige },
  choiceText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: PAPER_TEXT.primary },
  textOnDark: { color: COLORS.deepNavy },
  count: { fontFamily: 'Nunito_700Bold', fontSize: 13, opacity: 0.66 },
  more: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  moreOver: { opacity: 0.72 },
  moreText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    color: ORANGE_INK,
    textDecorationLine: 'underline',
    textUnderlineOffset: 4,
  } as object,
  moreDark: { color: INK_TEXT.muted },
});
