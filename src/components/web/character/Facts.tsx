// Everything there is to look up about them, and the way to put any of it right: them against
// the wall with how tall they are and what they look like, a line for each of the rest, and
// then every name they have gone by.
import { Fragment, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { drawingOf } from '../../../lib/character/drawings';
import { inchesOf, swatchOf } from '../../../lib/character/measure';
import { calledOf } from '../../../lib/character/names';
import { factsOf, shorten, sortFacts } from '../../../lib/character/page';
import { isBlankValue } from '../../../lib/contribute/missingFields';
import { DOSSIER_GROUPS } from '../../../lib/db/contributions';
import { stands } from '../../../lib/debate/stands';
import { Text } from '../../ui/Text';
import { editStyles } from './EditAffordances';
import { HeightChart } from './HeightChart';
import { Names } from './Names';
import { More, Section, type Column } from './parts';
import { Sticker } from './PowerStage';
import type { CharacterPageModel } from './types';

/** Between the picture and what is next to it. */
const BESIDE = 64;
/** More than this does not go in half of the column. */
const LONG = 42;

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
  const { looks, traits, lines, names } = sortFacts(facts, measuring);
  // The page has already called them these.
  const called = calledOf(names, [stats.name, stats.biography['full-name']]);
  const cut = !all && lines.some((f) => shorten(f.value) !== f.value);
  // Where there is room they are set big, two to a row.
  const big = c.wide && !beside;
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
          <View style={[styles.all, c.wide && styles.allWide]}>
            <View style={[styles.both, c.wide && styles.bothWide]}>
              {measuring ? (
                <HeightChart
                  id={id}
                  inches={inches}
                  said={tall.value}
                  looks={looks}
                  w={w}
                  h={Math.round(c.wide ? 500 : Math.min(420, w * 1.12))}
                />
              ) : null}
              <View style={styles.rest}>
                {traits.length > 0 ? (
                  <View style={[styles.traits, c.wide && styles.traitsWide]}>
                    {traits.map((f) => {
                      const hue =
                        f.label === 'Eyes' || f.label === 'Hair' ? swatchOf(f.value) : null;
                      return (
                        <View key={f.label}>
                          <Text style={styles.label}>{f.label}</Text>
                          <View style={styles.said}>
                            {hue ? (
                              <View style={[styles.swatch, { backgroundColor: hue }]} />
                            ) : null}
                            <Text style={[styles.value, big && styles.big]}>{f.value}</Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ) : null}
                {lines.length > 0 ? (
                  <View style={big && styles.cells}>
                    {lines.map((f) => {
                      const said = all ? f.value : shorten(f.value);
                      return (
                        <View
                          key={f.label}
                          style={[
                            styles.line,
                            big && styles.cell,
                            big && said.length > LONG && styles.whole,
                          ]}
                        >
                          <View style={[styles.drawing, big && styles.drawingBig]}>
                            <Sticker name={drawingOf(f.label, f.value)} />
                          </View>
                          <View style={styles.words}>
                            <Text style={styles.label}>{f.label}</Text>
                            <Text
                              style={[
                                styles.value,
                                big && (said.length > LONG * 2 ? styles.even : styles.big),
                              ]}
                            >
                              {said}
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                    {cut ? (
                      <More role="button" label="Show all of it" onPress={() => setAll(true)} />
                    ) : null}
                  </View>
                ) : null}
              </View>
            </View>
            {called.length > 0 ? (
              <Names names={called} width={c.column} wide={c.column > 700} />
            ) : null}
          </View>
        )}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  editing: { maxWidth: 640 },
  all: { gap: 30 },
  allWide: { gap: 44 },
  both: { gap: 28 },
  bothWide: { flexDirection: 'row', gap: BESIDE },
  rest: { flex: 1, minWidth: 0, gap: 28 },
  traits: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 26, rowGap: 14 },
  traitsWide: { columnGap: 44 },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(41,60,67,0.16)',
  },
  drawing: { width: 42, height: 42, flexShrink: 0 },
  drawingBig: { width: 58, height: 58 },
  words: { flex: 1, minWidth: 0 },
  // As far down as the picture next to them goes.
  cells: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'stretch',
    columnGap: 40,
  },
  cell: {
    flexGrow: 1,
    flexBasis: '44%',
    gap: 18,
    paddingVertical: 16,
  },
  whole: { flexBasis: '100%' },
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
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 25,
    color: PAPER_TEXT.primary,
  },
  big: { fontSize: 23, lineHeight: 30 },
  even: { fontFamily: 'FlameSans-Regular', fontSize: 18, lineHeight: 28 },
});
