import { View, StyleSheet, Pressable } from 'react-native';
import type { useRouter } from 'expo-router';
import { Text } from '../../ui/Text';
import { COLORS } from '../../../constants/colors';
import type { ExploreData } from '../../../lib/query/exploreQueries';
import { FeaturedRivalry } from './FeaturedRivalry';
import { sectionStyles } from './sectionStyles';

// The Arena — one featured rivalry leads; the rest live in /versus.
export function ArenaSection({
  rivalries,
  gutter,
  isMobile,
  router,
}: Pick<ExploreData, 'rivalries'> & {
  gutter: number;
  isMobile: boolean;
  router: ReturnType<typeof useRouter>;
}) {
  return (
    <>
      <View style={[sectionStyles.browseHead, { paddingHorizontal: gutter }] as object}>
        <Text style={sectionStyles.browseKicker as object}>The Arena</Text>
        <Text
          style={
            [
              sectionStyles.browseTitle,
              isMobile && (sectionStyles.browseTitleMobile as object),
            ] as object
          }
        >
          Greatest Rivalries
        </Text>
        <Text style={sectionStyles.browseSubtitle as object}>
          The debates that never settle — pick a side and see who the fans crown.
        </Text>
      </View>
      {(rivalries?.length ?? 0) > 0 && <FeaturedRivalry rivalry={rivalries![0]} />}
      <Pressable
        onPress={() => router.push('/versus' as Parameters<typeof router.push>[0])}
        style={[styles.seeAllRow, { paddingHorizontal: gutter }] as object}
      >
        <Text style={styles.seeAllText as object}>See all rivalries →</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  // "See all rivalries →" link under the featured rivalry (the rail it replaced).
  seeAllRow: { marginTop: -24, marginBottom: 52, alignSelf: 'flex-start' } as object,
  seeAllText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    color: COLORS.orange,
    letterSpacing: 0.5,
  } as object,
});
