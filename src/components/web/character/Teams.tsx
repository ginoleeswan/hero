// The teams they have been in, each with a picture of who else is in it, and the names of
// whichever nobody has painted enough of.
import { Fragment, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useReducedMotion } from 'react-native-reanimated';
import { ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import { lineup, lineupsOf, type Lineup } from '../../../lib/character/lineup';
import { lightOf } from '../../../lib/debate/light';
import { groundOf } from '../../../lib/profile/star';
import { faceUri } from '../../film/faceUri';
import { boxStyle } from '../../game/packet/GuessField';
import { runOut } from '../../landing/Bust';
import { ink, lamp } from '../../landing/light';
import { Move, Passing } from '../../landing/Scrub';
import { Text } from '../../ui/Text';
import { Rail, Section, type Column } from './parts';
import type { CharacterPageModel } from './types';

const CARD = { wide: { w: 340, h: 208 }, narrow: { w: 272, h: 168 } };
/** For the tops of their heads. */
const OVER = 30;
const ROUND = 20;
/** Whoever is past the side of the screen has nobody to come up for. */
const MOVING = 3;

/** Some of them were filed away as Team_Weapon_X. */
const called = (name: string) => name.replace(/_/g, ' ').trim();

function Picture({
  team,
  w,
  h,
  i,
  near,
}: {
  team: Lineup;
  w: number;
  h: number;
  i: number;
  near: boolean;
}) {
  // prettier-ignore
  const looks = i % 2 ? 'left' : 'right';
  const placed = useMemo(
    () => lineup(team.people, { w, h, over: OVER, looks }),
    [team.people, w, h, looks],
  );
  const way = looks === 'right' ? 1 : -1;
  const light = lightOf(groundOf(placed[0]?.id));
  return (
    <View style={{ width: w, height: h + OVER }}>
      <View
        style={[
          styles.window,
          { height: h, backgroundImage: lamp(`${looks === 'right' ? 44 : 56}% 40%`, `${w * 0.8}px ${h * 0.96}px`, light) } as object, // prettier-ignore
        ]}
      />
      <View style={styles.clip}>
        {[...placed].reverse().map(({ id, spot, eyes }) => {
          const k = placed.findIndex((p) => p.id === id);
          const face = (
            <Image
              source={{ uri: faceUri(id, spot.w) }}
              style={[
                styles.at,
                boxStyle(spot),
                styles.stirs,
                runOut(spot.h * 0.97, spot.h, spot.painted, eyes - spot.y),
                {
                  transform: [
                    { translateX: near ? way * (k - (placed.length - 1) / 2) * 7 : 0 },
                    { translateY: near ? -3 : 0 },
                    { scaleX: spot.flip ? -1 : 1 },
                  ],
                },
              ]}
              contentFit="fill"
              loading="lazy"
              accessible={false}
            />
          );
          return i < MOVING ? (
            <Move
              key={id}
              style={StyleSheet.absoluteFill}
              keys={[
                [0.03 + i * 0.02 + k * 0.03, { y: h * 0.8, x: way * -18 }, 'cubic-bezier(0.2, 0.8, 0.3, 1)'], // prettier-ignore
                [0.24 + i * 0.02 + k * 0.03, { y: 0, x: 0 }],
              ]}
            >
              {face}
            </Move>
          ) : (
            <Fragment key={id}>{face}</Fragment>
          );
        })}
        <View style={styles.shade} />
      </View>
    </View>
  );
}

export function Teams({
  c,
  first,
  id,
  affiliations,
  teamFaces,
  resolveTeamId,
  router,
}: { c: Column; first?: boolean } & Pick<
  CharacterPageModel,
  'id' | 'affiliations' | 'teamFaces' | 'resolveTeamId' | 'router'
>) {
  const still = useReducedMotion();
  const pictured = useMemo(() => lineupsOf(teamFaces, id), [teamFaces, id]);
  if (affiliations.length === 0) return null;
  const go = (team: string) => router.push(`/team/${team}` as Parameters<typeof router.push>[0]);
  const shown = new Set(pictured.map((t) => t.id));
  // The ones with somewhere to go first.
  const rest = affiliations
    .filter((t) => !shown.has(resolveTeamId(t) ?? ''))
    .sort((a, b) => +!!resolveTeamId(b) - +!!resolveTeamId(a));
  const { w, h } = CARD[c.wide ? 'wide' : 'narrow'];
  return (
    <Section title={affiliations.length > 1 ? 'Their teams' : 'Their team'} c={c} first={first}>
      {pictured.length > 0 ? (
        <Passing still={still}>
          <Rail c={c} gap={c.wide ? 20 : 14}>
            {pictured.map((team, i) => (
              <Pressable
                key={team.id}
                role="link"
                accessibilityLabel={`${team.name}, ${team.members} members`}
                onPress={() => go(team.id)}
                style={[styles.card, { width: w }]}
              >
                {({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) => (
                  <>
                    <Picture team={team} w={w} h={h} i={i} near={!!hovered || pressed} />
                    <Text style={[styles.name, c.wide && styles.nameWide]} numberOfLines={2}>
                      {team.name}
                    </Text>
                    <Text style={styles.many}>
                      {`${team.people[0].name} and ${team.members - 2 > 1 ? `${team.members - 2} others` : 'another'}`}
                    </Text>
                  </>
                )}
              </Pressable>
            ))}
          </Rail>
        </Passing>
      ) : null}
      {rest.length > 0 ? (
        <Text
          style={[
            styles.also,
            c.wide && styles.alsoWide,
            { marginHorizontal: c.edge },
            pictured.length > 0 && styles.under,
          ]}
        >
          {pictured.length > 0 ? 'Also ' : ''}
          {rest.map((t, i) => {
            const team = resolveTeamId(t);
            return (
              <Fragment key={t}>
                {i === 0 ? '' : i === rest.length - 1 ? ' and ' : ', '}
                {team ? (
                  <Text role="link" onPress={() => go(team)} style={styles.link}>
                    {called(t)}
                  </Text>
                ) : (
                  called(t)
                )}
              </Fragment>
            );
          })}
          .
        </Text>
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  card: { cursor: 'pointer' } as object,
  window: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: ROUND,
    borderCurve: 'continuous',
    backgroundColor: '#12262f',
  },
  clip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
    borderBottomLeftRadius: ROUND,
    borderBottomRightRadius: ROUND,
  },
  at: { position: 'absolute' },
  stirs: {
    transitionProperty: 'transform',
    transitionDuration: '360ms',
    transitionTimingFunction: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
  } as object,
  shade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '44%',
    backgroundImage: `linear-gradient(to bottom, ${ink(0)}, ${ink(0.62)})`,
  } as object,
  name: {
    marginTop: 12,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 23,
    color: PAPER_TEXT.primary,
  },
  nameWide: { fontSize: 23, lineHeight: 30 },
  many: { fontFamily: 'Nunito_700Bold', fontSize: 14.5, lineHeight: 20, color: PAPER_TEXT.muted },
  also: {
    maxWidth: 760,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 28,
    color: PAPER_TEXT.muted,
  },
  alsoWide: { fontSize: 18, lineHeight: 32 },
  under: { marginTop: 22 },
  link: {
    color: ORANGE_INK,
    textDecorationLine: 'underline',
    textUnderlineOffset: 4,
    cursor: 'pointer',
  } as object,
});
