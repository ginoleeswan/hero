// The two sizes of "go on, then" on the landing page: the one thing to do, and the other.
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { Text } from '../ui/Text';

export function CallButton({
  label,
  onPress,
  quiet = false,
  paper = false,
  solid = false,
  role = 'link',
  tight = false,
  icon,
}: {
  label: string;
  onPress: () => void;
  quiet?: boolean;
  /** Whether it is on the beige, which only a quiet one has to know. */
  paper?: boolean;
  /** On the beige, where something else on the screen is the one thing to do. */
  solid?: boolean;
  role?: 'link' | 'button';
  /** Two of them on the smallest of phones. */
  tight?: boolean;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
}) {
  const light = solid || (quiet && !paper);
  return (
    <Pressable
      role={role}
      onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.button,
        quiet && (paper ? styles.quietPaper : styles.quiet),
        solid && styles.solid,
        tight && styles.tight,
        hovered && (quiet ? (paper ? styles.quietPaperOver : styles.quietOver) : solid ? styles.solidOver : styles.over), // prettier-ignore
        pressed && styles.pressed,
      ]}
    >
      {icon ? (
        <Ionicons
          aria-hidden
          name={icon}
          size={17}
          color={light ? COLORS.beige : COLORS.deepNavy}
        />
      ) : null}
      <Text style={[styles.text, light && styles.light]} numberOfLines={1}>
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
  quietPaper: { backgroundColor: 'rgba(41,60,67,0.1)' },
  quietPaperOver: { backgroundColor: 'rgba(41,60,67,0.17)' },
  quietOver: { backgroundColor: 'rgba(245,235,220,0.26)' },
  solid: { backgroundColor: COLORS.navy },
  solidOver: { backgroundColor: COLORS.deepNavy },
  tight: { paddingHorizontal: 18 },
  pressed: { transform: [{ scale: 0.97 }] },
  text: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: COLORS.deepNavy },
  light: { color: COLORS.beige },
});
