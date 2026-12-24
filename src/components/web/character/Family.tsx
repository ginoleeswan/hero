// The family, as far as their grandparents and grandchildren, with everybody looking out of it.
// It is come upon close up, on whoever it is about, and grows out of them as you scroll while
// all of the others arrive on their branches (lib/family/camera). The rest of it, a dozen generations for
// some, is a press away, and is there to be walked about in. It is drawn with FamilyTree, and
// where everybody is is lib/family/tree.
import { lazy, Suspense, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { PAPER_TEXT, SURFACE } from '../../../constants/colors';
import { headShapeForRole } from '../../../lib/family/kinshipGender';
import { fitLine } from '../../../lib/game/fit';
import { familyLine } from '../../../lib/family/line';
import { INTO, treeOf, type Seat } from '../../../lib/family/tree';
import { HouseFooterLink } from '../../family/HouseLinks';
import type { Key as MoveKey } from '../../../lib/landing/scroll';
import { shotsOf } from '../../../lib/family/camera';
import { Halted, Move, Passing, Uncover } from '../../landing/Scrub';
import { CallButton } from '../../landing/CallButton';
import { PAPER_SHEET_RADIUS } from '../../ui/PaperSheet';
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
/** How far past the top and the bottom of the tree there may be a leaf. */
const PAST = 20;
/** What it is called, and under that how many of them there are. */
const LINE = { wide: 26, narrow: 44 };

export function Family({
  c,
  first,
  stats,
  heroRow,
  family,
  heroHouses,
  router,
  height: screen,
}: {
  c: Column;
  first?: boolean;
  /** Of the screen, with the browser's bars showing. */
  height: number;
} & Pick<CharacterPageModel, 'stats' | 'heroRow' | 'family' | 'heroHouses' | 'router'>) {
  const still = useReducedMotion();
  const [open, setOpen] = useState<Walker | null>(null);
  // Two or three of them are not a tree, and do not get to come in like one.
  const grand = family.length > 3;
  const tree = useMemo(
    () => treeOf(family, { width: c.column, wide: c.wide, near: NEAR, grand }),
    [family, c.column, c.wide, grand],
  );
  const { height, seats, rows, listed, deeper } = tree;
  const halts = grand && !still && seats.length > 0;
  const [touched, setTouched] = useState<Seat | null>(null);
  if (family.length === 0) return null;
  const go = (who: { id: string; name: string }) =>
    router.push(`/character/${who.id}?name=${encodeURIComponent(who.name)}` as Parameters<typeof router.push>[0]); // prettier-ignore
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
  const lead = Math.ceil(size * 1.24);
  // What is over the tree, from where it stops: room, what it is called, how many, and more room.
  const over = c.wide ? (first ? 132 : 96) : first ? 84 : 64;
  const above = over + lead + (c.wide ? 8 + LINE.wide + 34 : 6 + LINE.narrow + 24) + INTO;
  const shots = halts
    ? shotsOf(tree, { width: c.column, above, screen, clear: above - INTO - (c.wide ? 10 : 8) })
    : null;
  // They come up to the size they are and stay there. To swing on the end of a branch by how far
  // somebody has scrolled is to shake whenever their thumb does.
  const arrives = (s: Seat): MoveKey[] => {
    if (shots && !s.member) return shots.me;
    const [from, to] = shots ? shots.arrives(s) : [at(s.y - 70), at(s.y + 60)];
    return [
      [from, { s: 0.7, y: shots ? 0 : 16, o: 0 }],
      [to, { s: 1, y: 0, o: 1 }],
    ];
  };
  /** All of the branches between here and there. */
  const vine = (from: number, to: number) => (
    <Vine calm tree={tree} width={c.column} wide={c.wide} near={touched} part={[from, to]} />
  );
  const middle = seats.find((s) => !s.member)?.y ?? height / 2;
  const names = <Generations rows={rows} width={c.column} wide={c.wide} />;
  const drawn = (
    <>
      <style>{LEAVES}</style>
      {shots ? (
        <>
          <Uncover
            way="up"
            height={middle + INTO + PAST}
            span={shots.grows}
            style={{ top: -INTO - PAST }}
          >
            {vine(-INTO - PAST, middle)}
          </Uncover>
          <Uncover
            way="down"
            height={height + PAST - middle}
            span={shots.grows}
            style={{ top: middle }}
          >
            {vine(middle, height + PAST)}
          </Uncover>
        </>
      ) : (
        <Uncover
          steady
          way="down"
          height={height + INTO + PAST}
          span={[at(-INTO), at(height + PAST)]}
          style={{ top: -INTO }}
        >
          {vine(-INTO, height + PAST)}
        </Uncover>
      )}
      {shots ? (
        <Move
          pointerEvents="none"
          style={styles.fill}
          keys={[[shots.read - 0.06, { o: 0 }], [shots.read + 0.06, { o: 1 }]]} // prettier-ignore
        >
          {names}
        </Move>
      ) : (
        names
      )}
      {seats.map((s) => (
        <Move
          key={s.member?.id ?? 'me'}
          keys={arrives(s)}
          style={[
            styles.at,
            { left: s.x - s.w / 2, top: s.y - s.w / 2, width: s.w },
            !s.member && styles.before,
          ]}
        >
          <Person
            onNear={() => setTouched(s)}
            seat={s}
            looks={s.x > c.column / 2 ? 'left' : 'right'}
            who={me}
            onPress={setOpen}
          />
        </Move>
      ))}
    </>
  );
  const box = { height, marginHorizontal: c.edge };
  const rest = (
    <>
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
  const passing = (
    <Passing still={still} rest={1}>
      <View style={[box, !grand && !c.wide && !!rows[0]?.label && styles.under]}>{drawn}</View>
    </Passing>
  );
  if (!grand)
    return (
      <Section title="The family" c={c} first={first}>
        {seats.length > 0 ? passing : null}
        {rest}
      </Section>
    );
  const down =
    seats.length > 0 && tree.strands.some((s) => s.key === 'up') ? (
      <Vine
        tree={{ strands: [{ key: 'in', kind: 'born', path: [[c.width / 2, -4], [c.width / 2, over - 18]] }], seats: NOBODY, height: over }} // prettier-ignore
        width={c.width}
        wide={c.wide}
      />
    ) : null;
  // The line goes up behind what this is called, and out over the edge of the paper to whatever
  // was before it.
  const headed = (
    <View style={[!!shots && styles.head, !!shots && first && styles.corners]}>
      <View style={{ height: over }}>
        {down && shots ? (
          <Move
            keys={[[shots.grows[1] - 0.1, { o: 0 }], [shots.grows[1] + 0.04, { o: 1 }]]} // prettier-ignore
          >
            {down}
          </Move>
        ) : (
          down
        )}
      </View>
      <Text
        role="heading"
        aria-level={2}
        style={[styles.title, { fontSize: size, lineHeight: lead }]}
      >
        {title}
      </Text>
      <Text style={[styles.line, c.wide && styles.lineWide]}>{familyLine(family)}</Text>
      {shots ? <View style={styles.melt} /> : null}
    </View>
  );
  const gap = <View style={{ height: INTO + (c.wide ? 34 : 24) }} />;
  return (
    <View
      role="region"
      aria-label={title}
      style={[styles.grand, first ? { marginTop: c.wide ? -60 : -32 } : styles.after]}
    >
      {shots ? (
        <Halted far={shots.far} cue={shots.cue}>
          {headed}
          {gap}
          {shots.camera ? (
            <Move keys={shots.camera} style={box}>
              {drawn}
            </Move>
          ) : (
            <View style={box}>{drawn}</View>
          )}
        </Halted>
      ) : (
        <>
          {headed}
          {gap}
          {seats.length > 0 ? passing : null}
        </>
      )}
      {rest}
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  /** In front of everybody, for as long as they are any bigger. */
  before: { zIndex: 1 },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  /** What the first of them are is written over them, and not over what this is called. */
  under: { marginTop: 50 },
  grand: { paddingBottom: 8 },
  /** Over the tree: with forty of them, there is no getting far enough off for it to clear this. */
  head: { zIndex: 2, backgroundColor: SURFACE.paper },
  corners: {
    borderTopLeftRadius: PAPER_SHEET_RADIUS,
    borderTopRightRadius: PAPER_SHEET_RADIUS,
  },
  melt: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -14,
    height: 14,
    backgroundImage: `linear-gradient(to bottom, ${SURFACE.paper}, rgba(245,235,220,0))`,
  } as object,
  after: { marginTop: 48 },
  title: { fontFamily: 'Flame-Regular', color: PAPER_TEXT.primary, textAlign: 'center' },
  line: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 22,
    // Always the two lines, or where the tree is would depend on how they broke.
    minHeight: LINE.narrow,
    marginTop: 6,
    paddingHorizontal: 28,
    color: PAPER_TEXT.muted,
    textAlign: 'center',
  },
  lineWide: { fontSize: 18, lineHeight: LINE.wide, minHeight: LINE.wide, marginTop: 8 },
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
