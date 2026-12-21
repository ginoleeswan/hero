import { View, StyleSheet } from 'react-native';
import { Text } from '../../ui/Text';
import { SkeletonBlock } from '../Skeleton';
import { Reveal } from '../Reveal';
import { MovieStrip } from '../../MovieStrip';
import { groupTitlesByMedia } from '../../../lib/db/titles';
import { sectionStyles } from './sectionStyles';
import type { CharacterPageModel } from './types';

// On Screen — film + TV grouped in one section (desktop card).
export function DesktopOnScreen({
  comicVineLoading,
  skeletonOpacity,
  titles,
  arrivedViaMorph,
}: Pick<
  CharacterPageModel,
  'comicVineLoading' | 'skeletonOpacity' | 'titles' | 'arrivedViaMorph'
>) {
  return comicVineLoading ? (
    <View style={sectionStyles.card}>
      <SkeletonBlock
        opacity={skeletonOpacity}
        width="30%"
        height={11}
        borderRadius={4}
        style={{ marginBottom: 10 }}
      />
      <View style={sectionStyles.cardDivider} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ alignItems: 'center', gap: 6 }}>
            <SkeletonBlock opacity={skeletonOpacity} width={80} height={120} borderRadius={8} />
            <SkeletonBlock opacity={skeletonOpacity} width={60} height={10} borderRadius={4} />
          </View>
        ))}
      </View>
    </View>
  ) : titles && titles.length > 0 ? (
    (() => {
      const groups = groupTitlesByMedia(titles);
      return (
        <Reveal instant={arrivedViaMorph}>
          <View style={sectionStyles.card}>
            {groups.film.length > 0 ? (
              <>
                <Text style={sectionStyles.cardTitle}>On Screen · {groups.film.length}</Text>
                <View style={sectionStyles.cardDivider} />
                <MovieStrip
                  titles={groups.film}
                  totalCount={groups.film.length}
                  contentInset={20}
                  bleedMargin={20}
                />
              </>
            ) : null}
            {groups.tv.length > 0 ? (
              <View style={groups.film.length > 0 ? { marginTop: 22 } : undefined}>
                <Text style={sectionStyles.cardTitle}>Television · {groups.tv.length}</Text>
                <View style={sectionStyles.cardDivider} />
                <MovieStrip
                  titles={groups.tv}
                  totalCount={groups.tv.length}
                  contentInset={20}
                  bleedMargin={20}
                />
              </View>
            ) : null}
          </View>
        </Reveal>
      );
    })()
  ) : null;
}

// On Screen — film + TV grouped in one section, mirroring web desktop.
export function MobileOnScreen({ titles }: Pick<CharacterPageModel, 'titles'>) {
  return titles && titles.length > 0
    ? (() => {
        const groups = groupTitlesByMedia(titles);
        if (groups.film.length === 0 && groups.tv.length === 0) return null;
        return (
          <View style={sectionStyles.mSection}>
            {groups.film.length > 0 ? (
              <>
                <View style={sectionStyles.mSectionHead}>
                  <Text style={sectionStyles.mSectionTitle}>On Screen · {groups.film.length}</Text>
                  <View style={sectionStyles.mSectionDivider} />
                </View>
                <View style={styles.mRail}>
                  <MovieStrip
                    titles={groups.film}
                    totalCount={groups.film.length}
                    contentInset={20}
                    bleedMargin={20}
                  />
                </View>
              </>
            ) : null}
            {groups.tv.length > 0 ? (
              <View style={groups.film.length > 0 ? styles.mSubBlock : undefined}>
                <View style={sectionStyles.mSectionHead}>
                  <Text style={sectionStyles.mSectionTitle}>Television · {groups.tv.length}</Text>
                  <View style={sectionStyles.mSectionDivider} />
                </View>
                <View style={styles.mRail}>
                  <MovieStrip
                    titles={groups.tv}
                    totalCount={groups.tv.length}
                    contentInset={20}
                    bleedMargin={20}
                  />
                </View>
              </View>
            ) : null}
          </View>
        );
      })()
    : null;
}

const styles = StyleSheet.create({
  mSubBlock: { marginTop: 22 },
  // Padding for edge-to-edge rails (MovieStrip) so the featured card + decade
  // labels inset to 20 while the shelves still bleed out via bleedMargin.
  mRail: { paddingHorizontal: 20 },
});
