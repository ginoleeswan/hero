import { View, StyleSheet } from 'react-native';
import type { useRouter } from 'expo-router';
import type { ExploreData } from '../../../lib/query/exploreQueries';
import { DailyChallengeBanner } from '../../game/DailyChallengeBanner';
import { TodaysMatchup as TodaysMatchupCard, TodaysMatchupSkeleton } from './TodaysMatchup';

// Engage row — "Today's Battle" (vote) paired with the daily
// Guess-the-Hero game. On desktop they sit side by side so the
// matchup isn't a full-width bar and the game rides up beside it;
// on mobile they stack.
export function EngageRow({
  matchup,
  gutter,
  isMobile,
  router,
}: Pick<ExploreData, 'matchup'> & {
  gutter: number;
  isMobile: boolean;
  router: ReturnType<typeof useRouter>;
}) {
  return (
    <View
      style={
        [
          styles.engageRow,
          { paddingHorizontal: gutter },
          isMobile && (styles.engageRowStack as object),
        ] as object
      }
    >
      <View style={isMobile ? undefined : (styles.engageMatchup as object)}>
        {matchup === undefined ? (
          <TodaysMatchupSkeleton />
        ) : matchup ? (
          <TodaysMatchupCard
            matchup={matchup}
            onOpen={(path) => router.push(path as Parameters<typeof router.push>[0])}
          />
        ) : null}
      </View>
      <View style={(isMobile ? styles.engageDailyStack : styles.engageDaily) as object}>
        <DailyChallengeBanner
          onPress={() => router.push('/play')}
          tall={!isMobile}
          style={(isMobile ? styles.dailyBannerMobile : styles.dailyBannerGlass) as object}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Engage row — matchup + daily game. Desktop: matchup takes the larger share,
  // the game a narrower column on the right. Mobile: stack, cards keep own gutters.
  engageRow: {
    flexDirection: 'row',
    // Stretch so the daily card grows to the matchup's height instead of
    // floating short beside it.
    alignItems: 'stretch',
    gap: 20,
    paddingHorizontal: 32,
    marginTop: 16,
  } as object,
  engageRowStack: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 0,
    paddingHorizontal: 0,
    marginTop: 0,
  } as object,
  engageMatchup: { flex: 1.7, minWidth: 0 } as object,
  engageDaily: { flex: 1, minWidth: 240, maxWidth: 440 } as object,
  engageDailyStack: {} as object,
  // Daily banner restyled to sit on the dark stage: drop the beige-sheet gutter,
  // add a glass hairline so it reads as a sibling of the matchup card.
  dailyBannerGlass: {
    // Fill the engage column so the card bottoms out level with the matchup
    // poster beside it (no orphaned gap under the CTA).
    flex: 1,
    marginHorizontal: 0,
    marginTop: 0,
    marginBottom: 0,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    cursor: 'pointer',
  } as object,
  dailyBannerMobile: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 0,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    cursor: 'pointer',
  } as object,
});
