// Who they are, in one big line, and then the whole of their story on a shelf.
import { StyleSheet, View } from 'react-native';
import { PAPER_TEXT } from '../../../constants/colors';
import { ASKED, factsOf, shorten } from '../../../lib/character/page';
import { SHELF, slugOf, takes } from '../../../lib/character/chapters';
import { SUMMARY_FIELD } from '../../../lib/db/contributions';
import { useBiographyContents } from '../../../lib/query/heroDetailQueries';
import { splitLeadSentence } from '../../character/PullQuoteBio';
import { CallButton } from '../../landing/CallButton';
import { Text } from '../../ui/Text';
import { SkeletonBlock } from '../Skeleton';
import { More, Section, type Column } from './parts';
import { Shelf } from './Shelf';
import type { CharacterPageModel } from './types';

/** The first line is as big as it can be and still be read in one go. */
const sizeOf = (said: string, wide: boolean): [size: number, line: number] => {
  const long = said.length;
  if (wide) return long < 110 ? [40, 50] : long < 190 ? [33, 43] : [27, 38];
  return long < 80 ? [29, 37] : long < 170 ? [25, 33] : [22, 30];
};

const LOUD = 220;

export function Story({
  c,
  id,
  stats,
  details,
  hydrating,
  comicVineLoading,
  skeletonOpacity,
  router,
  setEditTarget,
}: { c: Column } & Pick<
  CharacterPageModel,
  | 'id'
  | 'stats'
  | 'details'
  | 'hydrating'
  | 'comicVineLoading'
  | 'skeletonOpacity'
  | 'router'
  | 'setEditTarget'
>) {
  const { summary, hasBiography } = details;
  const waiting = !summary && (hydrating || comicVineLoading);
  const { lead, rest } = splitLeadSentence(summary ?? '');
  const facts = factsOf(stats, details).filter((f) => ASKED.includes(f.label));
  const edit = () => setEditTarget({ field: SUMMARY_FIELD, current: summary ?? null });
  const contents = useBiographyContents(id, hasBiography).data;
  const shelved = (contents?.chapters.length ?? 0) >= SHELF;
  const long = contents ? takes(contents.minutes) : null;
  const [fontSize, lineHeight] = sizeOf(lead, c.wide);
  // All of it in one sentence is something to read, not something to say.
  const loud = lead.length <= LOUD;

  return (
    <Section
      title="The story"
      c={c}
      first
      onEdit={summary ? edit : undefined}
      editLabel="Edit the summary"
    >
      <View style={[styles.both, c.wide && styles.bothWide, { paddingHorizontal: c.edge }]}>
        <View style={c.wide ? styles.words : null}>
          {waiting ? (
            <View style={styles.waiting}>
              {(['100%', '94%', '62%'] as const).map((w) => (
                <SkeletonBlock key={w} opacity={skeletonOpacity} width={w} height={18} />
              ))}
            </View>
          ) : summary ? (
            <>
              <Text style={[styles.lead, { fontSize, lineHeight }, !loud && styles.even]}>
                {lead}
              </Text>
              {rest ? <Text style={[styles.rest, c.wide && styles.restWide]}>{rest}</Text> : null}
            </>
          ) : (
            <View>
              <Text style={styles.rest}>
                {hasBiography
                  ? 'Nobody has written the short version yet.'
                  : `Nobody has written about ${stats.name} yet.`}
              </Text>
              <More
                role="button"
                label={hasBiography ? 'Write a few lines' : 'Write the first lines'}
                onPress={edit}
              />
            </View>
          )}
        </View>
        {c.wide && facts.length > 0 ? (
          <View style={styles.facts}>
            {facts.map((f) => (
              <View key={f.label} style={styles.fact}>
                <Text style={styles.label}>{f.label}</Text>
                <Text style={styles.value}>{shorten(f.value)}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      {hasBiography ? (
        <View style={c.wide ? styles.wholeWide : styles.whole}>
          {shelved && contents ? (
            <Shelf
              c={c}
              id={id}
              chapters={contents.chapters}
              onOpen={({ title }) => router.push(`/biography/${id}?chapter=${slugOf(title)}`)}
            />
          ) : null}
          <View style={[styles.read, shelved && styles.under, { paddingHorizontal: c.edge }]}>
            <CallButton
              label="Read the whole story"
              solid
              onPress={() => router.push(`/biography/${id}`)}
            />
            {long ? <Text style={styles.long}>{long}</Text> : null}
          </View>
        </View>
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  both: {},
  bothWide: { flexDirection: 'row', justifyContent: 'space-between', gap: 72 },
  words: { flex: 1, maxWidth: 700 },
  waiting: { gap: 12, minHeight: 110 },
  // Never one word on a line of its own.
  lead: { fontFamily: 'Flame-Regular', color: PAPER_TEXT.primary, textWrap: 'pretty' } as object,
  even: { fontFamily: 'FlameSans-Regular' },
  rest: {
    marginTop: 14,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 25,
    color: PAPER_TEXT.primary,
  },
  restWide: { marginTop: 16, fontSize: 18, lineHeight: 29 },
  whole: { marginTop: 30 },
  wholeWide: { marginTop: 48 },
  read: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  under: { marginTop: 22 },
  long: { fontFamily: 'Nunito_700Bold', fontSize: 14.5, lineHeight: 22, color: PAPER_TEXT.muted, whiteSpace: 'nowrap' } as object, // prettier-ignore
  facts: { width: 320, gap: 16 },
  fact: { gap: 2 },
  label: { fontFamily: 'Nunito_700Bold', fontSize: 14.5, lineHeight: 22, color: PAPER_TEXT.muted },
  value: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 24,
    color: PAPER_TEXT.primary,
  },
});
