import { View, StyleSheet } from 'react-native';
import { Text } from '../../ui/Text';
import { SkeletonBlock } from '../Skeleton';
import { Reveal } from '../Reveal';
import { SUMMARY_FIELD, POWERS_FIELD } from '../../../lib/db/contributions';
import { PullQuoteBio } from '../../character/PullQuoteBio';
import { HeroLinksRow, heroLinksHasContent } from '../../HeroLinksRow';
import { HeroEventMoments } from '../../event/HeroEventMoments';
import { LegendBand } from './LegendBand';
import { DesktopPowerProfile } from './PowerProfile';
import { WebAbilitiesCard } from './WebAbilitiesCard';
import { DesktopRelations } from './Relations';
import { DesktopOnScreen } from './OnScreen';
import { DesktopInPrint } from './InPrint';
import { sectionStyles } from './sectionStyles';
import type { CharacterPageModel } from './types';

// Main column — continuous editorial sections, in scroll order.
export function DesktopMainColumn(props: CharacterPageModel) {
  const {
    id,
    view,
    details,
    theme,
    router,
    hydrating,
    arrivedViaMorph,
    skeletonOpacity,
    comicVineLoading,
    narrative,
    portrayals,
    eventMoments,
    links,
    setEditTarget,
  } = props;
  return (
    <View style={styles.mainCol}>
      {/* Power Profile — card grammar, but washed with the character's
          accent at the crown, fading to clean white where the bars live */}
      <DesktopPowerProfile {...props} />

      {/* Story */}
      {(comicVineLoading || hydrating) && !details.summary ? (
        <View style={styles.summaryBox}>
          <SkeletonBlock opacity={skeletonOpacity} height={12} style={{ marginBottom: 10 }} />
          <SkeletonBlock
            opacity={skeletonOpacity}
            height={12}
            width="85%"
            style={{ marginBottom: 10 }}
          />
          <SkeletonBlock opacity={skeletonOpacity} height={12} width="65%" />
        </View>
      ) : details.summary || details.hasBiography ? (
        <Reveal instant={arrivedViaMorph}>
          <PullQuoteBio
            summary={details.summary ?? ''}
            accent={theme.accent}
            hasBiography={details.hasBiography}
            onReadMore={() => router.push(`/biography/${id}`)}
            onEdit={() => setEditTarget({ field: SUMMARY_FIELD, current: details.summary ?? null })}
          />
        </Reveal>
      ) : null}

      {/* Abilities — power explainers fold in as the "Decoded" strip */}
      <View nativeID="sec-abilities">
        <Reveal instant={arrivedViaMorph}>
          <WebAbilitiesCard
            powers={details.powers}
            loading={comicVineLoading}
            skeletonOpacity={skeletonOpacity}
            explainers={narrative?.powerExplainers ?? []}
            accent={theme.accent}
            onEdit={() =>
              setEditTarget({
                field: POWERS_FIELD,
                current: details.powers?.length ? details.powers.join('\n') : null,
              })
            }
          />
        </Reveal>
      </View>

      {/* Enemies & Allies */}
      <DesktopRelations {...props} />

      {/* On screen */}
      <DesktopOnScreen {...props} />

      {/* The weeks the world was reading about them. Same block as
          the native screen, off the same shared hook — this pair
          drifts, and a section that exists on one of them only is the
          commonest way it happens. */}
      {eventMoments.length > 0 && (
        <View style={sectionStyles.mBlock}>
          <Text style={sectionStyles.mSectionTitle}>Read about during</Text>
          <HeroEventMoments
            moments={eventMoments}
            onPress={(slug, edition) =>
              router.push(
                `/event/${encodeURIComponent(slug)}/${encodeURIComponent(edition)}` as Parameters<
                  typeof router.push
                >[0],
              )
            }
          />
        </View>
      )}

      {/* Legend — debut, trivia, portrayals on one timeline */}
      <View nativeID="sec-legend">
        <Reveal instant={arrivedViaMorph}>
          <LegendBand
            accent={theme.accent}
            accentWash={theme.accentWash}
            firstIssue={view.firstIssue ?? null}
            facts={narrative?.didYouKnow ?? []}
            portrayals={portrayals}
            onPressDebut={() =>
              view.firstIssue &&
              router.push(`/issue/cvi:${view.firstIssue.id}` as Parameters<typeof router.push>[0])
            }
          />
        </Reveal>
      </View>

      {/* In Print — debut feature + cover gallery */}
      <DesktopInPrint {...props} />

      {/* Elsewhere — external links drop to a quiet footer register */}
      {heroLinksHasContent(links) ? (
        <Reveal instant={arrivedViaMorph}>
          <View style={sectionStyles.linksFooter}>
            <Text style={sectionStyles.linksFooterLabel}>Elsewhere</Text>
            <HeroLinksRow links={links!} contentInset={0} />
          </View>
        </Reveal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  mainCol: { flex: 1, minWidth: 0, gap: 16 } as object,
  // Summary
  summaryBox: {
    backgroundColor: 'white',
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e8ddd0',
    boxShadow: '0 6px 22px rgba(41,60,67,0.06)',
  } as object,
});
