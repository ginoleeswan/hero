import { View, Pressable, StyleSheet } from 'react-native';
import { Text } from '../../ui/Text';
import { SkeletonBlock } from '../Skeleton';
import { Reveal } from '../Reveal';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { RelatedHeroStrip } from '../../RelatedHeroStrip';
import { SocialWebPreview } from './SocialWebPreview';
import { sectionStyles } from './sectionStyles';
import type { CharacterPageModel } from './types';

// Enemies & Allies — the desktop card (with affiliations) …
export function DesktopRelations({
  comicVineLoading,
  skeletonOpacity,
  enemyNames,
  allyNames,
  teammateNames,
  affiliations,
  arrivedViaMorph,
  relatedHeroMap,
  router,
  id,
  theme,
  resolveTeamId,
}: Pick<
  CharacterPageModel,
  | 'comicVineLoading'
  | 'skeletonOpacity'
  | 'enemyNames'
  | 'allyNames'
  | 'teammateNames'
  | 'affiliations'
  | 'arrivedViaMorph'
  | 'relatedHeroMap'
  | 'router'
  | 'id'
  | 'theme'
  | 'resolveTeamId'
>) {
  return comicVineLoading ? (
    <View style={sectionStyles.card}>
      <SkeletonBlock
        opacity={skeletonOpacity}
        width="45%"
        height={11}
        borderRadius={4}
        style={{ marginBottom: 10 }}
      />
      <View style={sectionStyles.cardDivider} />
      <SkeletonBlock
        opacity={skeletonOpacity}
        width="25%"
        height={10}
        borderRadius={4}
        style={{ marginBottom: 8 }}
      />
      <View style={styles.chipRow}>
        {[72, 90, 60, 80, 68].map((w, i) => (
          <SkeletonBlock
            key={i}
            opacity={skeletonOpacity}
            width={w}
            height={26}
            borderRadius={20}
          />
        ))}
      </View>
    </View>
  ) : enemyNames.length || allyNames.length || teammateNames.length || affiliations.length ? (
    <Reveal instant={arrivedViaMorph}>
      <View nativeID="sec-relations" style={sectionStyles.card}>
        <Text style={sectionStyles.cardTitle}>Enemies, Allies &amp; Teams</Text>
        <View style={sectionStyles.cardDivider} />
        {/* Break out of the card's 20px padding so the strips align */}
        <View style={{ marginHorizontal: -20 }}>
          {enemyNames.length ? (
            <RelatedHeroStrip
              label="Enemies"
              names={enemyNames}
              heroMap={relatedHeroMap}
              kind="enemy"
              edgeTint
              monogramTiles
              onPressHero={(h) =>
                router.push(`/character/${h.id}?name=${encodeURIComponent(h.name)}`)
              }
            />
          ) : null}
          {allyNames.length ? (
            <RelatedHeroStrip
              label="Allies"
              names={allyNames}
              heroMap={relatedHeroMap}
              kind="ally"
              edgeTint
              monogramTiles
              onPressHero={(h) =>
                router.push(`/character/${h.id}?name=${encodeURIComponent(h.name)}`)
              }
            />
          ) : null}
          {teammateNames.length ? (
            <RelatedHeroStrip
              label="Teammates"
              names={teammateNames}
              heroMap={relatedHeroMap}
              kind="teammate"
              edgeTint
              monogramTiles
              onPressHero={(h) =>
                router.push(`/character/${h.id}?name=${encodeURIComponent(h.name)}`)
              }
            />
          ) : null}
        </View>
        <SocialWebPreview
          heroId={id}
          accent={theme.accent}
          onExplore={() => router.push(`/social-web/${id}` as Parameters<typeof router.push>[0])}
        />
        {affiliations.length ? (
          <View style={styles.affGroup}>
            <Text style={styles.chipGroupLabel}>Affiliations</Text>
            <View style={styles.chipRow}>
              {affiliations.map((t) => {
                const teamId = resolveTeamId(t);
                if (!teamId) {
                  return (
                    <View key={t} style={styles.affChip}>
                      <Text style={styles.affChipText}>{t}</Text>
                    </View>
                  );
                }
                return (
                  <Pressable
                    key={t}
                    onPress={() =>
                      router.push(`/team/${teamId}` as Parameters<typeof router.push>[0])
                    }
                    style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
                      [
                        styles.affChip,
                        styles.affChipLink,
                        hovered && (styles.affChipLinkHover as object),
                      ] as object
                    }
                  >
                    <Text style={[styles.affChipText, styles.affChipLinkText] as object}>{t}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </View>
    </Reveal>
  ) : null;
}

// … and the mobile sheet's full-bleed strips.
export function MobileRelations({
  comicVineLoading,
  enemyNames,
  allyNames,
  teammateNames,
  arrivedViaMorph,
  relatedHeroMap,
  router,
  id,
  theme,
}: Pick<
  CharacterPageModel,
  | 'comicVineLoading'
  | 'enemyNames'
  | 'allyNames'
  | 'teammateNames'
  | 'arrivedViaMorph'
  | 'relatedHeroMap'
  | 'router'
  | 'id'
  | 'theme'
>) {
  return !comicVineLoading && (enemyNames.length || allyNames.length || teammateNames.length) ? (
    <Reveal instant={arrivedViaMorph}>
      <View style={sectionStyles.mSection}>
        <View style={sectionStyles.mSectionHead}>
          <Text style={sectionStyles.mSectionTitle}>Enemies, Allies &amp; Teams</Text>
          <View style={sectionStyles.mSectionDivider} />
        </View>
        {enemyNames.length ? (
          <RelatedHeroStrip
            label="Enemies"
            names={enemyNames}
            heroMap={relatedHeroMap}
            kind="enemy"
            edgeTint
            monogramTiles
            onPressHero={(h) =>
              router.push(`/character/${h.id}?name=${encodeURIComponent(h.name)}`)
            }
          />
        ) : null}
        {allyNames.length ? (
          <RelatedHeroStrip
            label="Allies"
            names={allyNames}
            heroMap={relatedHeroMap}
            kind="ally"
            edgeTint
            monogramTiles
            onPressHero={(h) =>
              router.push(`/character/${h.id}?name=${encodeURIComponent(h.name)}`)
            }
          />
        ) : null}
        {teammateNames.length ? (
          <RelatedHeroStrip
            label="Teammates"
            names={teammateNames}
            heroMap={relatedHeroMap}
            kind="teammate"
            edgeTint
            monogramTiles
            onPressHero={(h) =>
              router.push(`/character/${h.id}?name=${encodeURIComponent(h.name)}`)
            }
          />
        ) : null}
        <View style={styles.mSocialWeb}>
          <SocialWebPreview
            heroId={id}
            accent={theme.accent}
            onExplore={() => router.push(`/social-web/${id}` as Parameters<typeof router.push>[0])}
          />
        </View>
      </View>
    </Reveal>
  ) : null;
}

const styles = StyleSheet.create({
  // Matches the SOCIAL WEB preview header (Nunito_800ExtraBold, tracked, muted).
  chipGroupLabel: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 11,
    color: PAPER_TEXT.faint,
    textTransform: 'uppercase' as const,
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  affGroup: { marginTop: 16 },
  affChip: {
    backgroundColor: COLORS.navy + '0d',
    borderWidth: 1,
    borderColor: COLORS.navy + '1f',
    borderRadius: 20,
    paddingVertical: 5,
    paddingHorizontal: 11,
  },
  affChipText: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 12,
    color: COLORS.navy,
  },
  // Team-linked affiliation chip — a warm tint + pointer to signal it's a doorway
  // into the team roster (/team/[id]); plain affiliations stay flat text chips.
  affChipLink: {
    backgroundColor: 'rgba(231,115,51,0.10)',
    borderColor: 'rgba(231,115,51,0.30)',
    cursor: 'pointer',
    transition: 'background-color 150ms ease, border-color 150ms ease',
  } as object,
  affChipLinkHover: {
    backgroundColor: 'rgba(231,115,51,0.18)',
    borderColor: 'rgba(231,115,51,0.5)',
  } as object,
  affChipLinkText: { color: '#9a4a1f' } as object,
  mSocialWeb: { paddingHorizontal: 20, paddingTop: 8 },
});
