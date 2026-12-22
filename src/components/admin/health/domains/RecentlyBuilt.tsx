// "Recently built" — the exact heroes each run just touched, newest first.
// A card grid; tap a card to open the character.
import { View, Pressable, StyleSheet } from 'react-native';
import { Text } from '../../../ui/Text';
import { useRouter } from 'expo-router';
import { ACCENT_INK, COLORS } from '../../../../constants/colors';
import { Panel } from '../Panel';
import { InfoTip } from '../InfoTip';
import { CardGrid, HeroThumb, EmptyState, Loaded, type Load } from '../ui';
import { SkRows } from '../skeletons';
import { relTime, runTypeLabel } from '../format';
import type { RecentlyEnriched } from '../../../../lib/db/catalogHealth';

export function RecentlyBuilt({
  recentlyEnriched,
}: {
  recentlyEnriched: Load<RecentlyEnriched[]>;
}) {
  const router = useRouter();
  const grid = (heroes: RecentlyEnriched[]) => (
    <CardGrid min={210}>
      {heroes.map((r, i) => (
        <Pressable
          key={`${r.heroId}-${i}`}
          onPress={() => router.push(`/character/${r.heroId}`)}
          style={styles.card}
        >
          <HeroThumb uri={r.imageUrl} width={30} height={40} radius={6} />
          <View style={styles.meta}>
            <Text style={styles.name} numberOfLines={1}>
              {r.name}
            </Text>
            <Text style={styles.sub} numberOfLines={1}>
              {runTypeLabel(r.runType)}
              {r.at ? ` · ${relTime(r.at)}` : ''}
            </Text>
          </View>
        </Pressable>
      ))}
    </CardGrid>
  );

  return (
    <Panel
      title="Recently built"
      hint="The exact heroes each run just touched — click one to open it."
      action={
        <InfoTip text="Every hero a run processed is logged here, newest first; the chip shows which stage did it and when. Use it to confirm a build actually did what you expected." />
      }
    >
      <Loaded load={recentlyEnriched} what="the recent builds" skeleton={<SkRows n={4} />}>
        {(heroes) =>
          heroes.length === 0 ? (
            <EmptyState text="Nothing yet — build some heroes and they appear here." />
          ) : (
            grid(heroes)
          )
        }
      </Loaded>
    </Panel>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minWidth: 0,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(41,60,67,0.08)',
    paddingVertical: 7,
    paddingHorizontal: 9,
  },
  meta: { flex: 1, minWidth: 0, gap: 1 },
  name: { fontFamily: 'Nunito_700Bold', fontSize: 13, color: COLORS.black },
  sub: { fontFamily: 'Nunito_400Regular', fontSize: 11, color: ACCENT_INK.orange },
});
