// What a signed-out profile says under its sticker cover, on every platform.
import { StyleSheet, Pressable, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { COLORS, PAPER_TEXT } from '../../constants/colors';
import { useCoverStickers } from '../../hooks/useCoverStickers';
import { loginHref } from '../../lib/loginRedirect';
import { BALANCED } from '../game/packet/Rise';
import { Text } from '../ui/Text';
import { ProfileLinks } from './ProfileLinks';

export function GuestSheet() {
  const router = useRouter();
  const pathname = usePathname();
  const { cover } = useCoverStickers();
  const count = cover?.total ?? 0;
  const title = !cover
    ? ' '
    : count === 0
      ? 'Make it yours'
      : `${count} ${count === 1 ? 'sticker' : 'stickers'} so far`;
  const line = !cover
    ? ' '
    : count === 0
      ? 'Name the hero in a packet and their sticker goes up here.'
      : 'Drag them wherever you like. They stay on this device.';

  return (
    <View style={styles.sheet}>
      <Text role="heading" aria-level={1} style={styles.title}>
        {title}
      </Text>
      <Text style={styles.line}>{line}</Text>
      <Pressable
        onPress={() => router.push(loginHref(pathname))}
        role="link"
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Text style={styles.buttonText}>Sign in or create account</Text>
      </Pressable>
      <Text style={styles.hint}>
        Free. An account keeps the characters you save, your takes, and your name and photo.
      </Text>
      <ProfileLinks style={styles.links} />
      <Text style={styles.disclaimer}>
        Unofficial fan app. Not affiliated with or endorsed by Marvel Entertainment, DC Comics, or
        any other publisher.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 34,
    paddingBottom: 20,
  },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: COLORS.navy,
    textAlign: 'center',
  },
  line: {
    marginTop: 6,
    fontFamily: 'Nunito_400Regular',
    fontSize: 15,
    lineHeight: 23,
    color: PAPER_TEXT.primary,
    textAlign: 'center',
    ...BALANCED,
  },
  button: {
    marginTop: 24,
    width: '100%',
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.orange,
  },
  pressed: { transform: [{ scale: 0.98 }] },
  buttonText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: COLORS.deepNavy },
  hint: {
    marginTop: 12,
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    lineHeight: 19,
    color: PAPER_TEXT.muted,
    textAlign: 'center',
    ...BALANCED,
  },
  links: { marginTop: 28, width: '100%' },
  disclaimer: {
    marginTop: 22,
    fontFamily: 'Nunito_400Regular',
    fontSize: 11,
    lineHeight: 17,
    color: PAPER_TEXT.muted,
    textAlign: 'center',
    ...BALANCED,
  },
});
