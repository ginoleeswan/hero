// Where they came from and where to read them: the first comic they were ever in, something to
// know about them, what is out this week, and the pictures.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import { coverImageSource } from '../../../constants/heroImages';
import { over } from '../../film/Sections';
import { Text } from '../../ui/Text';
import { More, Rail, Section, type Column } from './parts';
import type { CharacterPageModel } from './types';

const COVER = { wide: { w: 208, h: 316 }, narrow: { w: 128, h: 194 } };
const PICTURE = { wide: 220, narrow: 168 };
const FADE = {
  animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
  animationDuration: 300,
  animationTimingFunction: 'ease-out',
} as object;

/** One at a time, and however many more there are if you want them. */
function DidYouKnow({ facts, c }: { facts: string[]; c: Column }) {
  const still = useReducedMotion();
  const [at, setAt] = useState(0);
  if (facts.length === 0) return null;
  const i = at % facts.length;
  return (
    <View role="region" aria-label="Did you know?" style={styles.know}>
      <Text role="heading" aria-level={3} style={styles.ask}>
        Did you know?
      </Text>
      <Animated.View key={i} style={still ? null : FADE}>
        <Text aria-live="polite" style={[styles.fact, c.wide && styles.factWide]}>
          {facts[i]}
        </Text>
      </Animated.View>
      {facts.length > 1 ? (
        <More
          role="button"
          label={`Tell me another (${i + 1} of ${facts.length})`}
          onPress={() => setAt(i + 1)}
        />
      ) : null}
    </View>
  );
}

/** Some of them are only called "GN", for graphic novel, and that is not a name. */
const calledOf = (name: string | null | undefined, series: string | null | undefined) => {
  const own = name?.split(';')[0].trim() ?? '';
  return own.length > 3 && own !== series ? own : null;
};

type Told = Pick<CharacterPageModel, 'view' | 'narrative'>;

export const hasBeginning = ({ view, narrative }: Told): boolean =>
  !!view.firstIssue?.imageUrl || !!narrative?.eraSummary || !!narrative?.didYouKnow.length;

/** Something to read, and not only a cover. */
export const hasMoreToTell = ({ narrative }: Pick<Told, 'narrative'>): boolean =>
  !!narrative?.eraSummary || !!narrative?.didYouKnow.length;

/** The first comic they were ever in, and what there is to know about them. */
export function Beginning({
  c,
  first,
  view,
  narrative,
  router,
}: { c: Column; first?: boolean } & Pick<CharacterPageModel, 'view' | 'narrative' | 'router'>) {
  const { firstIssue } = view;
  const debut = firstIssue?.imageUrl ? firstIssue : null;
  const known = narrative?.didYouKnow ?? [];
  const era = narrative?.eraSummary;
  // There is nowhere to put the two next to each other on a phone, so there it is one of them.
  const facts = era && debut && !c.wide ? [era, ...known] : known;
  const { w, h } = COVER[c.wide ? 'wide' : 'narrow'];
  if (!debut && !era && facts.length === 0) return null;
  const called = calledOf(debut?.name, debut?.seriesName);
  const issue = debut?.seriesName
    ? `${debut.seriesName}${debut.issueNumber ? ` #${debut.issueNumber}` : ''}`
    : null;

  return (
    <Section title="Where it began" c={c} first={first}>
      <View style={[styles.both, c.wide && styles.bothWide, { paddingHorizontal: c.edge }]}>
        {debut || era ? (
          <View style={[styles.debut, c.wide && styles.half]}>
            {debut ? (
              <Pressable
                role="link"
                accessibilityLabel={`${issue ?? called ?? 'It'}, the first comic they were in`}
                onPress={() =>
                  router.push(`/issue/cvi:${debut.id}` as Parameters<typeof router.push>[0])
                }
                style={over}
              >
                <Image
                  source={{ uri: debut.imageUrl! }}
                  style={[styles.cover, { width: w, height: h }]}
                  contentFit="cover"
                  accessible={false}
                />
              </Pressable>
            ) : null}
            <View style={styles.words}>
              {debut?.coverDate ? (
                <Text style={[styles.year, c.wide && styles.yearWide]}>
                  {debut.coverDate.slice(0, 4)}
                </Text>
              ) : null}
              {debut ? <Text style={styles.called}>{issue ?? called}</Text> : null}
              {issue && called ? <Text style={styles.series}>{called}</Text> : null}
              {era && (c.wide || !debut) ? <Text style={styles.era}>{era}</Text> : null}
            </View>
          </View>
        ) : null}
        {facts.length > 0 ? (
          <View style={c.wide ? styles.half : null}>
            <DidYouKnow facts={facts} c={c} />
          </View>
        ) : null}
      </View>
    </Section>
  );
}

export function OutNow({
  c,
  first,
  newIssues,
  router,
}: { c: Column; first?: boolean } & Pick<CharacterPageModel, 'newIssues' | 'router'>) {
  if (newIssues.length === 0) return null;
  return (
    <Section title="Out this week" c={c} first={first}>
      <Rail c={c}>
        {newIssues.map((n) => (
          <Pressable
            key={n.id}
            role="link"
            accessibilityLabel={`${n.volumeName}${n.issueNumber ? ` #${n.issueNumber}` : ''}`}
            onPress={() => router.push(`/issue/${n.id}` as Parameters<typeof router.push>[0])}
            style={(s) => [styles.issue, ...over(s)]}
          >
            <View style={[styles.cover, styles.issueCover]}>
              {n.coverUrl ? (
                <Image
                  source={coverImageSource(n.coverUrl, 132)}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  accessible={false}
                />
              ) : null}
            </View>
            <Text style={styles.issueName} numberOfLines={2}>
              {n.volumeName}
              {n.issueNumber ? ` #${n.issueNumber}` : ''}
            </Text>
          </Pressable>
        ))}
      </Rail>
    </Section>
  );
}

export function Gallery({
  c,
  first,
  galleryImages,
  router,
  setLightboxImages,
  setLightboxIndex,
}: { c: Column; first?: boolean } & Pick<
  CharacterPageModel,
  'galleryImages' | 'router' | 'setLightboxImages' | 'setLightboxIndex'
>) {
  const pictures = galleryImages ?? [];
  if (pictures.length === 0) return null;
  const tall = PICTURE[c.wide ? 'wide' : 'narrow'];
  return (
    <Section title="Gallery" c={c} first={first}>
      <Rail c={c} gap={10}>
        {pictures.map((g, i) => (
          <Pressable
            key={g.url}
            testID="gallery-picture"
            role={g.issueId ? 'link' : 'button'}
            accessibilityLabel={g.caption || `Picture ${i + 1} of ${pictures.length}`}
            onPress={() => {
              if (g.issueId) {
                return router.push(`/issue/cvi:${g.issueId}` as Parameters<typeof router.push>[0]);
              }
              setLightboxImages(pictures.map((p) => ({ url: p.url, caption: p.caption })));
              setLightboxIndex(i);
            }}
            style={over}
          >
            <Image
              source={{ uri: g.url }}
              style={[styles.cover, { width: Math.round(tall * 0.68), height: tall }]}
              contentFit="cover"
              contentPosition="top"
              accessible={false}
            />
          </Pressable>
        ))}
      </Rail>
    </Section>
  );
}

const styles = StyleSheet.create({
  both: { gap: 28 },
  bothWide: { flexDirection: 'row', gap: 72 },
  half: { flex: 1 },
  debut: { flexDirection: 'row', gap: 20 },
  cover: {
    borderRadius: 10,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: 'rgba(41,60,67,0.13)',
    boxShadow: '0 10px 24px -10px rgba(11,24,32,0.45)',
  },
  words: { flex: 1, minWidth: 0 },
  year: { fontFamily: 'Flame-Regular', fontSize: 38, lineHeight: 47, color: ORANGE_INK },
  yearWide: { fontSize: 46, lineHeight: 57 },
  called: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 18,
    lineHeight: 28,
    color: PAPER_TEXT.primary,
  },
  series: { fontFamily: 'Nunito_700Bold', fontSize: 15, lineHeight: 22, color: PAPER_TEXT.muted },
  era: {
    marginTop: 10,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 24,
    color: PAPER_TEXT.primary,
  },
  know: { gap: 6 },
  ask: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 24,
    color: PAPER_TEXT.muted,
  },
  fact: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 18,
    lineHeight: 28,
    color: PAPER_TEXT.primary,
  },
  factWide: { fontSize: 23, lineHeight: 35 },
  issue: { width: 132 },
  issueCover: { width: 132, height: 200 },
  issueName: {
    marginTop: 9,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 14.5,
    lineHeight: 22,
    color: PAPER_TEXT.primary,
  },
});
