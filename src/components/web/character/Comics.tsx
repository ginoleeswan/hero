// Where they came from and where to read them. For whoever is still in them, the first comic
// they were ever in stands in front of the year it came out, the years go by, and it goes over
// to join the ones that are out this week. Then the covers. For most characters there is only
// the first one, and that has a small place on the beige.
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT, ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import { coverImageSource } from '../../../constants/heroImages';
import {
  CLEAR,
  comesIn,
  CUE,
  goesOver,
  OUT,
  rolls,
  SAID,
  sinceOf,
  yearsBetween,
  type Since,
} from '../../../lib/character/since';
import { EMBER, lightOf } from '../../../lib/debate/light';
import type { Key } from '../../../lib/landing/scroll';
import { groundOf } from '../../../lib/profile/star';
import { over } from '../../film/Sections';
import { lamp } from '../../landing/light';
import { Halted, Move, Passing } from '../../landing/Scrub';
import { Text } from '../../ui/Text';
import { Rail, Section, type Column } from './parts';
import type { CharacterPageModel } from './types';

const COVER = { wide: { w: 208, h: 316 }, narrow: { w: 128, h: 194 } };
const PICTURE = { wide: 268, narrow: 184 };
/** Fewer covers than this are one row, and do not go anywhere. */
const TWO_ROWS = 10;
/** Whatever is past the side of the screen has nobody to come in for. */
const MOVING = { wide: 6, narrow: 3 };

/** Some of them are only called "GN", for graphic novel, and that is not a name. */
const calledOf = (name: string | null | undefined, series: string | null | undefined) => {
  const own = name?.split(';')[0].trim() ?? '';
  return own.length > 3 && own !== series ? own : null;
};

type Told = Pick<CharacterPageModel, 'view' | 'narrative'>;

export const hasBeginning = ({ view, narrative }: Told): boolean =>
  !!view.firstIssue?.imageUrl || !!narrative?.eraSummary;

type Comic = Pick<CharacterPageModel, 'view' | 'newIssues' | 'galleryImages'>;

/** Whether there is enough of them for the dark: a first one, and what has come of it. */
export const hasComics = ({ view, newIssues, galleryImages }: Comic): boolean =>
  newIssues.length > 0 || (galleryImages?.length ?? 0) > (view.firstIssue?.imageUrl ? 3 : 5);

/** There is a first one and there are some this week, so there is a story to tell. */
export const hasStory = ({ view, newIssues }: Omit<Comic, 'galleryImages'>): boolean =>
  !!view.firstIssue?.imageUrl && !!view.firstIssue.coverDate && newIssues.length > 0;

/** The dark tells it, so there is no need to here. */
export const beginsInTheDark = (page: Comic): boolean =>
  !!page.view.firstIssue?.imageUrl && hasComics(page);

const debutOf = ({ view }: Pick<Told, 'view'>) => {
  const it = view.firstIssue?.imageUrl ? view.firstIssue : null;
  const called = calledOf(it?.name, it?.seriesName);
  const issue = it?.seriesName
    ? `${it.seriesName}${it.issueNumber ? ` #${it.issueNumber}` : ''}`
    : null;
  return { it, issue: issue ?? called, called: issue ? called : null, year: it?.coverDate?.slice(0, 4) ?? null }; // prettier-ignore
};

type Router = CharacterPageModel['router'];
const goer = (router: Router) => (path: string) =>
  router.push(path as Parameters<Router['push']>[0]);

/** The first comic they were ever in, for whoever has nothing much after it. */
export function Beginning({
  c,
  first,
  view,
  narrative,
  router,
}: { c: Column; first?: boolean } & Pick<CharacterPageModel, 'view' | 'narrative' | 'router'>) {
  const { it, issue, called, year } = debutOf({ view });
  const era = narrative?.eraSummary;
  const { w, h } = COVER[c.wide ? 'wide' : 'narrow'];
  if (!it && !era) return null;
  return (
    <Section title="Where it began" c={c} first={first}>
      <View style={[styles.debut, { paddingHorizontal: c.edge }]}>
        {it ? (
          <Pressable
            role="link"
            accessibilityLabel={`${issue ?? 'It'}, the first comic they were in`}
            onPress={() => goer(router)(`/issue/cvi:${it.id}`)}
            style={over}
          >
            <Image
              source={coverImageSource(it.imageUrl!, w)}
              style={[styles.cover, { width: w, height: h }]}
              contentFit="cover"
              accessible={false}
            />
          </Pressable>
        ) : null}
        <View style={styles.words}>
          {year ? <Text style={[styles.year, c.wide && styles.yearWide]}>{year}</Text> : null}
          {it ? <Text style={styles.issue}>{issue}</Text> : null}
          {called ? <Text style={styles.called}>{called}</Text> : null}
          {era ? <Text style={styles.era}>{era}</Text> : null}
        </View>
      </View>
    </Section>
  );
}

/** Enough over and under a year for the next one to come out of the dark. */
const LINE = 1.6;

function Year({ at, years }: { at: Since; years: number[] }) {
  const { y, size } = at.year;
  return (
    <View
      aria-hidden
      pointerEvents="none"
      style={[styles.years, { top: y - size * 0.18, height: size * LINE }]}
    >
      <Move pointerEvents="none" style={StyleSheet.absoluteFill} keys={rolls(years.length, size)}>
        {years.map((year, i) => (
          <View key={year} style={[styles.top, { top: i * size * CLEAR }]}>
            <Text style={[styles.big, { fontSize: size, lineHeight: size * LINE }]}>{year}</Text>
          </View>
        ))}
      </Move>
    </View>
  );
}

/** On a stage that stays where it is, the first of them and then the ones there are now. */
function FromTheFirst({
  c,
  screen,
  still,
  id,
  view,
  narrative,
  newIssues,
  go,
}: { c: Column; screen: number; still: boolean; go: (path: string) => void } & Pick<
  CharacterPageModel,
  'id' | 'view' | 'narrative' | 'newIssues'
>) {
  const { it, issue, called, year } = debutOf({ view });
  if (!it) return null;
  const now = new Date().getFullYear();
  const [from, since] = [Number(year), now - Number(year)];
  const at = sinceOf({
    years: [from, now],
    width: c.width,
    column: c.column,
    screen,
    wide: c.wide,
  });
  const { first, row } = at;
  // Two or three of them go under the middle of the year, and more than that go off the side.
  const long = (newIssues.length + 1) * (row.w + row.gap) - row.gap;
  const edge = Math.max(c.edge, (c.width - long) / 2);
  const side = Math.min(300, (c.column - first.w) / 2 - 56);
  const said = `${since === 1 ? 'One year' : `${since} years`} later`;
  const out = newIssues.length === 1 ? 'Out this week' : `${newIssues.length} comics out this week`;
  const light = (keys: Key[], what: Parameters<typeof lamp>[2]) => (
    <Move pointerEvents="none" style={[styles.top, { top: 0, height: at.lit }]} keys={keys}>
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundImage: lamp(`50% ${first.y + first.h * 0.42}px`, `${Math.min(c.width * 0.86, first.h * 2)}px ${first.h * 1.02}px`, what) } as object, // prettier-ignore
        ]}
      />
    </Move>
  );
  const cover = (
    <Pressable
      role="link"
      accessibilityLabel={`${issue ?? 'It'}, the first comic they were in`}
      onPress={() => go(`/issue/cvi:${it.id}`)}
      style={over}
    >
      <Image
        source={coverImageSource(it.imageUrl!, first.w)}
        style={[styles.cover, styles.dark, { width: first.w, height: first.h }]}
        contentFit="cover"
        accessible={false}
      />
    </Pressable>
  );
  const others = newIssues.map((n, i) => {
    const name = `${n.volumeName}${n.issueNumber ? ` #${n.issueNumber}` : ''}`;
    const one = (
      <Pressable
        role="link"
        accessibilityLabel={name}
        onPress={() => go(`/issue/${n.id}`)}
        style={(s) => [{ width: row.w }, ...over(s)]}
      >
        <View style={[styles.cover, styles.dark, { width: row.w, height: row.h }]}>
          {n.coverUrl ? (
            <Image
              source={coverImageSource(n.coverUrl, row.w)}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              loading="lazy"
              accessible={false}
            />
          ) : null}
        </View>
        <Text style={styles.name} numberOfLines={2}>
          {name}
        </Text>
      </Pressable>
    );
    return i < MOVING[c.wide ? 'wide' : 'narrow'] ? (
      <Move key={n.id} keys={comesIn(i, c.width)}>
        {one}
      </Move>
    ) : (
      <View key={n.id}>{one}</View>
    );
  });
  const debut = (
    <>
      <Text style={[styles.issue, styles.light]}>{issue}</Text>
      {called ? <Text style={[styles.called, styles.dim]}>{called}</Text> : null}
    </>
  );
  const stage = (
    <View style={{ height: at.height }}>
      {light([[0.2, { o: 1 }], [0.52, { o: 0 }]], EMBER) /* prettier-ignore */}
      {light([[0.36, { o: 0 }], [0.68, { o: 1 }]], lightOf(groundOf(id))) /* prettier-ignore */}
      <View style={[styles.top, { top: at.heading }]}>
        <Move keys={SAID.then} pointerEvents="none">
          <Text role="heading" aria-level={2} style={[styles.title, c.wide && styles.titleWide]}>
            Where it began
          </Text>
        </Move>
        <Move keys={SAID.now} pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Text role="heading" aria-level={2} style={[styles.title, c.wide && styles.titleWide]}>
            {said}
          </Text>
        </Move>
      </View>
      <Year at={at} years={yearsBetween(from, now)} />
      {c.wide ? (
        <Move keys={SAID.then} pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View
            style={[
              styles.beside,
              { top: first.y + first.h * 0.36, right: c.width / 2 + first.w / 2 + 40, width: side },
            ]}
          >
            <Text style={[styles.issue, styles.light, styles.right]}>{issue}</Text>
            {called ? (
              <Text style={[styles.called, styles.dim, styles.right]}>{called}</Text>
            ) : null}
          </View>
          {narrative?.eraSummary ? (
            <View
              style={[
                styles.beside,
                {
                  top: first.y + first.h * 0.36,
                  left: c.width / 2 + first.w / 2 + 40,
                  width: side,
                },
              ]}
            >
              <Text style={[styles.era, styles.told]}>{narrative.eraSummary}</Text>
            </View>
          ) : null}
        </Move>
      ) : (
        <Move
          keys={SAID.then}
          pointerEvents="none"
          style={[styles.under, { top: at.said, paddingHorizontal: c.edge }]}
        >
          {debut}
        </Move>
      )}
      <View style={StyleSheet.absoluteFill}>
        <Rail c={{ ...c, edge }} gap={row.gap}>
          <View style={{ width: row.w, height: at.height }}>
            {/* As big as it ever is, and made smaller, so that it is never a small one made bigger. */}
            <Move
              style={[styles.flies, { left: first.x - first.w / 2 - edge, top: first.y }]}
              keys={goesOver(at, edge)}
            >
              {cover}
            </Move>
            <Move
              pointerEvents="none"
              keys={SAID.now}
              style={[styles.flies, { top: row.y + row.h, width: row.w }]}
            >
              <Text style={styles.name} numberOfLines={2}>
                The first one, {year}
              </Text>
            </Move>
          </View>
          <View
            role="region"
            aria-label="Out this week"
            style={[styles.row, { paddingTop: row.y, gap: row.gap }]}
          >
            {others}
          </View>
        </Rail>
      </View>
      <Move
        pointerEvents="none"
        keys={SAID.now}
        style={[styles.under, { top: row.y + row.h + OUT, paddingHorizontal: c.edge }]}
      >
        <Text style={[styles.out, c.wide && styles.outWide]}>{out}</Text>
      </Move>
    </View>
  );
  if (!still)
    return (
      <Halted far={at.far} cue={CUE}>
        {stage}
      </Halted>
    );
  // Nothing goes by: the first of them, and then the rest.
  const small = COVER[c.wide ? 'wide' : 'narrow'];
  return (
    <>
      <Section title="Where it began" c={c} dark>
        <View style={[styles.debut, { paddingHorizontal: c.edge }]}>
          <Pressable
            role="link"
            accessibilityLabel={`${issue ?? 'It'}, the first comic they were in`}
            onPress={() => go(`/issue/cvi:${it.id}`)}
          >
            <Image
              source={coverImageSource(it.imageUrl!, small.w)}
              style={[styles.cover, styles.dark, { width: small.w, height: small.h }]}
              contentFit="cover"
              accessible={false}
            />
          </Pressable>
          <View style={styles.words}>
            <Text style={[styles.year, styles.yearWide, styles.light]}>{year}</Text>
            {debut}
            {c.wide && narrative?.eraSummary ? (
              <Text style={[styles.era, styles.told]}>{narrative.eraSummary}</Text>
            ) : null}
          </View>
        </View>
      </Section>
      <Section title={`${said}, out this week`} c={c} dark>
        <Passing still rest={1}>
          <Rail c={c} gap={row.gap}>
            {others}
          </Rail>
        </Passing>
      </Section>
    </>
  );
}

/** Every cover there is a picture of, going by in two rows. */
function Covers({
  c,
  still,
  galleryImages,
  go,
  setLightboxImages,
  setLightboxIndex,
}: { c: Column; still: boolean; go: (path: string) => void } & Pick<
  CharacterPageModel,
  'galleryImages' | 'setLightboxImages' | 'setLightboxIndex'
>) {
  const pictures = galleryImages ?? [];
  if (pictures.length === 0) return null;
  const tall = PICTURE[c.wide ? 'wide' : 'narrow'];
  const wide = Math.round(tall * 0.66);
  const two = pictures.length >= TWO_ROWS;
  const rows = two ? [0, 1].map((k) => pictures.flatMap((_, i) => (i % 2 === k ? i : []))) : [pictures.map((_, i) => i)]; // prettier-ignore
  const drift = c.wide ? 220 : 130;
  const picture = (i: number) => {
    const g = pictures[i];
    return (
      <Pressable
        key={g.url}
        testID="gallery-picture"
        role={g.issueId ? 'link' : 'button'}
        accessibilityLabel={g.caption || `Picture ${i + 1} of ${pictures.length}`}
        onPress={() => {
          if (g.issueId) return go(`/issue/cvi:${g.issueId}`);
          setLightboxImages(pictures.map((p) => ({ url: p.url, caption: p.caption })));
          setLightboxIndex(i);
        }}
        style={over}
      >
        <Image
          source={coverImageSource(g.url, wide)}
          style={[styles.cover, styles.dark, { width: wide, height: tall }]}
          contentFit="cover"
          contentPosition="top"
          loading="lazy"
          accessible={false}
        />
      </Pressable>
    );
  };
  return (
    <Section title="Gallery" c={c} dark>
      <Passing still={still}>
        <Rail c={c}>
          <View style={styles.rows}>
            {rows.map((row, k) =>
              two ? (
                <Move
                  key={k}
                  style={styles.covers}
                  keys={[
                    [0, { x: drift * (k + 1) }],
                    [0.56, { x: 0 }],
                  ]}
                >
                  {row.map(picture)}
                </Move>
              ) : (
                <View key={k} style={styles.covers}>
                  {row.map(picture)}
                </View>
              ),
            )}
          </View>
        </Rail>
      </Passing>
    </Section>
  );
}

/** What is out this week, for somebody whose first comic nobody has a picture of. */
function OutNow({
  c,
  newIssues,
  go,
}: { c: Column; go: (path: string) => void } & Pick<CharacterPageModel, 'newIssues'>) {
  // prettier-ignore
  if (newIssues.length === 0) return null;
  return (
    <Section title="Out this week" c={c} dark>
      <Rail c={c}>
        {newIssues.map((n) => {
          const name = `${n.volumeName}${n.issueNumber ? ` #${n.issueNumber}` : ''}`;
          return (
            <Pressable
              key={n.id}
              role="link"
              accessibilityLabel={name}
              onPress={() => go(`/issue/${n.id}`)}
              style={(s) => [styles.one, ...over(s)]}
            >
              <View style={[styles.cover, styles.dark, styles.oneCover]}>
                {n.coverUrl ? (
                  <Image
                    source={coverImageSource(n.coverUrl, 148)}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    accessible={false}
                  />
                ) : null}
              </View>
              <Text style={styles.name} numberOfLines={2}>
                {name}
              </Text>
            </Pressable>
          );
        })}
      </Rail>
    </Section>
  );
}

/** All of it on the dark. */
export function Comics({
  c,
  height,
  ...page
}: { c: Column; /** Of the screen. */ height: number } & Pick<
  CharacterPageModel,
  | 'id'
  | 'view'
  | 'narrative'
  | 'newIssues'
  | 'galleryImages'
  | 'router'
  | 'setLightboxImages'
  | 'setLightboxIndex'
>) {
  const still = useReducedMotion();
  const go = goer(page.router);
  const story = hasStory(page);
  const { it, issue, called, year } = debutOf(page);
  const { w, h } = COVER[c.wide ? 'wide' : 'narrow'];
  const era = page.narrative?.eraSummary;
  return (
    <View style={[styles.stage, c.wide && styles.stageWide, story && !still && styles.flush]}>
      {story ? (
        <FromTheFirst c={c} screen={height} still={still} go={go} {...page} />
      ) : it ? (
        <Section title="Where it began" c={c} first dark>
          <View style={[styles.debut, { paddingHorizontal: c.edge }]}>
            <Pressable
              role="link"
              accessibilityLabel={`${issue ?? 'It'}, the first comic they were in`}
              onPress={() => go(`/issue/cvi:${it.id}`)}
              style={over}
            >
              <Image
                source={coverImageSource(it.imageUrl!, w)}
                style={[styles.cover, styles.dark, { width: w, height: h }]}
                contentFit="cover"
                accessible={false}
              />
            </Pressable>
            <View style={styles.words}>
              {year ? (
                <Text style={[styles.year, c.wide && styles.yearWide, styles.lit]}>{year}</Text>
              ) : null}
              <Text style={[styles.issue, styles.light]}>{issue}</Text>
              {called ? <Text style={[styles.called, styles.dim]}>{called}</Text> : null}
              {era ? <Text style={[styles.era, styles.told]}>{era}</Text> : null}
            </View>
          </View>
        </Section>
      ) : null}
      {story ? null : <OutNow c={c} newIssues={page.newIssues} go={go} />}
      <Covers c={c} still={still} go={go} {...page} />
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { paddingTop: 40, paddingBottom: 72 },
  stageWide: { paddingTop: 72, paddingBottom: 108 },
  /** It has room of its own at the top. */
  flush: { paddingTop: 0 },
  debut: { flexDirection: 'row', gap: 20 },
  cover: {
    borderRadius: 8,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: 'rgba(41,60,67,0.13)',
    boxShadow: '0 10px 24px -10px rgba(11,24,32,0.45)',
  },
  dark: { backgroundColor: '#1b3440', boxShadow: '0 22px 44px -16px rgba(0,0,0,0.72)' },
  words: { flex: 1, minWidth: 0, maxWidth: 560 },
  year: { fontFamily: 'Flame-Regular', fontSize: 38, lineHeight: 47, color: ORANGE_INK },
  yearWide: { fontSize: 46, lineHeight: 57 },
  lit: { color: COLORS.orange },
  issue: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 18,
    lineHeight: 26,
    color: PAPER_TEXT.primary,
  },
  called: { fontFamily: 'Nunito_700Bold', fontSize: 15, lineHeight: 22, color: PAPER_TEXT.muted },
  era: {
    marginTop: 10,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 24,
    color: PAPER_TEXT.primary,
  },
  told: { color: COLORS.beige, marginTop: 0 },
  light: { color: COLORS.beige },
  dim: { color: INK_TEXT.muted },
  right: { textAlign: 'right' },
  top: { position: 'absolute', left: 0, right: 0 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 30,
    color: COLORS.beige,
    textAlign: 'center',
  },
  titleWide: { fontSize: 38, lineHeight: 48 },
  years: {
    position: 'absolute',
    left: 0,
    right: 0,
    overflow: 'hidden',
    maskImage: 'linear-gradient(to bottom, transparent 13%, #000 31%, #000 80%, transparent)',
  } as object,
  big: {
    // From the middle out, so that a wide one is as far over one side as the other.
    alignSelf: 'center',
    marginHorizontal: -200,
    fontFamily: 'Flame-Regular',
    color: COLORS.beige,
    textAlign: 'center',
    whiteSpace: 'nowrap',
  } as object,
  beside: { position: 'absolute' },
  under: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  flies: { position: 'absolute' },
  row: { flexDirection: 'row' },
  name: {
    marginTop: 10,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 14.5,
    lineHeight: 20,
    color: COLORS.beige,
  },
  out: { fontFamily: 'Nunito_700Bold', fontSize: 15, lineHeight: 22, color: INK_TEXT.muted },
  outWide: { fontSize: 18, lineHeight: 26 },
  rows: { gap: 12 },
  covers: { flexDirection: 'row', gap: 12 },
  one: { width: 148 },
  oneCover: { width: 148, height: 225 },
});
