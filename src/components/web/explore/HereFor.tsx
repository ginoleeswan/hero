// Whoever the post they came from was about. Links lose their path on the way out of some
// apps and end up here instead, and that is who they were coming to see.
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../../constants/colors';
import { Text } from '../../ui/Text';

export const HERE_FOR = 44;

export function HereFor({
  name,
  top,
  onPress,
}: {
  name: string;
  top: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      role="link"
      onPress={onPress}
      style={({ pressed }) => [styles.line, { top }, pressed && styles.pressed]}
    >
      <Text style={styles.text} numberOfLines={1}>
        Looking for {name}?
      </Text>
      <Ionicons name="arrow-forward" size={16} color={COLORS.orange} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: HERE_FOR,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  pressed: { opacity: 0.7 },
  text: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, lineHeight: 21, color: COLORS.beige },
});
