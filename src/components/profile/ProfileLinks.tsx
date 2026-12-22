// The small print at the end of a profile, signed in or not.
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PAPER_TEXT } from '../../constants/colors';
import { openKofi } from '../../lib/support/kofi';
import { Text } from '../ui/Text';

type Look = { pressed: boolean; hovered?: boolean };

export function ProfileLinks() {
  const router = useRouter();
  return (
    // Settings is here because it is the only way a signed-out reader reaches the privacy
    // policy and terms. App Review never signs up, so without it they find no policy
    // anywhere (guideline 5.1.1).
    <View style={styles.small}>
      <Pressable
        onPress={() => router.push('/settings')}
        role="link"
        style={({ pressed, hovered }: Look) => [styles.press, (pressed || hovered) && styles.dim]}
      >
        <Text style={styles.link}>Settings, privacy and terms</Text>
      </Pressable>
      <Pressable
        onPress={() => void openKofi()}
        role="link"
        style={({ pressed, hovered }: Look) => [styles.press, (pressed || hovered) && styles.dim]}
      >
        <Text style={styles.link}>Support us on Ko-fi</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  small: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 22,
  },
  press: { minHeight: 44, justifyContent: 'center' },
  dim: { opacity: 0.7 },
  link: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: PAPER_TEXT.primary },
});
