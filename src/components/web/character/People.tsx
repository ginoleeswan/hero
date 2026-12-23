// Everybody in their life when nobody has cut them out of their painting to stand on a stage
// with anybody: each of them stands up out of their own light, one kind at a time, and all of
// them go to a page of their own.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import type { Group, Tie } from '../../../lib/character/circle';
import type { TitleHero } from '../../../lib/db/titles';
import { PersonCard } from '../../film/PersonCard';
import { over } from '../../film/Sections';
import { CallButton } from '../../landing/CallButton';
import { Passing } from '../../landing/Scrub';
import { allOf, CROWD, Everybody } from './Everybody';
import { Choices, More, Rail, Section, type Column } from './parts';
import type { CharacterPageModel } from './types';

const CARD = { wide: { w: 214, h: 286 }, narrow: { w: 156, h: 210 } };
/** There is a row of these at a time, and the rest come when somebody goes to look. */
const FIRST = 10;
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
  const [all, setAll] = useState(false);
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
          setAll(false);
        }}
        c={c}
        snug
      />
      {all ? (
        <Everybody
          people={group.people}
          c={c}
          onGo={(p) => go(`/character/${p.id}?name=${encodeURIComponent(p.name)}`)}
        />
      ) : (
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
      )}
      <View style={[styles.door, { paddingHorizontal: c.edge }]}>
        {group.people.length > CROWD ? (
          <CallButton
            role="button"
            label={allOf(group, all)}
            quiet
            paper
            onPress={() => setAll(!all)}
          />
        ) : null}
        <More label="See how everyone’s connected" onPress={() => go(`/social-web/${id}`)} />
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  door: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 20,
    rowGap: 14,
    marginTop: 22,
  },
});
