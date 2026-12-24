// Where the page ends, which is somebody else's page: a few people out of their life who have
// not been at the front of it yet. Then where else they are, and the way to put anything right.
import { useMemo } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import type { Group } from '../../../lib/character/circle';
import { nextUp } from '../../../lib/character/next';
import { PersonCard } from '../../film/PersonCard';
import { over } from '../../film/Sections';
import { Passing } from '../../landing/Scrub';
import { elsewhereOf } from '../../HeroLinksRow';
import { Text } from '../../ui/Text';
import { Rail, Section, type Column } from './parts';
import type { CharacterPageModel, ReportTarget } from './types';

/** What a card is told about people that these ones do not need to say. */
const NOBODY = { publisher: null, alignment: null, full_name: null, fame_score: null };
const CARD = { wide: { w: 180, h: 240 }, narrow: { w: 156, h: 210 } };

export function Next({
  c,
  first,
  id,
  groups,
  teamFaces,
  router,
}: { c: Column; first?: boolean; groups: Group[] } & Pick<
  CharacterPageModel,
  'id' | 'teamFaces' | 'router'
>) {
  const still = useReducedMotion();
  const people = useMemo(() => nextUp(id, groups, teamFaces), [id, groups, teamFaces]);
  if (people.length < 2) return null;
  const { w, h } = CARD[c.wide ? 'wide' : 'narrow'];
  return (
    <Section title="Who next?" c={c} first={first}>
      <Passing still={still} style={styles.up}>
        <Rail c={c}>
          {people.map((p, i) => (
            <Pressable
              key={p.id}
              role="link"
              accessibilityLabel={p.name}
              onPress={
                () =>
                router.push(`/character/${p.id}?name=${encodeURIComponent(p.name)}` as Parameters<typeof router.push>[0]) // prettier-ignore
              }
              style={over}
            >
              <PersonCard part={{ hero: { ...NOBODY, ...p }, actor: null }} w={w} h={h} i={i} />
              <Text style={styles.why}>{p.why}</Text>
            </Pressable>
          ))}
        </Rail>
      </Passing>
    </Section>
  );
}

function Pill({
  icon,
  label,
  role,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  role: 'link' | 'button';
  onPress: () => void;
}) {
  // prettier-ignore
  return (
    <Pressable
      role={role}
      onPress={onPress}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.pill,
        hovered && styles.pillOver,
      ]}
    >
      <Ionicons aria-hidden name={icon} size={16} color={COLORS.navy} />
      <Text style={styles.pillText}>{label}</Text>
    </Pressable>
  );
}

export function Elsewhere({
  c,
  first,
  stats,
  links,
  setEditTarget,
  setReportCtx,
}: {
  c: Column;
  first?: boolean;
  setReportCtx: (to: ReportTarget | null) => void;
} & Pick<CharacterPageModel, 'stats' | 'links' | 'setEditTarget'>) {
  const places = elsewhereOf(links);
  return (
    <View
      style={[
        styles.end,
        c.wide && styles.endWide,
        first && styles.first,
        { marginHorizontal: c.edge },
      ]}
    >
      {places.length > 0 ? (
        <View role="region" aria-label="Elsewhere" style={styles.half}>
          <Text role="heading" aria-level={2} style={styles.ask}>
            {`${stats.name} elsewhere`}
          </Text>
          <View style={styles.pills}>
            {places.map((p) => (
              <Pill
                key={p.label}
                role="link"
                icon={p.icon}
                label={p.label}
                onPress={() => Linking.openURL(p.url)}
              />
            ))}
          </View>
        </View>
      ) : null}
      <View role="region" aria-label="Put something right" style={styles.half}>
        <Text role="heading" aria-level={2} style={styles.ask}>
          Something missing or wrong?
        </Text>
        <View style={styles.pills}>
          <Pill
            role="button"
            icon="bulb-outline"
            label="Add a fact"
            onPress={() => setEditTarget({ field: null, current: null })}
          />
          <Pill
            role="button"
            icon="flag-outline"
            label="Report a problem"
            onPress={() => setReportCtx({ context: 'page' })}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Only some of them are taller than their card. */
  up: { marginTop: -14 },
  why: {
    marginTop: 10,
    fontFamily: 'Nunito_700Bold',
    fontSize: 14.5,
    lineHeight: 20,
    color: PAPER_TEXT.muted,
  },
  end: {
    marginTop: 48,
    paddingTop: 28,
    gap: 28,
    borderTopWidth: 1,
    borderTopColor: 'rgba(41,60,67,0.12)',
  },
  endWide: { marginTop: 64, paddingTop: 36, flexDirection: 'row', gap: 72 },
  first: { marginTop: 0, paddingTop: 0, borderTopWidth: 0 },
  half: { flex: 1, gap: 12 },
  ask: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 22,
    color: PAPER_TEXT.primary,
  },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: 'rgba(41,60,67,0.09)',
    cursor: 'pointer',
  } as object,
  pillOver: { backgroundColor: 'rgba(41,60,67,0.17)' },
  pillText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: COLORS.navy },
});
