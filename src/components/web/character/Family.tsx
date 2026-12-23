// The family, as far as their grandparents and grandchildren, with everybody looking out of it.
// The line comes down through all of it as you go. The rest of it, a dozen generations for some,
// is a press away, and is there to be walked about in. It is drawn with FamilyTree, and where
// everybody is is lib/family/tree.
import { lazy, Suspense, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { PAPER_TEXT } from '../../../constants/colors';
import { headShapeForRole } from '../../../lib/family/kinshipGender';
import { fitLine } from '../../../lib/game/fit';
import { familyLine } from '../../../lib/family/line';
import { INTO, treeOf, type Seat } from '../../../lib/family/tree';
import { HouseFooterLink } from '../../family/HouseLinks';
import type { Key as MoveKey } from '../../../lib/landing/scroll';
import { Move, Passing, Unroll } from '../../landing/Scrub';
import { CallButton } from '../../landing/CallButton';
import { Text } from '../../ui/Text';
import { Generations, Key, LEAVES, Person, Vine } from './FamilyTree';
import { Rail, Section, type Column } from './parts';
import type { Walker } from '../../../hooks/useFamilyWalk';
import type { CharacterPageModel } from './types';

const FamilyWalk = lazy(() => import('./FamilyWalk').then((m) => ({ default: m.FamilyWalk })));

/** How far up the screen the end of the line is, as it comes down. */
const TIP = 0.26;
/** How many generations each way there are here. */
const NEAR = 2;
const NOBODY: Seat[] = [];

const LANDS = 'cubic-bezier(0.2, 0.8, 0.3, 1)';
/** Out of the end of the branch, and to and fro on it until it has stopped. */
const swung = (at: (y: number) => number, y: number, way: 1 | -1): MoveKey[] => [
  [at(y - 80), { s: 0.55, r: 15 * way }, LANDS],
  [at(y - 10), { s: 1, r: -9 * way }],
  [at(y + 60), { r: 5 * way }],
  [at(y + 125), { r: -2.5 * way }],
  [at(y + 180), { r: 0 }],
];

export function Family({
  c,
  first,
  stats,
  heroRow,
  family,
  heroHouses,
  router,
}: { c: Column; first?: boolean } & Pick<
  CharacterPageModel,
  'stats' | 'heroRow' | 'family' | 'heroHouses' | 'router'
>) {
  const still = useReducedMotion();
  const screen = useWindowDimensions().height;
  const [open, setOpen] = useState<Walker | null>(null);
  // Two or three of them are not a tree, and do not get to come in like one.
  const grand = family.length > 3;
  const tree = useMemo(
    () => treeOf(family, { width: c.column, wide: c.wide, near: NEAR, grand }),
    [family, c.column, c.wide, grand],
  );
  const { height, seats, strands, rows, listed, deeper } = tree;
  const [touched, setTouched] = useState<Seat | null>(null);
  if (family.length === 0) return null;
  const go = (who: { id: string; name: string }) =>
    router.push(`/character/${who.id}?name=${encodeURIComponent(who.name)}` as Parameters<typeof router.push>[0]); // prettier-ignore
  const ends = new Set(
    strands
      .filter((t) => t.kind !== 'wed' && t.kind !== 'stem')
      .map((t) => {
        const [[x0], [x, y]] = [t.path[t.path.length - 2], t.path[t.path.length - 1]];
        return Math.abs(x0 - x) < 1 ? `${x}|${y}` : '';
      }),
  );
  /** Down from a branch, and not out from the side of one. */
  const hangs = (s: Seat) => ends.has(`${s.x}|${s.y}`);
  /** When the end of the line has come down this far. */
  const at = (y: number) => (y + TIP * screen) / (height + screen);
  const me = {
    id: heroRow?.id ?? '',
    name: stats.name,
    avatar_url: heroRow?.avatar_url ?? null,
    portrait_url: stats.image.portraitUrl || null,
    shape: headShapeForRole(
      /^f/i.test(stats.appearance.gender)
        ? 'daughter'
        : /^m/i.test(stats.appearance.gender)
          ? 'son'
          : '',
    ),
  };
  const all = deeper ? `Open all ${rows.length + deeper} generations` : 'Open the whole tree';
  const title = `${stats.name}’s family`;
  const size = Math.floor(fitLine(title, c.column, c.wide ? 46 : 30));
  const body = (
    <>
      {seats.length > 0 ? (
        <Passing still={still} rest={1}>
          <View
            style={[
              { height, marginHorizontal: c.edge },
              !grand && !c.wide && !!rows[0]?.label && styles.under,
            ]}
          >
            <style>{LEAVES}</style>
            <Unroll span={[at(0), at(height)]} style={StyleSheet.absoluteFill}>
              <Vine tree={tree} width={c.column} wide={c.wide} near={touched} />
            </Unroll>
            <Generations rows={rows} width={c.column} wide={c.wide} />
            {seats.map((s) => (
              <Move
                key={s.member?.id ?? 'me'}
                keys={
                  hangs(s)
                    ? [[at(s.y - 80), { o: 0 }, LANDS], [at(s.y - 10), { o: 1 }]] // prettier-ignore
                    : [
                        [at(s.y - 70), { y: 22, s: s.member ? 0.92 : 0.8, o: 0 }, LANDS],
                        [at(s.y + 20), { y: 0, s: 1, o: 1 }],
                      ]
                }
                style={[styles.at, { left: s.x - s.w / 2, top: s.y - s.w / 2, width: s.w }]}
              >
                <Person
                  onNear={() => setTouched(s)}
                  seat={s}
                  swing={hangs(s) ? swung(at, s.y, s.x > c.column / 2 ? 1 : -1) : undefined}
                  looks={s.x > c.column / 2 ? 'left' : 'right'}
                  who={me}
                  onPress={setOpen}
                />
              </Move>
            ))}
          </View>
        </Passing>
      ) : null}
      {listed.length > 0 ? (
        <View style={seats.length > 0 && (c.wide ? styles.widerWide : styles.wider)}>
          {seats.length > 0 ? (
            <Text
              role="heading"
              aria-level={3}
              style={[
                styles.also,
                (c.wide || grand) && styles.middle,
                { paddingHorizontal: c.edge },
              ]}
            >
              The wider family
            </Text>
          ) : null}
          <Rail c={c} gap={10} centred={(c.wide || grand) && seats.length > 0}>
            {listed.map((member) => (
              <View key={member.id} style={styles.listed}>
                <Person seat={{ member, w: 72, room: 108 }} who={me} onPress={setOpen} />
              </View>
            ))}
          </Rail>
        </View>
      ) : null}
      <View style={[styles.doors, { paddingHorizontal: c.edge }]}>
        {family.length > 2 || family.some((m) => m.heroId) ? (
          <CallButton
            quiet
            paper
            role="button"
            icon="expand"
            label={all}
            onPress={() => setOpen(me)}
          />
        ) : null}
        <Key members={family} strands={tree.strands} />
        {heroHouses.length > 0 ? (
          <View style={styles.house}>
            <HouseFooterLink houses={heroHouses} heroId={heroRow?.id ?? null} />
          </View>
        ) : null}
      </View>
      {open ? (
        <Suspense fallback={null}>
          <FamilyWalk
            start={me}
            family={family}
            first={open}
            onClose={() => setOpen(null)}
            onMeet={(who) => {
              setOpen(null);
              if (who.id !== me.id) go(who);
            }}
          />
        </Suspense>
      ) : null}
    </>
  );
  if (!grand)
    return (
      <Section title="The family" c={c} first={first}>
        {body}
      </Section>
    );
  // It has a page of its own to grow down: the line comes in over the edge of the paper from
  // whatever was before it, goes behind what this is called, and out of the other side.
  const over = c.wide ? (first ? 132 : 96) : first ? 84 : 64;
  return (
    <View
      role="region"
      aria-label={title}
      style={[styles.grand, first ? { marginTop: c.wide ? -60 : -32 } : styles.after]}
    >
      <View style={{ height: over }}>
        {seats.length > 0 && tree.strands.some((s) => s.key === 'up') ? (
          <Vine
            tree={{ strands: [{ key: 'in', kind: 'born', path: [[c.width / 2, -4], [c.width / 2, over - 18]] }], seats: NOBODY, height: over }} // prettier-ignore
            width={c.width}
            wide={c.wide}
          />
        ) : null}
      </View>
      <Text
        role="heading"
        aria-level={2}
        style={[styles.title, { fontSize: size, lineHeight: Math.ceil(size * 1.24) }]}
      >
        {title}
      </Text>
      <Text style={[styles.line, c.wide && styles.lineWide]}>{familyLine(family)}</Text>
      <View style={{ height: INTO + (c.wide ? 34 : 24) }} />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  /** What the first of them are is written over them, and not over what this is called. */
  under: { marginTop: 50 },
  grand: { paddingBottom: 8 },
  after: { marginTop: 48 },
  title: { fontFamily: 'Flame-Regular', color: PAPER_TEXT.primary, textAlign: 'center' },
  line: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 6,
    paddingHorizontal: 28,
    color: PAPER_TEXT.muted,
    textAlign: 'center',
  },
  lineWide: { fontSize: 18, lineHeight: 26, marginTop: 8 },
  middle: { textAlign: 'center' },
  wider: { marginTop: 40 },
  widerWide: { marginTop: 56 },
  also: {
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 24,
    marginBottom: 10,
    color: PAPER_TEXT.primary,
  },
  listed: { width: 108, height: 134, paddingTop: 8, alignItems: 'center' },
  doors: { marginTop: 32, gap: 14, alignItems: 'center' },
  house: { width: '100%', maxWidth: 360, marginTop: 6 },
});
