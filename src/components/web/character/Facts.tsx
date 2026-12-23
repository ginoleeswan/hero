// Everything there is to look up about them, and the way to put any of it right. Then when
// everybody was reading about them, and where else they are.
import { Fragment, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { ASKED, factsOf, shorten } from '../../../lib/character/page';
import { isBlankValue } from '../../../lib/contribute/missingFields';
import { DOSSIER_GROUPS } from '../../../lib/db/contributions';
import { HeroEventMoments } from '../../event/HeroEventMoments';
import { HeroLinksRow, heroLinksHasContent } from '../../HeroLinksRow';
import { Text } from '../../ui/Text';
import { editStyles } from './EditAffordances';
import { More, Section, type Column } from './parts';
import type { CharacterPageModel } from './types';

/** On a phone, before all of them. */
const FIRST = 5;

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
  stats,
  details,
  factsEditing,
  setFactsEditing,
  editValues,
  setEditTarget,
}: {
  c: Column;
  first?: boolean;
  /** Next to something else, so there is only room for the one column of them. */
  beside?: boolean;
} & Pick<
  CharacterPageModel,
  'stats' | 'details' | 'factsEditing' | 'setFactsEditing' | 'editValues' | 'setEditTarget'
>) {
  const [all, setAll] = useState(false);
  const facts = factsOf(stats, details);
  // Before all of them, the ones people ask about. It has already said which side they are on.
  const asked = facts.filter((f) => ASKED.includes(f.label));
  const others = facts.filter((f) => !ASKED.includes(f.label));
  // Asking somebody to press a button for one more line is not worth the button.
  const whole = all || c.wide || facts.length < FIRST + 3;
  const shown = whole ? facts : [...asked, ...others].slice(0, FIRST);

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
          <View style={c.wide && !beside && facts.length > 4 ? styles.columns : null}>
            {shown.map((f) => (
              <View key={f.label} style={styles.row}>
                <Text style={styles.label}>{f.label}</Text>
                <Text style={styles.value}>{all || c.wide ? f.value : shorten(f.value)}</Text>
              </View>
            ))}
          </View>
        )}
        {!factsEditing &&
        (!whole || (!all && !c.wide && facts.some((f) => shorten(f.value) !== f.value))) ? (
          <More
            role="button"
            label={`Show all ${facts.length} facts`}
            onPress={() => setAll(true)}
          />
        ) : null}
      </View>
    </Section>
  );
}

/** When everybody was reading about them, and where else they are. */
export function Elsewhere({
  c,
  eventMoments,
  links,
  router,
}: { c: Column } & Pick<CharacterPageModel, 'eventMoments' | 'links' | 'router'>) {
  const [events, setEvents] = useState(false);
  const moments = events ? eventMoments : eventMoments.slice(0, 3);
  return (
    <>
      {eventMoments.length > 0 ? (
        <Section title="Their biggest moments" c={c}>
          <View style={[styles.moments, { marginHorizontal: c.edge }]}>
            <Text style={styles.how}>
              How many times more people than usual were reading about them.
            </Text>
            <HeroEventMoments
              moments={moments}
              onPress={(slug, edition) =>
                router.push(`/event/${slug}/${edition}` as Parameters<typeof router.push>[0])
              }
            />
            {moments.length < eventMoments.length ? (
              <More
                role="button"
                label={`Show all ${eventMoments.length}`}
                onPress={() => setEvents(true)}
              />
            ) : null}
          </View>
        </Section>
      ) : null}
      {heroLinksHasContent(links) ? (
        <Section title="Elsewhere" c={c}>
          <HeroLinksRow links={links!} contentInset={c.edge} />
        </Section>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  editing: { maxWidth: 640 },
  columns: { columnCount: 2, columnGap: 72, display: 'block' } as object,
  row: {
    flexDirection: 'row',
    gap: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(41,60,67,0.1)',
    breakInside: 'avoid',
  } as object,
  label: {
    width: 104,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 22,
    color: PAPER_TEXT.muted,
  },
  value: {
    flex: 1,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 22,
    color: PAPER_TEXT.primary,
  },
  moments: { maxWidth: 640 },
  how: {
    marginTop: -8,
    marginBottom: 8,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 22,
    color: PAPER_TEXT.muted,
  },
});
