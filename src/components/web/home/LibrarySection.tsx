import { View } from 'react-native';
import type { useRouter } from 'expo-router';
import { Text } from '../../ui/Text';
import type { ExploreData } from '../../../lib/query/exploreQueries';
import { CategoryBrowseGrid } from './CategoryBrowseGrid';
import { sectionStyles } from './sectionStyles';

// Browse the Universe — the category doorways, with their own
// header so the grid reads as a deliberate browse block, not an
// orphaned slab under the carousel.
export function LibrarySection({
  browseCovers,
  gutter,
  isMobile,
  router,
}: Pick<ExploreData, 'browseCovers'> & {
  gutter: number;
  isMobile: boolean;
  router: ReturnType<typeof useRouter>;
}) {
  return (
    <>
      <View style={[sectionStyles.browseHead, { paddingHorizontal: gutter }] as object}>
        <Text style={sectionStyles.browseKicker as object}>The Library</Text>
        <Text
          style={
            [
              sectionStyles.browseTitle,
              isMobile && (sectionStyles.browseTitleMobile as object),
            ] as object
          }
        >
          Browse the Universe
        </Text>
        <Text style={sectionStyles.browseSubtitle as object}>
          Pick your corner of the multiverse — archetypes, teams, media, origins and power rankings.
        </Text>
      </View>

      {/* ── Browse the Universe — one calm grid of doorway tiles. Replaces
                   the wall of category rails (and the old Dark Side rails:
                   villains / horror / anti-heroes are tiles here too). ────────── */}
      <CategoryBrowseGrid
        covers={browseCovers}
        onNavigate={(path) => router.push(path as Parameters<typeof router.push>[0])}
      />
    </>
  );
}
