import { Fragment, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { COLORS, ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import { isPresentableFact } from '../../../lib/characterFacts';
import { isBlankValue } from '../../../lib/contribute/missingFields';
import { DOSSIER_GROUPS, type EditableFieldDef } from '../../../lib/db/contributions';
import type { HeroStats } from '../../../types';
import { WebSectionPencil, editStyles } from './EditAffordances';

// Map the raw alignment value to a display label (mirrors the Explore stage).
function InfoRow({ label, value }: { label: string; value: string | null | undefined }) {
  if (!isPresentableFact(value)) return null;
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

// The dry label/value data (Profile + Appearance + Connections, plus the debut
// blurb) folded into one collapsed-by-default card — mirrors the native
// <Dossier> so web mobile reads the same way.
export function MobileDossier({
  stats,
  teams,
  eraSummary,
  editValues,
  onEditField,
}: {
  stats: HeroStats;
  teams?: string[] | null;
  eraSummary?: string | null;
  /** Editable field → current value, supplied by the screen (has both stats + details). */
  editValues?: Record<string, string | null | undefined>;
  onEditField?: (field: EditableFieldDef | null, current: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const { biography: bio, appearance: app, work, connections } = stats;

  const valid = isPresentableFact;
  const aliases = bio.aliases.filter(valid);
  const heightStr = app.height.filter(valid).join(' / ');
  const weightStr = app.weight.filter(valid).join(' / ');
  const affiliation = teams?.length ? teams.join(', ') : connections['group-affiliation'];

  const hasProfile =
    valid(bio['full-name']) ||
    valid(bio['alter-egos']) ||
    valid(bio['place-of-birth']) ||
    valid(bio['first-appearance']) ||
    aliases.length > 0;
  const hasAppearance =
    valid(app.gender) ||
    valid(app.race) ||
    !!heightStr ||
    !!weightStr ||
    valid(app['eye-color']) ||
    valid(app['hair-color']);
  const hasConnections = valid(work.occupation) || valid(work.base) || valid(affiliation);
  const hasEra = !!eraSummary;
  const hasAny = hasProfile || hasAppearance || hasConnections || hasEra;

  // Reading mode stays pristine: an empty dossier shows nothing.
  if (!hasAny) return null;

  return (
    <View>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        disabled={editing}
        style={[styles.dossierBar, (open || editing) && (styles.dossierBarOpen as object)]}
        accessibilityRole="button"
        accessibilityState={{ expanded: open || editing }}
      >
        <View style={styles.dossierBarText}>
          <Text style={styles.dossierTitle}>Dossier</Text>
          {!open && !editing ? (
            <Text style={styles.dossierHint}>Appearance, affiliations, relatives & more</Text>
          ) : null}
        </View>
        <View style={styles.dossierToggle}>
          {!editing ? (
            <>
              <Text style={styles.dossierToggleText}>{open ? 'Hide' : 'View'}</Text>
              <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={15} color={COLORS.navy} />
            </>
          ) : (
            <Text style={styles.dossierToggleText}>Done</Text>
          )}
          <WebSectionPencil
            active={editing}
            onPress={() => setEditing((e) => !e)}
            label="Edit dossier"
          />
        </View>
      </Pressable>
      {editing ? (
        <View style={styles.dossierBody}>
          {DOSSIER_GROUPS.map((group, gi) => (
            <Fragment key={group.key}>
              <Text
                style={[styles.dossierGroupLabel, gi > 0 && (styles.dossierGroupSpacing as object)]}
              >
                {group.label}
              </Text>
              {group.fields.map((f) => {
                const v = editValues?.[f.field];
                const filled = !isBlankValue(v);
                return (
                  <Pressable
                    key={f.field}
                    onPress={() => onEditField?.(f, filled ? (v ?? null) : null)}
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
          <Text style={[styles.dossierGroupLabel, styles.dossierGroupSpacing as object]}>
            Trivia
          </Text>
          <Pressable onPress={() => onEditField?.(null, null)} style={editStyles.editRow as object}>
            <Text style={editStyles.editRowLabel}>Did You Know fact</Text>
            <View style={editStyles.editRowRight as object}>
              <Text style={editStyles.editRowAdd as object}>Add</Text>
              <Ionicons name="bulb-outline" size={14} color={COLORS.orange} />
            </View>
          </Pressable>
        </View>
      ) : open ? (
        <View style={styles.dossierBody}>
          {hasEra ? (
            <>
              <Text style={styles.dossierGroupLabel}>Debut</Text>
              <Text style={styles.dossierEra}>{eraSummary}</Text>
            </>
          ) : null}
          {hasProfile ? (
            <>
              <Text
                style={[styles.dossierGroupLabel, hasEra && (styles.dossierGroupSpacing as object)]}
              >
                Profile
              </Text>
              <InfoRow label="Full name" value={bio['full-name']} />
              <InfoRow label="Alter egos" value={bio['alter-egos']} />
              <InfoRow label="Place of birth" value={bio['place-of-birth']} />
              <InfoRow label="First appearance" value={bio['first-appearance']} />
              {aliases.length > 0 ? <InfoRow label="Aliases" value={aliases.join(', ')} /> : null}
            </>
          ) : null}
          {hasAppearance ? (
            <>
              <Text
                style={[
                  styles.dossierGroupLabel,
                  hasProfile && (styles.dossierGroupSpacing as object),
                ]}
              >
                Appearance
              </Text>
              <InfoRow label="Gender" value={app.gender} />
              <InfoRow label="Race" value={app.race} />
              <InfoRow label="Height" value={heightStr} />
              <InfoRow label="Weight" value={weightStr} />
              <InfoRow label="Eyes" value={app['eye-color']} />
              <InfoRow label="Hair" value={app['hair-color']} />
            </>
          ) : null}
          {hasConnections ? (
            <>
              <Text
                style={[
                  styles.dossierGroupLabel,
                  (hasProfile || hasAppearance) && (styles.dossierGroupSpacing as object),
                ]}
              >
                Connections
              </Text>
              <InfoRow label="Occupation" value={work.occupation} />
              <InfoRow label="Base" value={work.base} />
              <InfoRow label="Group affiliation" value={affiliation} />
            </>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Dossier — collapsible card ported from the native screen.
  dossierBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: 'rgba(41,60,67,0.05)',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    cursor: 'pointer',
  } as object,
  dossierBarOpen: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  dossierBarText: { flex: 1 },
  dossierTitle: { fontFamily: 'Flame-Regular', fontSize: 18, color: COLORS.navy },
  dossierHint: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 12,
    color: '#54606A',
    marginTop: 3,
  },
  dossierToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(41,60,67,0.08)',
    borderRadius: 16,
    paddingLeft: 12,
    paddingRight: 9,
    paddingVertical: 7,
  },
  dossierToggleText: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: COLORS.navy },
  dossierBody: {
    backgroundColor: 'rgba(41,60,67,0.035)',
    borderBottomLeftRadius: 14,
    borderBottomRightRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 4,
  },
  dossierGroupLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    color: ORANGE_INK,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  dossierGroupSpacing: { marginTop: 18 },
  dossierEra: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 14.5,
    lineHeight: 22,
    color: COLORS.navy,
  },
  // Info rows
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f0ea',
  },
  infoLabel: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 12,
    color: PAPER_TEXT.faint,
    flexShrink: 0,
    marginRight: 8,
  },
  infoValue: {
    fontFamily: 'Flame-Regular',
    fontSize: 13,
    color: COLORS.navy,
    textAlign: 'right',
    flex: 1,
    textTransform: 'capitalize',
  },
});
