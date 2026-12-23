// Everything there is to look up about them, and the way to put any of it right: them against
// the wall with how tall they are, what people ask next, and every name they have gone by.
import { Fragment, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { inchesOf, swatchOf } from '../../../lib/character/measure';
import { ASKED, factsOf, shorten } from '../../../lib/character/page';
import { isBlankValue } from '../../../lib/contribute/missingFields';
import { DOSSIER_GROUPS } from '../../../lib/db/contributions';
import { stands } from '../../../lib/debate/stands';
import { Text } from '../../ui/Text';
import { editStyles } from './EditAffordances';
import { HeightChart } from './HeightChart';
import { More, Section, type Column } from './parts';
import type { CharacterPageModel } from './types';

/** On a phone, before all of them. */
const FIRST = 6;
/** And of what they are called. */
const NAMES = 8;

function EditFacts({
  editValues,
  setEditTarget,
}: Pick<CharacterPageModel, 'editValues' | 'setEditTarget'>) {
  return (
    <View style={styles.editing}>
      {DOSSIER_GROUPS.map((group) => (
        <Fragment key={group.key}>
          <Text style={editStyles.editGroupLabel}>{group.label}</Text>
          {group.fields.map((f) => {
            const v = editValues[f.field];
            const filled = !isBlankValue(v);
            return (
              <Pressable
                key={f.field}
                role="button"
                onPress={() => setEditTarget({ field: f, current: filled ? (v ?? null) : null })}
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
        role="button"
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
  );
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Every name they have gone by, and big, because it is what everybody else calls them. */
function Names({ value, all }: { value: string; all: boolean }) {
  const names = value.split(', ');
  const shown = all ? names : names.slice(0, NAMES);
  return (
    <View style={styles.names}>
      <Text style={styles.label}>Also known as</Text>
      <Text style={styles.called}>
        {shown.map((name, i) => (
          <Fragment key={name}>
            {/* A line never starts with what goes between two of them. */}
            <Text>{capital(name).replace(/ /g, '\u00a0')}</Text>
            {i < shown.length - 1 ? <Text style={styles.dot}>{'\u00a0· '}</Text> : null}
          </Fragment>
        ))}
      </Text>
    </View>
  );
}

export function Facts({
  c,
  first,
  beside = false,
  id,
  stats,
  details,
  factsEditing,
  setFactsEditing,
  editValues,
  setEditTarget,
}: {
  c: Column;
  first?: boolean;
  /** Next to something else, so there is only room for so much of it. */
  beside?: boolean;
} & Pick<
  CharacterPageModel,
  'id' | 'stats' | 'details' | 'factsEditing' | 'setFactsEditing' | 'editValues' | 'setEditTarget'
>) {
  const [all, setAll] = useState(false);
  const facts = factsOf(stats, details);
  const inches = inchesOf(stats.appearance.height);
  const tall = facts.find((f) => f.label === 'Height');
  // Against the wall, for whoever can be stood there.
  const measuring = !beside && !!tall && inches !== null && stands(id);
  const names = facts.find((f) => f.label === 'Also known as');
  const listed = facts.filter((f) => f !== names && !(measuring && f === tall));
  // Before all of them, the ones people ask about. It has already said which side they are on.
  const asked = [...listed.filter((f) => ASKED.includes(f.label)), ...listed.filter((f) => !ASKED.includes(f.label))]; // prettier-ignore
  // Asking somebody to press a button for one more line is not worth the button.
  const whole = all || c.wide || listed.length < FIRST + 3;
  const shown = whole ? listed : asked.slice(0, FIRST);
  // Whatever is too long for half of the way across goes after the ones that are not.
  const cells = [...shown.filter((f) => !f.long), ...shown.filter((f) => f.long)];
  const more = names && names.value.split(', ').length > NAMES;
  const w = c.wide ? Math.min(400, c.column * 0.36) : c.column;

  return (
    <Section
      title="The facts"
      c={c}
      first={first}
      onEdit={() => setFactsEditing((v) => !v)}
      editing={factsEditing}
      editLabel="Edit details"
    >
      <View style={{ paddingHorizontal: c.edge }}>
        {factsEditing ? (
          <EditFacts editValues={editValues} setEditTarget={setEditTarget} />
        ) : facts.length === 0 ? (
          <More
            role="button"
            label={`Add something you know about ${stats.name}`}
            onPress={() => setFactsEditing(true)}
          />
        ) : (
          <View style={[styles.both, c.wide && styles.bothWide]}>
            {measuring ? (
              <HeightChart
                id={id}
                inches={inches}
                said={tall.value}
                w={w}
                h={Math.round(c.wide ? 520 : Math.min(360, w * 0.98))}
              />
            ) : null}
            <View style={styles.rest}>
              <View style={styles.grid}>
                {cells.map((f) => {
                  const hue = f.label === 'Eyes' || f.label === 'Hair' ? swatchOf(f.value) : null;
                  return (
                    <View
                      key={f.label}
                      style={[
                        styles.cell,
                        c.wide && !beside && !measuring && styles.quarter,
                        f.long && styles.long,
                      ]}
                    >
                      <Text style={styles.label}>{f.label}</Text>
                      <View style={styles.said}>
                        {hue ? <View style={[styles.swatch, { backgroundColor: hue }]} /> : null}
                        <Text style={styles.value}>{whole ? f.value : shorten(f.value)}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
              {names ? <Names value={names.value} all={all} /> : null}
              {!whole || (more && !all) ? (
                <More
                  role="button"
                  label={whole ? 'Show all their names' : `Show all ${facts.length} facts`}
                  onPress={() => setAll(true)}
                />
              ) : null}
            </View>
          </View>
        )}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  editing: { maxWidth: 640 },
  both: { gap: 28 },
  bothWide: { flexDirection: 'row', gap: 64 },
  rest: { flex: 1, minWidth: 0, gap: 26 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 18, marginRight: -20 },
  cell: { width: '50%', paddingRight: 20, gap: 1 },
  quarter: { width: '25%' },
  long: { width: '100%' },
  label: { fontFamily: 'Nunito_700Bold', fontSize: 14.5, lineHeight: 20, color: PAPER_TEXT.muted },
  said: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  swatch: {
    width: 14,
    height: 14,
    borderRadius: 999,
    boxShadow: 'inset 0 0 0 1px rgba(11,24,32,0.22)',
  },
  value: {
    flexShrink: 1,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 18,
    lineHeight: 25,
    color: PAPER_TEXT.primary,
  },
  names: { gap: 4 },
  called: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 34, color: PAPER_TEXT.primary },
  dot: { color: COLORS.orange, marginHorizontal: 3 },
});
