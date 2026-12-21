import { View, StyleSheet } from 'react-native';
import { Text } from '../../ui/Text';
import { SkeletonBlock } from '../Skeleton';
import { Reveal } from '../Reveal';
import { PAPER_TEXT } from '../../../constants/colors';
import { GalleryStrip } from '../../GalleryStrip';
import { ComicCoverRail } from '../../home/ComicCoverRail';
import { sectionStyles } from './sectionStyles';
import type { CharacterPageModel } from './types';

// In Print — debut feature + cover gallery (desktop card).
export function DesktopInPrint({
  comicVineLoading,
  skeletonOpacity,
  newIssues,
  galleryImages,
  arrivedViaMorph,
  view,
  router,
  setLightboxImages,
  setLightboxIndex,
}: Pick<
  CharacterPageModel,
  | 'comicVineLoading'
  | 'skeletonOpacity'
  | 'newIssues'
  | 'galleryImages'
  | 'arrivedViaMorph'
  | 'view'
  | 'router'
  | 'setLightboxImages'
  | 'setLightboxIndex'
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
      <View style={{ flexDirection: 'row', gap: 22 }}>
        <SkeletonBlock opacity={skeletonOpacity} width={150} height={220} borderRadius={10} />
        <View style={{ flex: 1, flexDirection: 'row', gap: 10 }}>
          {[0, 1, 2, 3].map((i) => (
            <SkeletonBlock
              key={i}
              opacity={skeletonOpacity}
              width={80}
              height={110}
              borderRadius={8}
            />
          ))}
        </View>
      </View>
    </View>
  ) : newIssues.length > 0 || (galleryImages && galleryImages.length > 0) ? (
    <Reveal instant={arrivedViaMorph}>
      <View nativeID="sec-print" style={sectionStyles.card}>
        <View style={styles.inPrintHeader}>
          <Text style={sectionStyles.cardTitle}>In Print</Text>
          {view.firstIssue?.coverDate ? (
            <Text style={styles.inPrintSince}>Since {view.firstIssue.coverDate.slice(0, 4)}</Text>
          ) : null}
        </View>
        <View style={sectionStyles.cardDivider} />
        {newIssues.length > 0 ? (
          <View style={{ marginHorizontal: -20, marginBottom: 6 }}>
            <ComicCoverRail
              comics={newIssues}
              onLight
              onIssuePress={(issueId) =>
                router.push(`/issue/${issueId}` as Parameters<typeof router.push>[0])
              }
            />
          </View>
        ) : null}
        <View style={styles.inPrintBody}>
          {/* Gallery — character art + covers (multi-source);
              the debut moved up into the Legend band */}
          {galleryImages && galleryImages.length > 0 ? (
            <View style={styles.inPrintGallery}>
              <Text style={styles.inPrintGalleryLabel}>Gallery · {galleryImages.length}</Text>
              {/* Filmstrip fade — the run reads as film running off-frame */}
              <View
                style={
                  [
                    { marginRight: -20 },
                    {
                      maskImage: 'linear-gradient(90deg, black 82%, transparent 100%)',
                      WebkitMaskImage: 'linear-gradient(90deg, black 82%, transparent 100%)',
                    },
                  ] as object
                }
              >
                <GalleryStrip
                  images={galleryImages.map((g) => ({
                    url: g.url,
                    caption: g.caption,
                  }))}
                  onPress={(i) => {
                    const issueId = galleryImages[i]?.issueId;
                    if (issueId) {
                      router.push(`/issue/cvi:${issueId}` as Parameters<typeof router.push>[0]);
                      return;
                    }
                    setLightboxImages(
                      galleryImages.map((g) => ({
                        url: g.url,
                        caption: g.caption,
                      })),
                    );
                    setLightboxIndex(i);
                  }}
                />
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </Reveal>
  ) : null;
}

export function MobileInPrint({
  newIssues,
  galleryImages,
  router,
  setLightboxImages,
  setLightboxIndex,
}: Pick<
  CharacterPageModel,
  'newIssues' | 'galleryImages' | 'router' | 'setLightboxImages' | 'setLightboxIndex'
>) {
  return newIssues.length > 0 || (galleryImages && galleryImages.length > 0) ? (
    <View style={sectionStyles.mSection}>
      <View style={sectionStyles.mSectionHead}>
        <Text style={sectionStyles.mSectionTitle}>In Print</Text>
        <View style={sectionStyles.mSectionDivider} />
      </View>
      {newIssues.length > 0 ? (
        <>
          <Text style={styles.mSubLabel}>This week</Text>
          <ComicCoverRail
            hideHeader
            comics={newIssues}
            onLight
            onIssuePress={(issueId) =>
              router.push(`/issue/${issueId}` as Parameters<typeof router.push>[0])
            }
          />
        </>
      ) : null}
      {galleryImages && galleryImages.length > 0 ? (
        <>
          <Text style={[styles.mSubLabel, newIssues.length > 0 && { marginTop: 18 }] as object}>
            Gallery · {galleryImages.length}
          </Text>
          <View>
            <GalleryStrip
              images={galleryImages.map((g) => ({ url: g.url, caption: g.caption }))}
              onPress={(i) => {
                const issueId = galleryImages[i]?.issueId;
                if (issueId) {
                  router.push(`/issue/cvi:${issueId}` as Parameters<typeof router.push>[0]);
                  return;
                }
                setLightboxImages(galleryImages.map((g) => ({ url: g.url, caption: g.caption })));
                setLightboxIndex(i);
              }}
            />
          </View>
        </>
      ) : null}
    </View>
  ) : null;
}

const styles = StyleSheet.create({
  // In Print — debut feature + cover gallery
  inPrintHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inPrintSince: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 12,
    color: PAPER_TEXT.faint,
  },
  inPrintBody: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  // Cover gallery — the run that followed the debut
  inPrintGallery: { flex: 1, minWidth: 0, gap: 10 } as object,
  inPrintGalleryLabel: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 10,
    color: PAPER_TEXT.faint,
    textTransform: 'uppercase' as const,
    letterSpacing: 1.2,
    paddingLeft: 20,
  },
  // Small-caps sub-label inside a section — the dossier grammar (Legend's
  // DID YOU KNOW / PORTRAYED BY moments use the same voice).
  mSubLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: PAPER_TEXT.faint,
    paddingHorizontal: 20,
    marginBottom: 10,
  } as object,
});
