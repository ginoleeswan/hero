import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { STAT_FIELDS, type EditableFieldDef } from '../../../lib/db/contributions';
import type { HeroStats } from '../../../types';

// Edit-mode affordances: banner, chips, and the editable field rows.
export const editStyles = StyleSheet.create({
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(41,60,67,0.1)',
    cursor: 'pointer',
  } as object,
  editGroupLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: COLORS.orange,
    marginTop: 14,
    marginBottom: 2,
  } as object,
  editRowLabel: { fontFamily: 'Nunito_700Bold', fontSize: 13, color: COLORS.navy },
  editRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
    maxWidth: '60%',
  } as object,
  editRowValue: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    color: PAPER_TEXT.faint,
  } as object,
  editRowAdd: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    color: COLORS.orange,
  } as object,
  pencil: { paddingVertical: 2, paddingLeft: 7, cursor: 'pointer' } as object,
  // Card header row: title + pencil sit together, perfectly centered vertically.
  cardHeadRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 } as object,
});

// A subtle pencil for the right of a section header — clean glyph, no chip
// background, orange while its section is being edited.
export function WebSectionPencil({
  onPress,
  active,
  label = 'Edit',
}: {
  onPress: () => void;
  active?: boolean;
  label?: string;
}) {
  return (
    <Pressable onPress={onPress} style={editStyles.pencil} accessibilityLabel={label}>
      <MaterialCommunityIcons
        name="pencil"
        size={15}
        color={active ? COLORS.orange : 'rgba(41,60,67,0.4)'}
      />
    </Pressable>
  );
}

// Admin-only editable power-stat list — swaps in for the dial/bar view when an
// admin taps the stats pen. Shared by the desktop and mobile-web layouts.
export function StatEditList({
  stats,
  onPick,
}: {
  stats: HeroStats;
  onPick: (field: EditableFieldDef, current: string) => void;
}) {
  return (
    <View>
      {STAT_FIELDS.map((f) => {
        const cur = (stats.powerstats as Record<string, string>)[f.field] ?? '0';
        return (
          <Pressable
            key={f.field}
            onPress={() => onPick(f, cur)}
            style={editStyles.editRow as object}
          >
            <Text style={editStyles.editRowLabel}>{f.label}</Text>
            <View style={editStyles.editRowRight as object}>
              <Text style={editStyles.editRowValue as object}>{cur}</Text>
              <Ionicons name="pencil" size={14} color={COLORS.orange} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
