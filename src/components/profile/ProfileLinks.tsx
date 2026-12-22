// Where else a profile leads, signed in or not.
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, PAPER_TEXT } from '../../constants/colors';
import { openKofi } from '../../lib/support/kofi';
import { PaperCard } from '../ui/PaperCard';
import { Text } from '../ui/Text';

/**
 * Settings is here because it is the only way a signed-out reader reaches the
 * privacy policy and terms. App Review never signs up, so without it they find
 * no policy anywhere (guideline 5.1.1).
 */
const LINKS = [
  { label: 'Your week', path: '/notifications' },
  { label: 'Sticker album', path: '/album' },
  { label: 'Settings, privacy and terms', path: '/settings' },
] as const;

function Row({ label, onPress, first }: { label: string; onPress: () => void; first?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      role="link"
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.row,
        !first && styles.rule,
        (pressed || hovered) && styles.over,
      ]}
    >
      <Text style={styles.label}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={PAPER_TEXT.faint} />
    </Pressable>
  );
}

export function ProfileLinks({ style }: { style?: StyleProp<ViewStyle> }) {
  const router = useRouter();
  return (
    <PaperCard style={[styles.card, style]}>
      {LINKS.map((link, i) => (
        <Row
          key={link.path}
          label={link.label}
          first={i === 0}
          onPress={() => router.push(link.path)}
        />
      ))}
      <Row label="Support Mythique on Ko-fi" onPress={() => void openKofi()} />
    </PaperCard>
  );
}

const styles = StyleSheet.create({
  card: { padding: 0 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    paddingHorizontal: 18,
  },
  rule: { borderTopWidth: 1, borderTopColor: 'rgba(41,60,67,0.08)' },
  over: { backgroundColor: 'rgba(41,60,67,0.04)' },
  label: { fontFamily: 'Nunito_700Bold', fontSize: 15, color: COLORS.navy },
});
