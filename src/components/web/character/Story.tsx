// Who they are, big enough to read, and the few things about them that people ask next.
import { StyleSheet, View } from 'react-native';
import { PAPER_TEXT } from '../../../constants/colors';
import { ASKED, factsOf, shorten } from '../../../lib/character/page';
import { SUMMARY_FIELD } from '../../../lib/db/contributions';
import { splitLeadSentence } from '../../character/PullQuoteBio';
import { CallButton } from '../../landing/CallButton';
import { Text } from '../../ui/Text';
import { SkeletonBlock } from '../Skeleton';
import { More, Section, type Column } from './parts';
import type { CharacterPageModel } from './types';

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
              <Text style={[styles.lead, c.wide && styles.leadWide]}>{lead}</Text>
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
          {hasBiography ? (
            <View style={styles.read}>
              <CallButton
                label="Read the whole story"
                quiet
                paper
                onPress={() => router.push(`/biography/${id}`)}
              />
            </View>
          ) : null}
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
    </Section>
  );
}

const styles = StyleSheet.create({
  both: {},
  bothWide: { flexDirection: 'row', justifyContent: 'space-between', gap: 72 },
  words: { flex: 1, maxWidth: 700 },
  waiting: { gap: 12, minHeight: 110 },
  lead: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 18,
    lineHeight: 28,
    color: PAPER_TEXT.primary,
  },
  leadWide: { fontSize: 23, lineHeight: 34 },
  rest: {
    marginTop: 10,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 24,
    color: PAPER_TEXT.primary,
  },
  restWide: { marginTop: 16, fontSize: 18, lineHeight: 29 },
  read: { flexDirection: 'row', marginTop: 20 },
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
