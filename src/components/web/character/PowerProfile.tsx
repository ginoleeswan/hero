import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { SkeletonBlock } from '../Skeleton';
import { COLORS, ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import { PowerStatCell } from './PowerStatCell';
import { WebSectionPencil, StatEditList } from './EditAffordances';
import { sectionStyles } from './sectionStyles';
import type { CharacterPageModel } from './types';

export const STAT_CONFIG = [
  { key: 'intelligence', label: 'Intelligence', color: COLORS.blue },
  { key: 'strength', label: 'Strength', color: COLORS.red },
  { key: 'speed', label: 'Speed', color: COLORS.yellow },
  { key: 'durability', label: 'Durability', color: COLORS.green },
  { key: 'power', label: 'Power', color: COLORS.orange },
  { key: 'combat', label: 'Combat', color: COLORS.brown },
];

// Was a local Set; moved to src/lib/characterFacts.ts when the native half
// turned out to be filtering a narrower list and leaking placeholders.

// Catalog median per stat (heroes with non-zero stats, 2026-07-02) — the faint
// tick on each Power Profile bar that makes "94 intelligence" mean something.
const STAT_MEDIANS: Record<string, number> = {
  intelligence: 50,
  strength: 24,
  speed: 30,
  durability: 36,
  power: 30,
  combat: 40,
};

// Power Profile — card grammar, but washed with the character's accent at the
// crown, fading to clean white where the bars live.
export function DesktopPowerProfile({
  theme,
  view,
  isAdmin,
  statsEditing,
  setStatsEditing,
  powerScore,
  statsGenerating,
  router,
  id,
  stats,
  setEditTarget,
  hydrating,
  skeletonOpacity,
  percentile,
}: Pick<
  CharacterPageModel,
  | 'theme'
  | 'view'
  | 'isAdmin'
  | 'statsEditing'
  | 'setStatsEditing'
  | 'powerScore'
  | 'statsGenerating'
  | 'router'
  | 'id'
  | 'stats'
  | 'setEditTarget'
  | 'hydrating'
  | 'skeletonOpacity'
  | 'percentile'
>) {
  return (
    <View
      nativeID="sec-power"
      style={
        [
          styles.powerBand,
          {
            backgroundImage: `linear-gradient(180deg, ${theme.accentWash} 0%, rgba(255,255,255,0) 65%)`,
            borderColor: theme.accent + '33',
          },
        ] as object
      }
    >
      <View style={styles.statCardHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={[sectionStyles.cardTitle, { marginBottom: 0 }]}>Power Profile</Text>
          {view.statsSource === 'ai' ? (
            <View style={styles.aiBadge}>
              <Text style={styles.aiBadgeText}>AI</Text>
            </View>
          ) : null}
          {isAdmin ? (
            <WebSectionPencil
              active={statsEditing}
              onPress={() => setStatsEditing((s) => !s)}
              label="Edit power stats"
            />
          ) : null}
        </View>
        <View style={styles.statHeaderRight}>
          {powerScore !== null || statsGenerating ? (
            <Pressable
              onPress={() =>
                !statsGenerating &&
                router.push(`/compare/${id}/pick?name=${encodeURIComponent(stats.name)}`)
              }
              style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
                [
                  styles.compareBtn,
                  {
                    borderColor: theme.accent + '40',
                    backgroundColor: theme.accent + '0f',
                  },
                  hovered &&
                    !statsGenerating && {
                      backgroundColor: theme.accent + '1f',
                      borderColor: theme.accent + '80',
                    },
                  statsGenerating && { opacity: 0.5 },
                ] as object
              }
            >
              <Ionicons name="git-compare-outline" size={14} color={theme.accent} />
              <Text style={[styles.compareBtnText, { color: theme.accent }] as object}>
                Compare
              </Text>
            </Pressable>
          ) : null}
          {powerScore !== null ? (
            <View
              style={
                [
                  styles.powerScorePill,
                  {
                    backgroundColor: theme.accent + '1a',
                    borderColor: theme.accent + '33',
                  },
                ] as object
              }
            >
              <Text style={[styles.powerScoreValue, { color: theme.accent }]}>{powerScore}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <View
        style={[sectionStyles.cardDivider, { backgroundColor: theme.accent + '22' }] as object}
      />
      {isAdmin && statsEditing ? (
        <StatEditList
          stats={stats}
          onPick={(field, current) => setEditTarget({ field, current })}
        />
      ) : (
        <View style={styles.statBand}>
          {STAT_CONFIG.map(({ key, label, color }, si) => {
            if (statsGenerating || hydrating) {
              return (
                <View key={key} style={styles.bandCell}>
                  <SkeletonBlock
                    opacity={skeletonOpacity}
                    width={42}
                    height={28}
                    borderRadius={5}
                  />
                  <SkeletonBlock
                    opacity={skeletonOpacity}
                    width="70%"
                    height={5}
                    borderRadius={3}
                  />
                  <SkeletonBlock opacity={skeletonOpacity} width={28} height={9} borderRadius={3} />
                </View>
              );
            }
            const raw = parseInt((stats.powerstats as Record<string, string>)[key] ?? '0', 10);
            return (
              <PowerStatCell
                // Cascade: cells sweep in sequence.
                delay={si * 90}
                key={key}
                value={isNaN(raw) ? null : raw}
                label={label}
                color={color}
                median={STAT_MEDIANS[key]}
              />
            );
          })}
        </View>
      )}
      {!statsEditing && !statsGenerating ? (
        <View style={[styles.powerFooter, { borderTopColor: theme.accent + '1f' }] as object}>
          <View style={styles.medianLegend}>
            <View style={styles.medianLegendTick} />
            <Text style={styles.medianLegendText}>catalog median</Text>
          </View>
          {percentile != null && percentile > 0 ? (
            <View
              style={
                [
                  styles.percentileBadge,
                  {
                    backgroundColor: theme.accent + '14',
                    borderColor: theme.accent + '3d',
                  },
                ] as object
              }
            >
              <Ionicons name="flash" size={11} color={theme.accent} />
              <Text style={[styles.percentileBadgeText, { color: theme.accent }] as object}>
                Stronger than {percentile}% of characters
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

// Power Profile — card grammar with the accent crown wash (mobile sheet).
export function MobilePowerProfile({
  theme,
  view,
  isAdmin,
  statsEditing,
  setStatsEditing,
  powerScore,
  statsGenerating,
  router,
  id,
  stats,
  setEditTarget,
  hydrating,
  skeletonOpacity,
  percentile,
}: Pick<
  CharacterPageModel,
  | 'theme'
  | 'view'
  | 'isAdmin'
  | 'statsEditing'
  | 'setStatsEditing'
  | 'powerScore'
  | 'statsGenerating'
  | 'router'
  | 'id'
  | 'stats'
  | 'setEditTarget'
  | 'hydrating'
  | 'skeletonOpacity'
  | 'percentile'
>) {
  return (
    <View style={[sectionStyles.mBlock, styles.mPowerBand] as object}>
      <View style={styles.mStatTitleRow}>
        <Text style={sectionStyles.mSectionTitle}>Power Profile</Text>
        {view.statsSource === 'ai' ? (
          <View style={styles.aiBadge}>
            <Text style={styles.aiBadgeText}>AI</Text>
          </View>
        ) : null}
        {isAdmin ? (
          <WebSectionPencil
            active={statsEditing}
            onPress={() => setStatsEditing((s) => !s)}
            label="Edit power stats"
          />
        ) : null}
      </View>
      <View
        style={[sectionStyles.mSectionDivider, { backgroundColor: theme.accent + '22' }] as object}
      />
      {isAdmin && statsEditing ? (
        <StatEditList
          stats={stats}
          onPick={(field, current) => setEditTarget({ field, current })}
        />
      ) : (
        <View style={styles.mStatRows}>
          {[STAT_CONFIG.slice(0, 3), STAT_CONFIG.slice(3)].map((row, ri) => (
            <View key={ri} style={styles.statBand}>
              {row.map(({ key, label, color }, ci) => {
                if (statsGenerating || hydrating) {
                  return (
                    <View key={key} style={styles.bandCell}>
                      <SkeletonBlock
                        opacity={skeletonOpacity}
                        width={42}
                        height={28}
                        borderRadius={5}
                      />
                      <SkeletonBlock
                        opacity={skeletonOpacity}
                        width="70%"
                        height={5}
                        borderRadius={3}
                      />
                      <SkeletonBlock
                        opacity={skeletonOpacity}
                        width={28}
                        height={9}
                        borderRadius={3}
                      />
                    </View>
                  );
                }
                const raw = parseInt((stats.powerstats as Record<string, string>)[key] ?? '0', 10);
                return (
                  <PowerStatCell
                    delay={(ri * 3 + ci) * 90}
                    key={key}
                    value={isNaN(raw) ? null : raw}
                    label={label}
                    color={color}
                    median={STAT_MEDIANS[key]}
                  />
                );
              })}
            </View>
          ))}
        </View>
      )}
      {percentile != null || powerScore !== null || statsGenerating ? (
        <View style={styles.mStatFooter}>
          {percentile != null && percentile > 0 ? (
            <View
              style={
                [
                  styles.percentileBadge,
                  {
                    backgroundColor: theme.accent + '1a',
                    borderColor: theme.accent + '40',
                  },
                ] as object
              }
            >
              <Ionicons name="flash" size={11} color={theme.accent} />
              <Text style={[styles.percentileBadgeText, { color: theme.accent }] as object}>
                Stronger than {percentile}% of characters
              </Text>
            </View>
          ) : null}
          <View style={styles.mStatFooterRight}>
            {powerScore !== null ? (
              <View
                style={
                  [
                    styles.powerScorePill,
                    {
                      backgroundColor: theme.accent + '1a',
                      borderColor: theme.accent + '33',
                    },
                  ] as object
                }
              >
                <Text style={[styles.powerScoreValue, { color: theme.accent }]}>{powerScore}</Text>
              </View>
            ) : null}
            {powerScore !== null || statsGenerating ? (
              <Pressable
                onPress={() =>
                  !statsGenerating &&
                  router.push(`/compare/${id}/pick?name=${encodeURIComponent(stats.name)}`)
                }
                style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
                  [
                    styles.compareBtn,
                    {
                      borderColor: theme.accent + '40',
                      backgroundColor: theme.accent + '0f',
                    },
                    hovered &&
                      !statsGenerating && {
                        backgroundColor: theme.accent + '1f',
                        borderColor: theme.accent + '80',
                      },
                    statsGenerating && { opacity: 0.5 },
                  ] as object
                }
              >
                <Ionicons name="git-compare-outline" size={14} color={theme.accent} />
                <Text style={[styles.compareBtnText, { color: theme.accent }] as object}>
                  Compare
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Full-width power-stat band — 6 columns, dramatized. Loaded cells render
  // via PowerStatCell; bandCell survives for the loading skeletons.
  statBand: { flexDirection: 'row', alignItems: 'flex-end', gap: 14 },
  bandCell: { flex: 1, alignItems: 'center', gap: 8 },
  // Power stats card header with score pill
  statCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  // Contextual Compare — lives on the stats it acts on, light-themed for the card.
  compareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.orange + '40',
    backgroundColor: COLORS.orange + '0f',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    cursor: 'pointer',
    transition: 'background-color 150ms ease, border-color 150ms ease',
  } as object,
  compareBtnText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    color: ORANGE_INK,
    letterSpacing: 0.2,
  },
  powerScorePill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  powerScoreValue: {
    fontFamily: 'Flame-Regular',
    fontSize: 17,
  },
  aiBadge: {
    backgroundColor: 'rgba(41,60,67,0.08)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  aiBadgeText: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 9,
    color: PAPER_TEXT.faint,
    letterSpacing: 0.5,
    textTransform: 'uppercase' as const,
  },
  // Power Profile — card grammar (white base + shadow) with the character's
  // accent as a crown wash + hairline (dynamic backgroundImage/borderColor).
  powerBand: {
    backgroundColor: 'white',
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    boxShadow: '0 6px 22px rgba(41,60,67,0.06)',
  } as object,
  powerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  medianLegend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  medianLegendTick: {
    width: 2,
    height: 10,
    borderRadius: 1,
    backgroundColor: 'rgba(41,60,67,0.35)',
  },
  medianLegendText: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 11,
    color: PAPER_TEXT.faint,
    letterSpacing: 0.3,
  },
  percentileBadge: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  percentileBadgeText: {
    flexShrink: 1,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
  },
  // Mobile Power Profile — inset white card with the accent crown wash;
  // horizontal padding compensates the margin so content stays flush with
  // sibling mBlock text (12 + 8 = 20).
  // Flat on the sheet like the sections around it — the white inset card read
  // heavy against the otherwise-flat mobile layout.
  mPowerBand: {
    marginTop: 2,
    paddingBottom: 18,
  } as object,
  mStatRows: { gap: 14 },
  mStatTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
  mStatFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    // The percentile copy varies ("Stronger than 84% of characters") — wrap
    // instead of overflowing the viewport (which widened the document and
    // painted an ink band down the whole page's right edge).
    flexWrap: 'wrap',
    gap: 8,
  },
  mStatFooterRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
