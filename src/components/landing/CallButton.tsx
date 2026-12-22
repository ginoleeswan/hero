// The two sizes of "go on, then" on the landing page: the one thing to do, and the other.
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { Text } from '../ui/Text';

export function CallButton({
  label,
  onPress,
  quiet = false,
  role = 'link',
  tight = false,
  icon,
}: {
  label: string;
  onPress: () => void;
  quiet?: boolean;
  role?: 'link' | 'button';
  /** Two of them on the smallest of phones. */
  tight?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
}) {
  return (
    <Pressable
      role={role}
      onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.button,
        quiet && styles.quiet,
        tight && styles.tight,
        hovered && (quiet ? styles.quietOver : styles.over),
        pressed && styles.pressed,
      ]}
    >
      {icon ? (
        <Ionicons name={icon} size={17} color={quiet ? COLORS.beige : COLORS.deepNavy} />
      ) : null}
      <Text style={[styles.text, quiet && styles.light]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 26,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.orange,
  },
  over: { backgroundColor: '#f08a4b' },
  quiet: { backgroundColor: 'rgba(245,235,220,0.16)' },
  quietOver: { backgroundColor: 'rgba(245,235,220,0.26)' },
  tight: { paddingHorizontal: 18 },
  pressed: { transform: [{ scale: 0.97 }] },
  text: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: COLORS.deepNavy },
  light: { color: COLORS.beige },
});
