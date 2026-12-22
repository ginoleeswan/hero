import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { COLORS, ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import type { ProfilePageModel } from './types';

// The fan-tier chip and the progress bar to the next tier — identical in the
// mobile identity block and the desktop profile card.
export function TierPill({ tier }: Pick<ProfilePageModel, 'tier'>) {
  return (
    <View style={styles.tierPill}>
      <Ionicons name={tier.icon} size={12} color={COLORS.orange} />
      <Text style={styles.tierText}>{tier.name}</Text>
    </View>
  );
}

export function TierProgress({ tierProg }: Pick<ProfilePageModel, 'tierProg'>) {
  if (!tierProg.next) return null;
  return (
    <View style={styles.tierProg}>
      <View style={styles.tierProgTrack}>
        <View style={[styles.tierProgFill, { width: `${Math.round(tierProg.pct * 100)}%` }]} />
      </View>
      <Text style={styles.tierProgText}>
        {tierProg.remaining} to {tierProg.next}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tierPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 4,
    backgroundColor: '#fff2e8',
    borderWidth: 1,
    borderColor: '#fbdcc4',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 6,
    marginBottom: 8,
  },
  tierText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: ORANGE_INK,
  } as object,
  tierProg: { alignSelf: 'stretch', alignItems: 'center', marginTop: 14 },
  tierProgTrack: {
    width: '100%',
    height: 5,
    borderRadius: 3,
    backgroundColor: '#eaddcb',
    overflow: 'hidden',
  },
  tierProgFill: { height: 5, borderRadius: 3, backgroundColor: COLORS.orange } as object,
  tierProgText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: PAPER_TEXT.faint,
    marginTop: 5,
  } as object,
});
