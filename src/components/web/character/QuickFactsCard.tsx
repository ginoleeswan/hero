import { Fragment, type ComponentProps } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { cleanFact } from '../../../lib/characterFacts';
import { isBlankValue } from '../../../lib/contribute/missingFields';
import { DOSSIER_GROUPS } from '../../../lib/db/contributions';
import { WebSectionPencil, editStyles } from './EditAffordances';
import { sectionStyles } from './sectionStyles';
import type { CharacterPageModel } from './types';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

// A value that's blank or only separators (e.g. "/" when height fields are empty)
// counts as missing — keeps the Quick Facts grid free of empty tiles.
function genderIcon(value: string | null | undefined): IoniconName {
  const v = (value ?? '').toLowerCase();
  if (v.includes('female')) return 'female-outline';
  if (v.includes('male')) return 'male-outline';
  return 'transgender-outline';
}

// One Quick-Facts card: a compact square tile — icon, value, tiny label. Short
// facts sit two-up; long ones (full name, birthplace…) span the row via `wide`.
// `accent` tints the whole card + icon + value (used for alignment, the one pop
// of colour in the panel).
function FactTile({
  icon,
  label,
  value,
  wide,
  accent,
  iconTint,
}: {
  icon: IoniconName;
  label: string;
  value: string | null | undefined;
  wide?: boolean;
  accent?: string;
  /** Ambient page accent for the icon when the tile itself isn't accent-tinted. */
  iconTint?: string;
}) {
  const v = cleanFact(value);
  if (!v) return null;
  const tint = accent ? { backgroundColor: accent + '14', borderColor: accent + '33' } : null;
  return (
    <View style={[styles.factTile, wide && styles.factTileWide, tint] as object}>
      <Text style={styles.factLabel}>{label}</Text>
      <View style={styles.factValueRow}>
        <Ionicons name={icon} size={12} color={accent ?? iconTint ?? COLORS.navy + '70'} />
        <Text
          style={[styles.factValue, accent ? { color: accent } : null] as object}
          numberOfLines={2}
        >
          {v}
        </Text>
      </View>
    </View>
  );
}

// Quick Facts — the desktop side rail's fact grid, which swaps for the
// editable field list while its pencil is active.
export function QuickFactsCard({
  factsEditing,
  setFactsEditing,
  editValues,
  setEditTarget,
  stats,
  details,
  alignmentColor,
  theme,
}: Pick<
  CharacterPageModel,
  | 'factsEditing'
  | 'setFactsEditing'
  | 'editValues'
  | 'setEditTarget'
  | 'stats'
  | 'details'
  | 'alignmentColor'
  | 'theme'
>) {
  return (
    <View style={sectionStyles.card}>
      <View style={editStyles.cardHeadRow as object}>
        <Text style={[sectionStyles.cardTitle, { marginBottom: 0 }]}>
          {factsEditing ? 'Edit details' : 'Quick Facts'}
        </Text>
        <WebSectionPencil
          active={factsEditing}
          onPress={() => setFactsEditing((s) => !s)}
          label="Edit details"
        />
      </View>
      <View style={sectionStyles.cardDivider} />
      {factsEditing ? (
        <View>
          {DOSSIER_GROUPS.map((group) => (
            <Fragment key={group.key}>
              <Text style={editStyles.editGroupLabel}>{group.label}</Text>
              {group.fields.map((f) => {
                const v = editValues[f.field];
                const filled = !isBlankValue(v);
                return (
                  <Pressable
                    key={f.field}
                    onPress={() =>
                      setEditTarget({
                        field: f,
                        current: filled ? (v ?? null) : null,
                      })
                    }
                    style={editStyles.editRow as object}
                  >
                    <Text style={editStyles.editRowLabel}>{f.label}</Text>
                    <View style={editStyles.editRowRight as object}>
                      <Text
                        style={(filled ? editStyles.editRowValue : editStyles.editRowAdd) as object}
                        numberOfLines={1}
                      >
                        {filled ? v : 'Add'}
                      </Text>
                      <Ionicons name={filled ? 'pencil' : 'add'} size={14} color={COLORS.orange} />
                    </View>
                  </Pressable>
                );
              })}
            </Fragment>
          ))}
          <Text style={editStyles.editGroupLabel}>Trivia</Text>
          <Pressable
            onPress={() => setEditTarget({ field: null, current: null })}
            style={editStyles.editRow as object}
          >
            <Text style={editStyles.editRowLabel}>Did You Know fact</Text>
            <View style={editStyles.editRowRight as object}>
              <Text style={editStyles.editRowAdd as object}>Add</Text>
              <Ionicons name="bulb-outline" size={14} color={COLORS.orange} />
            </View>
          </Pressable>
        </View>
      ) : (
        <View style={styles.factGrid}>
          {(() => {
            const rows = (
              [
                {
                  icon: 'shield-half-outline',
                  label: 'Alignment',
                  value: stats.biography.alignment,
                  accent: alignmentColor,
                },
                { icon: 'planet-outline', label: 'Origin', value: details.origin },
                {
                  icon: genderIcon(stats.appearance.gender),
                  label: 'Gender',
                  value: stats.appearance.gender,
                },
                {
                  icon: 'people-outline',
                  label: 'Race',
                  value: stats.appearance.race,
                },
                {
                  icon: 'swap-vertical-outline',
                  label: 'Height',
                  value: stats.appearance.height.join(' / '),
                },
                {
                  icon: 'barbell-outline',
                  label: 'Weight',
                  value: stats.appearance.weight.join(' / '),
                },
                {
                  icon: 'id-card-outline',
                  label: 'Full name',
                  value: stats.biography['full-name'],
                  wide: true,
                },
                {
                  icon: 'location-outline',
                  label: 'Place of birth',
                  value: stats.biography['place-of-birth'],
                  wide: true,
                },
                {
                  icon: 'briefcase-outline',
                  label: 'Occupation',
                  value: stats.work.occupation,
                  wide: true,
                },
                {
                  icon: 'business-outline',
                  label: 'Base',
                  value: stats.work.base,
                  wide: true,
                },
              ] as {
                icon: IoniconName;
                label: string;
                value: string | null | undefined;
                wide?: boolean;
                accent?: string;
              }[]
            ).filter((r) => cleanFact(r.value));
            return rows.map((r) => (
              <FactTile
                key={r.label}
                icon={r.icon}
                label={r.label}
                value={r.value}
                wide={r.wide}
                accent={r.accent}
                iconTint={theme.accent}
              />
            ));
          })()}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Quick Facts — compact square card grid (two-up; long facts span the row)
  factGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  factTile: {
    width: '48.5%',
    backgroundColor: COLORS.navy + '06',
    borderWidth: 1,
    borderColor: 'rgba(41,60,67,0.10)',
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 9,
    gap: 2,
  } as object,
  factTileWide: { width: '100%' } as object,
  factLabel: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 8.5,
    color: PAPER_TEXT.faint,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  factValueRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  factValue: {
    fontFamily: 'Flame-Regular',
    fontSize: 13,
    color: COLORS.navy,
    lineHeight: 16,
    textTransform: 'capitalize',
    flexShrink: 1,
  },
});
