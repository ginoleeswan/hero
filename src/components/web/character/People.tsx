// Everybody in their life. Each of them stands up out of their own light, one kind at a time,
// and all of them go to a page of their own. Then how they are all connected, and their teams.
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { likeliest } from '../../../lib/character/page';
import type { TitleHero } from '../../../lib/db/titles';
import { FamilyCanvas } from '../../family/FamilyCanvas.web';
import { PersonCard } from '../../film/PersonCard';
import { over } from '../../film/Sections';
import { CallButton } from '../../landing/CallButton';
import { Passing } from '../../landing/Scrub';
import { Text } from '../../ui/Text';
import { Choices, More, Rail, Section, type Column } from './parts';
import type { CharacterPageModel } from './types';

const CARD = { wide: { w: 214, h: 286 }, narrow: { w: 156, h: 210 } };
type Kind = 'enemy' | 'ally' | 'family' | 'teammate';
const KINDS: { key: Kind; label: string; alone: string }[] = [
  { key: 'enemy', label: 'Enemies', alone: 'Their enemies' },
  { key: 'ally', label: 'Allies', alone: 'Their allies' },
  { key: 'family', label: 'Family', alone: 'Their family' },
  { key: 'teammate', label: 'Teammates', alone: 'Their teammates' },
];
/** There is a row of these at a time, and the rest come when somebody goes to look. */
const FIRST = 10;
const TEAMS = 8;

export function People({
  c,
  first,
  id,
  stats,
  heroRow,
  family,
  heroHouses,
  router,
  relatedHeroMap,
  enemyNames,
  allyNames,
  teammateNames,
  affiliations,
  resolveTeamId,
}: { c: Column; first?: boolean } & Pick<
  CharacterPageModel,
  | 'id'
  | 'stats'
  | 'heroRow'
  | 'family'
  | 'heroHouses'
  | 'router'
  | 'relatedHeroMap'
  | 'enemyNames'
  | 'allyNames'
  | 'teammateNames'
  | 'affiliations'
  | 'resolveTeamId'
>) {
  const still = useReducedMotion();
  const [chosen, setChosen] = useState<Kind | null>(null);
  const [further, setFurther] = useState(false);
  const [allTeams, setAllTeams] = useState(false);
  const go = (path: string) => router.push(path as Parameters<typeof router.push>[0]);

  const { publisher, alignment } = stats.biography;
  const groups = useMemo(() => {
    const of = (names: string[]) => names.flatMap((n) => relatedHeroMap.get(n) ?? []);
    const about = { publisher, alignment };
    const people = {
      enemy: likeliest('enemy', about, of(enemyNames)),
      ally: likeliest('ally', about, of(allyNames)),
      teammate: of(teammateNames),
      family: [],
    };
    return KINDS.map((k) => ({
      ...k,
      people: people[k.key],
      count: k.key === 'family' ? family.length : people[k.key].length,
    })).filter((k) => k.count > 0);
  }, [relatedHeroMap, enemyNames, allyNames, teammateNames, family, publisher, alignment]);
  const group = groups.find((g) => g.key === chosen) ?? groups[0];
  if (!group && affiliations.length === 0) return null;

  const { w, h } = CARD[c.wide ? 'wide' : 'narrow'];
  const shown = group ? (further ? group.people : group.people.slice(0, FIRST)) : [];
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
    <Section
      title={!group ? 'Their teams' : groups.length > 1 ? 'Friends and enemies' : group.alone}
      c={c}
      first={first}
    >
      {group ? (
        <>
          <Choices
            options={groups.map((g) => ({ key: g.key, label: g.label, count: g.count }))}
            picked={group.key}
            onPick={(k) => {
              setChosen(k);
              setFurther(false);
            }}
            c={c}
            snug={group.key !== 'family'}
          />
          {group.key === 'family' ? (
            <View style={{ paddingHorizontal: c.edge }}>
              <FamilyCanvas
                bare
                heroName={stats.name}
                heroImage={stats.image.portraitUrl || stats.image.url || null}
                heroAvatar={heroRow?.avatar_url ?? null}
                heroId={heroRow?.id ?? null}
                members={family}
                houses={heroHouses}
              />
            </View>
          ) : (
            <Passing still={still} key={group.key}>
              <View onPointerEnter={() => setFurther(true)} onTouchStart={() => setFurther(true)}>
                <Rail c={c}>
                  {shown.map((p, i) => (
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
          )}
          <View style={[styles.door, { paddingHorizontal: c.edge }]}>
            <CallButton
              label="See how everyone’s connected"
              quiet
              paper
              onPress={() => go(`/social-web/${id}`)}
            />
          </View>
        </>
      ) : null}
      {teams.length > 0 ? (
        <View style={[styles.teams, { paddingHorizontal: c.edge }, !group && styles.first]}>
          {group ? <Text style={styles.on}>On these teams</Text> : null}
          {c.wide ? (
            <>
              <View style={styles.chips}>
                {(allTeams ? teams : teams.slice(0, TEAMS)).map(chip)}
              </View>
              {teams.length > TEAMS ? (
                <More
                  role="button"
                  label={allTeams ? 'Show fewer' : `Show all ${teams.length} teams`}
                  onPress={() => setAllTeams((v) => !v)}
                />
              ) : null}
            </>
          ) : (
            <View style={{ marginHorizontal: -c.edge }}>
              <Rail c={c} gap={8}>
                {teams.map(chip)}
              </Rail>
            </View>
          )}
        </View>
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  door: { flexDirection: 'row', marginTop: 22 },
  teams: { marginTop: 30, gap: 10 },
  first: { marginTop: 0 },
  on: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 24,
    color: PAPER_TEXT.primary,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', borderRadius: 999, paddingHorizontal: 16 },
  link: { backgroundColor: 'rgba(41,60,67,0.09)', cursor: 'pointer' } as object,
  linkOver: { backgroundColor: 'rgba(41,60,67,0.17)' },
  plain: { boxShadow: 'inset 0 0 0 1px rgba(41,60,67,0.16)' },
  chipText: { fontFamily: 'Nunito_700Bold', fontSize: 14.5, color: COLORS.navy },
  plainText: { color: PAPER_TEXT.muted },
});
