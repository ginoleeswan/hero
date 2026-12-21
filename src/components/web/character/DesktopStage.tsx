import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Text } from '../../ui/Text';
import { SkeletonBlock } from '../Skeleton';
import { TOPBAR_HEIGHT } from '../TopBar';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { UniverseEyebrow } from '../../PublisherBadge';
import { TraitBand } from '../../character/TraitBand';
import type { CharacterPageModel } from './types';

// Desktop: cinematic identity stage. Mobile uses the native-style immersive
// portrait header (MobileHero) instead.
export function DesktopStage({
  setStageHeight,
  heroImage,
  id,
  theme,
  isDesktop,
  stageWide,
  stats,
  heroRow,
  hydrating,
  skeletonOpacity,
  alias,
  narrative,
  comicVineLoading,
  details,
  alignmentLabel,
  alignmentColor,
  powerScore,
}: Pick<
  CharacterPageModel,
  | 'setStageHeight'
  | 'heroImage'
  | 'id'
  | 'theme'
  | 'isDesktop'
  | 'stageWide'
  | 'stats'
  | 'heroRow'
  | 'hydrating'
  | 'skeletonOpacity'
  | 'alias'
  | 'narrative'
  | 'comicVineLoading'
  | 'details'
  | 'alignmentLabel'
  | 'alignmentColor'
  | 'powerScore'
>) {
  return (
    <View
      onLayout={(e) => setStageHeight(e.nativeEvent.layout.height)}
      style={[
        styles.stage,
        {
          paddingTop: TOPBAR_HEIGHT + 32,
          paddingBottom: 26,
        },
      ]}
    >
      {/* Ambient blurred portrait backdrop — depth, like the spotlight imagery */}
      {heroImage ? (
        <Image
          source={heroImage}
          contentFit="cover"
          contentPosition="top"
          style={[StyleSheet.absoluteFill, styles.stageBackdrop] as object}
          cachePolicy="memory-disk"
          recyclingKey={id}
          // Fills the stage, so Chrome often measures THIS as the LCP
          // element (largest paint) over the foreground portrait — keep it
          // high-priority too. Shares the source URI, so no extra fetch.
          priority="high"
          // Ease in rather than pop — on a cold load this lands after the
          // stage has already painted.
          transition={250}
        />
      ) : null}
      {/* Gradient scrim keeps the identity text legible over the backdrop */}
      <View style={[styles.stageScrim, { pointerEvents: 'none' }] as object} />
      {/* Name-side accent bloom — the character's own color owns the band */}
      <View
        style={
          [
            StyleSheet.absoluteFill,
            {
              backgroundImage: `radial-gradient(55% 90% at 16% 35%, ${theme.accentDeep}59, transparent 70%)`,
              pointerEvents: 'none',
            },
          ] as object
        }
      />
      {/* Atmospheric orbs — accent-tinted, purely decorative */}
      <View
        style={
          [
            styles.orbA,
            {
              backgroundImage: `radial-gradient(circle, ${theme.accent}40, transparent 70%)`,
              pointerEvents: 'none',
            },
          ] as object
        }
      />
      <View style={[styles.orbB, { pointerEvents: 'none' }] as object} />

      <View style={[styles.stageInner, { paddingHorizontal: isDesktop ? 24 : 16 }]}>
        {/* Identity — title hugs the left; secondary metadata fills the
            band between the title and the overlapping body portrait, so
            nothing has to stack downward past the portrait's edge. */}
        <View style={[styles.identityCol, isDesktop && (styles.identityColDesktop as object)]}>
          <View style={[styles.identityRow, !stageWide && (styles.identityRowStack as object)]}>
            <View style={styles.titleBlock}>
              <UniverseEyebrow
                publisher={stats.biography.publisher}
                franchise={heroRow?.franchise}
                logoHeight={isDesktop ? 18 : 16}
                textStyle={styles.stageEyebrow}
              />
              <Text
                style={[
                  styles.heroName,
                  { fontSize: isDesktop ? 46 : 30, lineHeight: isDesktop ? 50 : 34 },
                ]}
              >
                {stats.name}
              </Text>
              {hydrating ? (
                // Most characters carry a full-name alias — reserve its
                // line so the chips below don't shift when it lands.
                <SkeletonBlock
                  opacity={skeletonOpacity}
                  width={170}
                  height={16}
                  borderRadius={4}
                  dark
                  style={{ marginTop: 6 }}
                />
              ) : alias ? (
                <Text style={styles.heroAlias}>{alias}</Text>
              ) : null}

              {/* Theme trait chips — inside the title block so the meta
                  pills keep bottom-aligning with the identity content.
                  While hydrating, reserve one pill row at the exact chip
                  height so the stage doesn't grow when the tags land. */}
              {hydrating ? (
                <View style={[styles.stageTraits, { flexDirection: 'row', gap: 8 }] as object}>
                  {[86, 110, 78].map((w, i) => (
                    <SkeletonBlock
                      key={i}
                      opacity={skeletonOpacity}
                      width={w}
                      height={28}
                      borderRadius={14}
                      dark
                    />
                  ))}
                </View>
              ) : narrative && narrative.tags.length > 0 ? (
                <View style={styles.stageTraits}>
                  <TraitBand tags={narrative.tags} onInk />
                </View>
              ) : null}
            </View>

            {/* Meta block — credit on top, pills anchored to the name baseline */}
            <View style={[styles.metaBlock, !stageWide && (styles.metaBlockStack as object)]}>
              {comicVineLoading ? (
                <SkeletonBlock
                  opacity={skeletonOpacity}
                  width={180}
                  height={10}
                  borderRadius={4}
                  dark
                />
              ) : details.creators?.length ? (
                <Text style={styles.stageCredit}>Created by {details.creators.join(' & ')}</Text>
              ) : null}

              <View style={[styles.metaRow, !stageWide && (styles.metaRowStack as object)]}>
                {/* Hydrating: reserve the pill row (alignment chip + stat
                    strip footprint) so the meta band doesn't reflow when
                    the data lands. */}
                {hydrating ? (
                  <>
                    <SkeletonBlock
                      opacity={skeletonOpacity}
                      width={64}
                      height={30}
                      borderRadius={20}
                      dark
                    />
                    <SkeletonBlock
                      opacity={skeletonOpacity}
                      width={150}
                      height={44}
                      borderRadius={999}
                      dark
                    />
                  </>
                ) : null}
                {!hydrating && alignmentLabel ? (
                  <View
                    style={[
                      styles.alignChip,
                      {
                        borderColor: alignmentColor + '66',
                        backgroundColor: alignmentColor + '22',
                      },
                    ]}
                  >
                    <Text style={[styles.alignChipText, { color: alignmentColor }]}>
                      {alignmentLabel}
                    </Text>
                  </View>
                ) : null}
                {!hydrating && (powerScore !== null || (details.issueCount ?? 0) > 0) ? (
                  <View style={[styles.statStrip, { borderColor: theme.accent + '44' }] as object}>
                    {powerScore !== null ? (
                      <View style={styles.statStripItem}>
                        <Text style={styles.metaPillVal}>{powerScore}</Text>
                        <Text style={styles.metaPillKey}>Power</Text>
                      </View>
                    ) : null}
                    {powerScore !== null && (details.issueCount ?? 0) > 0 ? (
                      <View
                        style={
                          [styles.statStripDiv, { backgroundColor: theme.accent + '55' }] as object
                        }
                      />
                    ) : null}
                    {(details.issueCount ?? 0) > 0 ? (
                      <View style={styles.statStripItem}>
                        <Text style={styles.metaPillVal}>
                          {details.issueCount!.toLocaleString()}
                        </Text>
                        <Text style={styles.metaPillKey}>Issues</Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* Soft accent glow at the bottom edge — replaces the hard border */}
      <View
        style={
          [
            styles.stageAccent,
            {
              backgroundColor: theme.accentDeep + 'b3',
              boxShadow: `0 0 18px ${theme.accentDeep}99`,
              pointerEvents: 'none',
            },
          ] as object
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Narrative additions
  stageTraits: { marginTop: 14 },
  // ── Cinematic identity stage ─────────────────────────────────────────────────
  stage: {
    backgroundColor: COLORS.deepNavy,
    position: 'relative',
    overflow: 'hidden',
  },
  // Blurred portrait fills the stage for atmosphere; scaled up to hide blur edges.
  stageBackdrop: {
    filter: 'blur(55px)',
    transform: [{ scale: 1.3 }],
    opacity: 0.4,
  } as object,
  stageScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage:
      'linear-gradient(180deg, rgba(11,24,32,0.55) 0%, rgba(11,24,32,0.32) 38%, rgba(11,24,32,0.82) 100%)',
  } as object,
  orbA: {
    position: 'absolute',
    width: 380,
    height: 380,
    top: -90,
    left: '6%',
    borderRadius: 190,
    pointerEvents: 'none',
  } as object,
  orbB: {
    position: 'absolute',
    width: 280,
    height: 280,
    top: 40,
    right: '10%',
    borderRadius: 140,
    backgroundImage: 'radial-gradient(circle, rgba(231,115,51,0.10), transparent 70%)',
    pointerEvents: 'none',
  } as object,
  stageInner: {
    maxWidth: 1180,
    width: '100%',
    alignSelf: 'center',
    position: 'relative',
    zIndex: 2,
  } as object,
  identityCol: { flex: 1, minWidth: 0 } as object,
  // Reserve the right zone so the overlapping body portrait never collides with text.
  identityColDesktop: { paddingRight: 324 } as object,
  // Title left, meta right — bottom-aligned so the pills sit on the name baseline.
  identityRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 32,
  } as object,
  // Tablet and narrow-desktop: the title takes the band's full width and the
  // meta drops beneath it, so neither has to shrink into the other.
  identityRowStack: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 14,
  } as object,
  titleBlock: { flexShrink: 1, minWidth: 0 } as object,
  // Drops into the empty band beside the portrait; right-aligned toward it.
  metaBlock: { alignItems: 'flex-end', gap: 12, marginBottom: -3 } as object,
  metaBlockStack: { alignItems: 'flex-start', marginBottom: 0 } as object,
  metaRowStack: { justifyContent: 'flex-start' } as object,
  stageEyebrow: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    color: COLORS.orange,
    textTransform: 'uppercase',
    letterSpacing: 2.5,
    marginBottom: 8,
  },
  heroName: {
    fontFamily: 'Flame-Regular',
    color: COLORS.beige,
    marginBottom: 6,
    textShadow: '0 2px 20px rgba(0,0,0,0.45)',
  } as object,
  heroAlias: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    color: 'rgba(245,235,220,0.55)',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    flexWrap: 'wrap',
  },
  alignChip: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  alignChipText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  statStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    backgroundColor: 'rgba(245,235,220,0.06)',
  },
  statStripItem: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  statStripDiv: { width: 1, alignSelf: 'stretch', marginVertical: 7 },
  metaPillVal: { fontFamily: 'Flame-Regular', fontSize: 15, color: COLORS.beige },
  metaPillKey: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 8,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: INK_TEXT.faint,
  },
  stageCredit: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 11,
    color: INK_TEXT.faint,
    textAlign: 'right',
  },
  stageAccent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    zIndex: 3,
  } as object,
});
