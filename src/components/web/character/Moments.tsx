// The weeks when everybody was reading about them: how many times more than in an ordinary one,
// and what was going on. The same bars as for how they measure up.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { over } from '../../film/Sections';
import { Text } from '../../ui/Text';
import { More, Section, type Column } from './parts';
import type { CharacterPageModel } from './types';

const FIRST = 4;
/** Under ten, the difference between 3.1 and 3 is most of what there is to say. */
const times = (n: number) => (n >= 10 ? `${Math.round(n)}×` : `${n.toFixed(1)}×`);

export function Moments({
  c,
  first,
  eventMoments,
  router,
}: { c: Column; first?: boolean } & Pick<CharacterPageModel, 'eventMoments' | 'router'>) {
  const [all, setAll] = useState(false);
  if (eventMoments.length === 0) return null;
  const shown = all ? eventMoments : eventMoments.slice(0, FIRST);
  const most = Math.max(1, ...eventMoments.map((m) => m.spike ?? 0));
  return (
    <Section title="Their biggest moments" c={c} first={first}>
      <View style={[styles.all, { marginHorizontal: c.edge }]}>
        <Text style={styles.how}>
          How many times more people than usual were reading about them.
        </Text>
        {shown.map((m) => {
          const year = m.liveFrom?.slice(0, 4) ?? '';
          const top = m.spike !== null && m.spike === most;
          return (
            <Pressable
              key={`${m.slug}-${m.editionSlug}`}
              role="link"
              accessibilityLabel={
                m.spike === null
                  ? `${m.headline} ${year}`
                  : `Read ${times(m.spike)} more than usual during ${m.headline} ${year}`
              }
              onPress={() =>
                router.push(
                  `/event/${m.slug}/${m.editionSlug}` as Parameters<typeof router.push>[0],
                )
              }
              style={(s) => [styles.row, ...over(s)]}
            >
              <View style={styles.said}>
                <Text style={styles.event} numberOfLines={1}>
                  {`${m.headline} ${year}`}
                </Text>
                {m.spike === null ? null : <Text style={styles.times}>{times(m.spike)}</Text>}
                <Ionicons
                  aria-hidden
                  name="chevron-forward"
                  size={15}
                  color={PAPER_TEXT.placeholder}
                />
              </View>
              {m.spike === null ? null : (
                <View style={styles.track}>
                  <View
                    style={[
                      styles.bar,
                      { width: `${Math.max(3, (m.spike / most) * 100)}%` },
                      top && styles.top,
                    ]}
                  />
                </View>
              )}
              <Text style={styles.where} numberOfLines={1}>
                {m.venueCity ?? 'On screens everywhere'}
              </Text>
            </Pressable>
          );
        })}
        {shown.length < eventMoments.length ? (
          <More
            role="button"
            label={`Show all ${eventMoments.length}`}
            onPress={() => setAll(true)}
          />
        ) : null}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  all: { maxWidth: 720, gap: 18 },
  how: {
    marginTop: -8,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 22,
    color: PAPER_TEXT.muted,
  },
  row: { gap: 6 },
  said: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  event: {
    flex: 1,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 22,
    color: PAPER_TEXT.primary,
  },
  times: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 30, color: PAPER_TEXT.primary },
  track: { height: 12, borderRadius: 999, backgroundColor: 'rgba(41,60,67,0.12)' },
  bar: { height: 12, borderRadius: 999, backgroundColor: COLORS.navy },
  top: { backgroundColor: COLORS.orange },
  where: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 18, color: PAPER_TEXT.muted },
});
