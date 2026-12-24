// Everybody in their life, one at a time, on a stage with them. Where somebody stands is what
// they are to them: face to face, or side by side. Under them is what there is between the
// two, for anybody somebody has written about, and then all the rest to pick from.
import { useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useInViewOnce } from '../../../hooks/useInViewOnce';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { closestFirst, together, type Group, type Tie } from '../../../lib/character/circle';
import { stashFighters } from '../../../lib/compareHandoff';
import { FLAME_LINE, fitLine } from '../../../lib/game/fit';
import { usePairNotes } from '../../../lib/query/heroQueries';
import { CallButton } from '../../landing/CallButton';
import { INK } from '../../landing/light';
import { FACE_TAB, FaceTab } from '../../ui/FaceTab';
import { PAPER_SHEET_RADIUS } from '../../ui/PaperSheet';
import { Text } from '../../ui/Text';
import { allOf, CROWD, Everybody } from './Everybody';
import { Choices, More, type Column } from './parts';
import { Together } from './Together';
import type { CharacterPageModel } from './types';

/** There is a row of these at a time, and the rest come when somebody goes to look. */
const FIRST = 10;
/** How far across is a turn of the page, and not a finger that slipped. */
const SWIPE = 44;

export function Circle({
  c,
  groups,
  id,
  stats,
  canFight,
  family,
  router,
}: { c: Column; groups: Group[] } & Pick<
  CharacterPageModel,
  'id' | 'stats' | 'canFight' | 'family' | 'router'
>) {
  const [tie, setTie] = useState<Tie>(groups[0].key);
  const [chosen, setChosen] = useState<string | null>(null);
  const [further, setFurther] = useState(false);
  const [all, setAll] = useState(false);
  const began = useRef<{ x: number; y: number } | null>(null);
  const ref = useRef<View>(null);
  const near = useInViewOnce(ref, { rootMargin: '600px 0px' });
  const { data: notes } = usePairNotes(near ? id : undefined);

  const group = groups.find((g) => g.key === tie) ?? groups[0];
  const people = useMemo(() => {
    const kin = new Set(family.flatMap((m) => m.heroId ?? []));
    const against = new Set(groups.find((g) => g.key === 'enemy')?.people.map((p) => p.id));
    return closestFirst(id, group, { kin, against, notes });
  }, [id, group, groups, family, notes]);
  const other = people.find((p) => p.id === chosen) ?? people[0];
  const facing = group.key === 'enemy';
  const width = Math.min(c.width, 1100);
  const head = Math.round(c.wide ? 152 : Math.min(124, c.width * 0.27));
  const height = Math.round(head * 2.95);
  const placed = useMemo(
    () => together(id, other.id, facing, { width, height, head }),
    [id, other.id, facing, width, height, head],
  );
  if (!placed) return null;

  const { name } = stats;
  const go = (path: string) => router.push(path as Parameters<typeof router.push>[0]);
  const fight = () => {
    stashFighters({ id, name, image_url: stats.image.url, portrait_url: stats.image.portraitUrl }, other); // prettier-ignore
    go(`/compare/${id}/${other.id}`);
  };
  const turn = (by: number) => {
    const at = people.indexOf(other) + by;
    if (at < 0 || at >= people.length) return;
    setFurther(true);
    setChosen(people[at].id);
  };
  const both = facing ? `${name} or ${other.name}?` : `${name} and ${other.name}`;
  const size = Math.floor(fitLine(both, c.width - c.edge * 2, c.wide ? 58 : 38));
  const note = notes?.[other.id];

  return (
    <View ref={ref} role="region" aria-label="Friends and enemies" style={styles.band}>
      <View style={styles.top}>
        <Text role="heading" aria-level={2} style={[styles.title, c.wide && styles.titleWide]}>
          {groups.length > 1 ? 'Friends and enemies' : group.alone}
        </Text>
        <Choices
          dark
          centred
          options={groups.map((g) => ({ key: g.key, label: g.label, count: g.people.length }))}
          picked={group.key}
          onPick={(k) => {
            setTie(k);
            setChosen(null);
            setFurther(false);
            setAll(false);
          }}
          c={c}
        />
      </View>
      <View
        style={[styles.stage, { width, height }]}
        onTouchStart={({ nativeEvent: t }) => {
          began.current = { x: t.pageX, y: t.pageY };
        }}
        onTouchEnd={({ nativeEvent: t }) => {
          if (!began.current) return;
          const [x, y] = [t.pageX - began.current.x, t.pageY - began.current.y];
          if (Math.abs(x) > SWIPE && Math.abs(x) > Math.abs(y) * 1.6) turn(x < 0 ? 1 : -1);
          began.current = null;
        }}
      >
        <Together
          id={id}
          other={other}
          facing={facing}
          placed={placed}
          width={width}
          height={height}
        />
      </View>
      <View style={[styles.line, { height: Math.ceil((c.wide ? 58 : 38) * FLAME_LINE) }]}>
        <Text
          role="heading"
          aria-level={3}
          aria-live="polite"
          numberOfLines={1}
          style={[styles.both, { fontSize: size, lineHeight: Math.ceil(size * FLAME_LINE) }]}
        >
          {both}
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        role="tablist"
        onPointerEnter={() => setFurther(true)}
        onTouchStart={() => setFurther(true)}
        style={styles.tabs}
        contentContainerStyle={[styles.tabsIn, { paddingHorizontal: c.edge }]}
      >
        {(further ? people : people.slice(0, FIRST)).map((p) => (
          <FaceTab
            key={p.id}
            hero={p}
            w={FACE_TAB[c.wide ? 'wide' : 'narrow']}
            on={p.id === other.id}
            dark
            label={p.name}
            onPick={() => setChosen(p.id)}
          />
        ))}
      </ScrollView>
      <View style={[styles.words, { paddingHorizontal: c.edge }]}>
        {note ? (
          <Text style={[styles.note, c.wide && styles.noteWide]} key={other.id}>
            {note}
          </Text>
        ) : null}
        <View style={styles.buttons}>
          {facing && canFight ? <CallButton label="Pick a side" onPress={fight} /> : null}
          <CallButton
            label={`Meet ${other.name}`}
            quiet={facing && canFight}
            onPress={() => go(`/character/${other.id}?name=${encodeURIComponent(other.name)}`)}
          />
        </View>
        <View style={styles.door}>
          {people.length > CROWD ? (
            <More dark role="button" label={allOf(group, all)} onPress={() => setAll(!all)} />
          ) : null}
          <More dark label="See how everyone’s connected" onPress={() => go(`/social-web/${id}`)} />
        </View>
      </View>
      {all ? (
        <Everybody
          dark
          people={people}
          c={c}
          onGo={(p) => go(`/character/${p.id}?name=${encodeURIComponent(p.name)}`)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: INK,
    paddingTop: 40,
    paddingBottom: 44 + PAPER_SHEET_RADIUS,
    overflow: 'hidden',
  },
  top: { alignItems: 'center', zIndex: 1 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 30,
    color: COLORS.beige,
    marginBottom: 14,
  },
  titleWide: { fontSize: 30, lineHeight: 38 },
  /** They go on below it, and it is only their ears that are allowed out of the top. */
  stage: {
    alignSelf: 'center',
    clipPath: 'inset(-60px -400px 2px -400px)',
    touchAction: 'pan-y',
  } as object,
  /** As high for a long name as for a short one, or what is under it would move. */
  line: { justifyContent: 'center' },
  both: { fontFamily: 'Flame-Regular', color: COLORS.beige, textAlign: 'center' },
  tabs: { flexGrow: 0, marginTop: 10 },
  tabsIn: { gap: 10, marginHorizontal: 'auto' } as object,
  words: { alignItems: 'center', gap: 20, marginTop: 24 },
  note: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 24,
    color: INK_TEXT.primary,
    textAlign: 'center',
    maxWidth: 620,
    textWrap: 'balance',
  } as object,
  noteWide: { fontSize: 18, lineHeight: 29 },
  door: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 24,
    rowGap: 14,
  },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
});
