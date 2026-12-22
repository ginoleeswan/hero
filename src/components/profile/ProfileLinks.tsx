// Where else a profile leads, signed in or not: two places to go next, and the small
// print.
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { PAPER_TEXT } from '../../constants/colors';
import { clueStickerUrl } from '../../lib/game/packets';
import { openKofi } from '../../lib/support/kofi';
import { PaperCard } from '../ui/PaperCard';
import { Text } from '../ui/Text';

const isWeb = Platform.OS === 'web';
type Look = { pressed: boolean; hovered?: boolean };

const PLACES = [
  { label: 'Guess the Hero', line: 'A new one every day', path: '/play', art: 'detective' },
  { label: 'Your week', line: 'Everything you did', path: '/notifications', art: 'comet' },
] as const;
const STICKER = 72;

export function ProfileLinks() {
  const router = useRouter();
  return (
    <View>
      <View style={styles.places}>
        {PLACES.map((place) => (
          <Pressable
            key={place.path}
            onPress={() => router.push(place.path)}
            role="link"
            accessibilityLabel={place.label}
            style={({ pressed }) => [styles.place, pressed && styles.pressed]}
          >
            {({ hovered }: Look) => (
              <PaperCard style={styles.card}>
                <Image
                  source={{ uri: clueStickerUrl(place.art, STICKER) }}
                  style={[styles.sticker, isWeb && styles.shadow, hovered && styles.lifted]}
                  contentFit="contain"
                  accessible={false}
                />
                <Text style={styles.label}>{place.label}</Text>
                <Text style={styles.line}>{place.line}</Text>
              </PaperCard>
            )}
          </Pressable>
        ))}
      </View>
      {/* Settings is here because it is the only way a signed-out reader reaches the
          privacy policy and terms. App Review never signs up, so without it they find no
          policy anywhere (guideline 5.1.1). */}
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
    </View>
  );
}

const styles = StyleSheet.create({
  places: { flexDirection: 'row', gap: 10 },
  place: { flex: 1, minWidth: 0 },
  pressed: { transform: [{ scale: 0.97 }] },
  card: { flex: 1, padding: 16, paddingTop: 14 },
  sticker: {
    width: STICKER,
    height: STICKER,
    marginLeft: -4,
    marginBottom: 12,
    transform: [{ rotate: '-5deg' }],
    transitionProperty: 'transform',
    transitionDuration: '320ms',
    transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  } as object,
  lifted: { transform: [{ rotate: '3deg' }, { scale: 1.08 }] },
  shadow: {
    filter: 'drop-shadow(0 1px 1px rgba(20,34,40,0.28)) drop-shadow(0 4px 6px rgba(20,34,40,0.2))',
  } as object,
  label: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 24, color: PAPER_TEXT.primary },
  line: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 19, color: PAPER_TEXT.muted },
  small: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 22,
    marginTop: 14,
  },
  press: { minHeight: 44, justifyContent: 'center' },
  dim: { opacity: 0.7 },
  link: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: PAPER_TEXT.primary },
});
