// Everybody in their life when nobody has cut them out of their painting to stand on a stage
// with anybody: each of them stands up out of their own light, one kind at a time, and all of
// them go to a page of their own. Then their teams, which everybody has here.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import type { Group, Tie } from '../../../lib/character/circle';
import type { TitleHero } from '../../../lib/db/titles';
import { PersonCard } from '../../film/PersonCard';
import { over } from '../../film/Sections';
import { CallButton } from '../../landing/CallButton';
import { Passing } from '../../landing/Scrub';
import { Text } from '../../ui/Text';
import { Choices, More, Rail, Section, type Column } from './parts';
import type { CharacterPageModel } from './types';

const CARD = { wide: { w: 214, h: 286 }, narrow: { w: 156, h: 210 } };
/** There is a row of these at a time, and the rest come when somebody goes to look. */
const FIRST = 10;
const TEAMS = 8;
type Router = CharacterPageModel['router'];
const goer = (router: Router) => (path: string) =>
  router.push(path as Parameters<Router['push']>[0]);

export function People({
  c,
  groups,
  id,
  router,
}: { c: Column; groups: Group[] } & Pick<CharacterPageModel, 'id' | 'router'>) {
  const still = useReducedMotion();
  const [chosen, setChosen] = useState<Tie | null>(null);
  const [further, setFurther] = useState(false);
  const go = goer(router);
  const group = groups.find((g) => g.key === chosen) ?? groups[0];
  if (!group) return null;
  const { w, h } = CARD[c.wide ? 'wide' : 'narrow'];
  return (
    <Section title={groups.length > 1 ? 'Friends and enemies' : group.alone} c={c}>
      <Choices
        options={groups.map((g) => ({ key: g.key, label: g.label, count: g.people.length }))}
        picked={group.key}
        onPick={(k) => {
          setChosen(k);
          setFurther(false);
        }}
        c={c}
        snug
      />
      <Passing still={still} key={group.key}>
        <View onPointerEnter={() => setFurther(true)} onTouchStart={() => setFurther(true)}>
          <Rail c={c}>
            {(further ? group.people : group.people.slice(0, FIRST)).map((p, i) => (
              <Pressable
                key={p.id}
                role="link"
                accessibilityLabel={p.name}
                onPress={() => go(`/character/${p.id}?name=${encodeURIComponent(p.name)}`)}
                style={over}
              >
                <PersonCard part={{ hero: p as TitleHero, actor: null }} w={w} h={h} i={i} />
              </Pressable>
            ))}
          </Rail>
        </View>
      </Passing>
      <View style={[styles.door, { paddingHorizontal: c.edge }]}>
        <CallButton
          label="See how everyone’s connected"
          quiet
          paper
          onPress={() => go(`/social-web/${id}`)}
        />
      </View>
    </Section>
  );
}

export function Teams({
  c,
  first,
  affiliations,
  resolveTeamId,
  router,
}: { c: Column; first?: boolean } & Pick<
  CharacterPageModel,
  'affiliations' | 'resolveTeamId' | 'router'
>) {
  const [all, setAll] = useState(false);
  const go = goer(router);
  if (affiliations.length === 0) return null;
  // The ones with somewhere to go first.
  const teams = [...affiliations].sort((a, b) => +!!resolveTeamId(b) - +!!resolveTeamId(a));
  const chip = (t: string) => {
    const team = resolveTeamId(t);
    return team ? (
      <Pressable
        key={t}
        role="link"
        onPress={() => go(`/team/${team}`)}
        style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
          styles.chip,
          styles.link,
          hovered && styles.linkOver,
        ]}
      >
        <Text style={styles.chipText}>{t}</Text>
      </Pressable>
    ) : (
      <View key={t} style={[styles.chip, styles.plain]}>
        <Text style={[styles.chipText, styles.plainText]}>{t}</Text>
      </View>
    );
  };
  return (
    <Section title={teams.length > 1 ? 'Their teams' : 'Their team'} c={c} first={first}>
      {c.wide ? (
        <View style={[styles.teams, { paddingHorizontal: c.edge }]}>
          <View style={styles.chips}>{(all ? teams : teams.slice(0, TEAMS)).map(chip)}</View>
          {teams.length > TEAMS ? (
            <More
              role="button"
              label={all ? 'Show fewer' : `Show all ${teams.length} teams`}
              onPress={() => setAll((v) => !v)}
            />
          ) : null}
        </View>
      ) : (
        <Rail c={c} gap={8}>
          {teams.map(chip)}
        </Rail>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  door: { flexDirection: 'row', marginTop: 22 },
  teams: { gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', borderRadius: 999, paddingHorizontal: 16 },
  link: { backgroundColor: 'rgba(41,60,67,0.09)', cursor: 'pointer' } as object,
  linkOver: { backgroundColor: 'rgba(41,60,67,0.17)' },
  plain: { boxShadow: 'inset 0 0 0 1px rgba(41,60,67,0.16)' },
  chipText: { fontFamily: 'Nunito_700Bold', fontSize: 14.5, color: COLORS.navy },
  plainText: { color: PAPER_TEXT.muted },
});
