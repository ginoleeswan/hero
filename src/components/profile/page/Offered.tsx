// For somebody who has not saved anybody: people they will know, to save with one tap.
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import type { ProfilePageModel } from '../../../hooks/useProfilePage';
import { PortraitPanel } from './PortraitPanel';
import { Section } from './Section';

const GAP = 8;
const ROWS = 3;

export function Offered({
  page,
  wide,
  room,
}: {
  page: ProfilePageModel;
  wide: boolean;
  room: number;
}) {
  const { offered, favourites, toggleSaved } = page;
  if (offered.length === 0) return null;
  const across = wide ? 4 : 3;
  return (
    <Section title="Who do you love?" line="Tap anybody to save them to your characters.">
      <View style={styles.grid}>
        {offered.slice(0, across * ROWS).map((star) => {
          const saved = favourites.some((h) => h.id === star.id);
          return (
            <PortraitPanel
              key={star.id}
              hero={star}
              width={Math.floor((room - GAP * (across - 1)) / across)}
              height={wide ? 226 : 158}
              role="button"
              label={saved ? `${star.name}, saved` : `Save ${star.name}`}
              onPress={() => toggleSaved(star)}
              corner={
                <View style={[styles.heart, saved && styles.kept]}>
                  <Ionicons
                    name={saved ? 'heart' : 'heart-outline'}
                    size={18}
                    color={saved ? COLORS.deepNavy : INK_TEXT.primary}
                  />
                </View>
              }
            />
          );
        })}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  heart: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11,24,32,0.5)',
  },
  kept: { backgroundColor: COLORS.orange },
});
