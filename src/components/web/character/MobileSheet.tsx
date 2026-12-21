import { View, StyleSheet } from 'react-native';
import { SkeletonBlock } from '../Skeleton';
import { Reveal } from '../Reveal';
import { COLORS } from '../../../constants/colors';
import { prefersReducedMotion } from '../../../lib/motion';
import { SUMMARY_FIELD, POWERS_FIELD } from '../../../lib/db/contributions';
import { Text } from '../../ui/Text';
import { PullQuoteBio } from '../../character/PullQuoteBio';
import { SignaturePowerTiles } from '../../character/SignaturePowers';
import { AbilitiesSection } from '../../AbilitiesSection';
import { FamilyCanvas } from '../../family/FamilyCanvas.web';
import { HeroLinksRow, heroLinksHasContent } from '../../HeroLinksRow';
import { LegendBand } from './LegendBand';
import { MobilePowerProfile } from './PowerProfile';
import { MobileRelations } from './Relations';
import { MobileOnScreen } from './OnScreen';
import { MobileInPrint } from './InPrint';
import { MobileDossier } from './MobileDossier';
import { sectionStyles } from './sectionStyles';
import type { CharacterPageModel } from './types';

// Beige content sheet rising over the hero — every mobile section, in
// scroll order.
export function MobileSheet(props: CharacterPageModel) {
  const {
    id,
    view,
    stats,
    details,
    heroRow,
    theme,
    router,
    hydrating,
    arrivedViaMorph,
    skeletonOpacity,
    comicVineLoading,
    narrative,
    portrayals,
    family,
    heroHouses,
    editValues,
    links,
    setEditTarget,
  } = props;
  return (
    <View
      style={
        [
          styles.mSheet,
          {
            // A whisper of the character's colour at the sheet's
            // crown — the page carries their temperature, not just
            // their trims.
            backgroundImage: `radial-gradient(120% 340px at 50% 0%, ${theme.accentWash} 0%, rgba(255,255,255,0) 70%)`,
          },
          // Morph arrivals: the sheet holds back a beat, then rises in
          // as the portrait lands. Without this its dark-on-beige text
          // cross-faded over the departing grid for the whole flight —
          // two worlds interleaved. The delay clears the portrait's
          // 250ms flight; `both` keeps it hidden until then.
          arrivedViaMorph && !prefersReducedMotion()
            ? ({
                animation: 'char-sheet-in 240ms cubic-bezier(0.2, 0, 0, 1) 180ms both',
              } as object)
            : null,
        ] as object
      }
    >
      {(comicVineLoading || hydrating) && !details.summary ? (
        <View style={sectionStyles.mBlock}>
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
        <View style={sectionStyles.mBlock}>
          <PullQuoteBio
            flat
            summary={details.summary ?? ''}
            accent={theme.accent}
            hasBiography={details.hasBiography}
            onReadMore={() => router.push(`/biography/${id}`)}
            onEdit={() => setEditTarget({ field: SUMMARY_FIELD, current: details.summary ?? null })}
          />
        </View>
      ) : null}

      {/* Power Profile — card grammar with the accent crown wash */}
      <MobilePowerProfile {...props} />

      {/* Signature tier headlines; AbilitiesSection (shared with
          native) keeps the full categorized grid below */}
      {!comicVineLoading && details.powers && details.powers.length > 0 ? (
        <Reveal instant={arrivedViaMorph}>
          <View style={sectionStyles.mBlock}>
            <SignaturePowerTiles
              powers={details.powers}
              explainers={narrative?.powerExplainers ?? []}
              accent={theme.accent}
            />
          </View>
        </Reveal>
      ) : null}

      {/* Abilities grid — blurbs live on the signature tiles above,
          so the shared section's decoded strip stays empty here */}
      <AbilitiesSection
        powers={details.powers}
        loading={comicVineLoading}
        explainers={[]}
        onEdit={() =>
          setEditTarget({
            field: POWERS_FIELD,
            current: details.powers?.length ? details.powers.join('\n') : null,
          })
        }
      />

      {/* Legend — debut, trivia, portrayals on one timeline */}
      <Reveal instant={arrivedViaMorph}>
        <View style={sectionStyles.mBlock}>
          <LegendBand
            flat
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
        </View>
      </Reveal>

      {/* Family tree */}
      {family.length > 0 ? (
        <View style={styles.mFamilyBlock}>
          <FamilyCanvas
            heroName={stats.name}
            heroImage={stats.image.portraitUrl || stats.image.url || null}
            heroAvatar={heroRow?.avatar_url ?? null}
            heroId={heroRow?.id ?? null}
            members={family}
            houses={heroHouses}
          />
        </View>
      ) : null}

      {/* Enemies & Allies */}
      <MobileRelations {...props} />

      {/* On Screen — film + TV grouped in one section, mirroring web desktop */}
      <MobileOnScreen {...props} />

      {/* On shelves now — recent issues featuring this character */}
      {/* In Print — the page's print footprint as ONE dense band:
          this week's issues + the art gallery under a single title,
          with the dossier's small-caps sub-label grammar. */}
      <MobileInPrint {...props} />

      {/* Dossier — Profile / Appearance / Connections + debut, folded
          into one collapsed-by-default card to match the native screen. */}
      <View style={sectionStyles.mBlock}>
        <MobileDossier
          stats={stats}
          teams={details.teams}
          eraSummary={narrative?.eraSummary}
          editValues={editValues}
          onEditField={(field, current) => setEditTarget({ field, current })}
        />
      </View>

      {/* Elsewhere — external links drop to a quiet footer register */}
      {heroLinksHasContent(links) ? (
        <Reveal instant={arrivedViaMorph}>
          <View style={[sectionStyles.mBlock, sectionStyles.linksFooter] as object}>
            <Text style={sectionStyles.linksFooterLabel}>Elsewhere</Text>
            <HeroLinksRow links={links!} contentInset={0} />
          </View>
        </Reveal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  mSheet: {
    backgroundColor: COLORS.beige,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -28,
    paddingTop: 12,
    paddingBottom: 0,
  },
  mFamilyBlock: { paddingHorizontal: 20, paddingTop: 18 },
});
