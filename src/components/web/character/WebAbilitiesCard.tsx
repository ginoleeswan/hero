import { View, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { SkeletonBlock } from '../Skeleton';
import { PAPER_TEXT, COLORS } from '../../../constants/colors';
import { groupPowers } from '../../../constants/powerIcons';
import type { PowerExplainer } from '../../../lib/db/heroFacts';
import { SignaturePowerTiles, pickSignaturePowers } from '../../character/SignaturePowers';
import { WebSectionPencil, editStyles } from './EditAffordances';
import { sectionStyles } from './sectionStyles';
import type { SkeletonOpacity } from './types';

// ── Web abilities card — categorized power profile (card-styled) ─────────────
function AbilitiesHead({ onEdit }: { onEdit?: () => void }) {
  return (
    <>
      <View style={editStyles.cardHeadRow as object}>
        <Text style={[sectionStyles.cardTitle, { marginBottom: 0 }]}>Abilities</Text>
        {onEdit ? <WebSectionPencil label="Edit powers" onPress={onEdit} /> : null}
      </View>
      <View style={sectionStyles.cardDivider} />
    </>
  );
}

export function WebAbilitiesCard({
  powers,
  loading,
  skeletonOpacity,
  explainers = [],
  accent,
  onEdit,
}: {
  powers: string[] | null;
  loading: boolean;
  skeletonOpacity: SkeletonOpacity;
  explainers?: PowerExplainer[];
  accent: string;
  onEdit?: () => void;
}) {
  // Pristine when empty — the card only appears once a hero has abilities.
  if (!loading && (!powers || powers.length === 0)) return null;

  // Signature tiles headline the decoded powers; the categorized grid below
  // stays complete so groups keep their true shape.
  const hasSignature = pickSignaturePowers(powers, explainers).length > 0;
  const groups = powers ? groupPowers(powers) : [];

  return (
    <View style={sectionStyles.card}>
      {loading && !powers ? (
        <>
          <SkeletonBlock
            opacity={skeletonOpacity}
            width={80}
            height={11}
            style={{ marginBottom: 10 }}
          />
          <View style={{ height: 1, backgroundColor: '#ede5da', marginBottom: 14 }} />
          {[0, 1].map((b) => (
            <View key={b} style={{ marginBottom: 16 }}>
              <SkeletonBlock
                opacity={skeletonOpacity}
                width={96}
                height={11}
                style={{ marginBottom: 12 }}
              />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
                {[100, 132, 88].map((w, i) => (
                  <SkeletonBlock key={i} opacity={skeletonOpacity} width={w} height={16} />
                ))}
              </View>
            </View>
          ))}
        </>
      ) : powers && powers.length > 0 ? (
        <>
          <AbilitiesHead onEdit={onEdit} />
          {hasSignature ? (
            <View style={styles.signatureWrap}>
              <SignaturePowerTiles powers={powers} explainers={explainers} accent={accent} />
            </View>
          ) : null}
          {groups.map((g, gi) => (
            <View
              key={g.category}
              style={[styles.abilityGroup, gi === groups.length - 1 && { marginBottom: 0 }]}
            >
              <View style={styles.abilityGroupHead}>
                <View style={[styles.abilityGroupMarker, { backgroundColor: g.color }]} />
                <Text style={[styles.abilityGroupLabel, { color: g.color }]}>{g.label}</Text>
                <Text style={styles.abilityGroupCount}>{g.items.length}</Text>
              </View>
              <View style={styles.abilityItems}>
                {g.items.map((it, i) => (
                  <View key={`${i}-${it.name}`} style={styles.abilityItem}>
                    <MaterialCommunityIcons
                      name={it.icon as keyof typeof MaterialCommunityIcons.glyphMap}
                      size={15}
                      color={g.color}
                    />
                    <Text style={styles.abilityItemName}>{it.name}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // Abilities — categorized groups
  signatureWrap: { marginBottom: 18 },
  abilityGroup: { marginBottom: 18 },
  abilityGroupHead: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 12 },
  abilityGroupMarker: { width: 16, height: 3, borderRadius: 2 },
  abilityGroupLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  abilityGroupCount: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    color: PAPER_TEXT.faint,
  },
  abilityItems: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 13 },
  abilityItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  abilityItemName: { fontFamily: 'FlameSans-Regular', fontSize: 14, color: COLORS.navy },
});
