// What a small pop-up is made of: what it asks, one line about it, and one or two things to
// do. All of them are on ink, which is what the stage at the top of a page is.
import type { ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, Rect } from 'react-native-svg';
import { COLORS, INK_TEXT } from '../../constants/colors';
import type { Light } from '../../lib/debate/light';
import { Lamp } from '../debate/StageLight';
import { Text } from './Text';

const isWeb = Platform.OS === 'web';
/** As wide as a sheet can be. It is lit from the middle, so less of it is still the middle. */
const ACROSS = 520;

/** Lamplight. The stage's own is for a whole screen, and this close to it, it glares. */
export const AMBER: Light = ['#f3a869', '#c9672f', '#7a3a20', '#2a2524'];

/** The light behind whatever the sheet is about. `down` is how far down that is. */
export function SheetLight({
  id,
  colours = AMBER,
  down = 110,
}: {
  id: string;
  colours?: Light;
  down?: number;
}) {
  return (
    <View style={styles.light}>
      <Svg width={ACROSS} height={down * 2.8}>
        <Defs>
          <Lamp
            id={id}
            colours={colours}
            at={{ x: ACROSS / 2, y: down, rx: 250, ry: down * 1.7 }}
          />
        </Defs>
        <Rect width={ACROSS} height={down * 2.8} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export function SheetWords({ title, line }: { title?: string; line?: string }) {
  return (
    <View style={styles.words}>
      <Text role="heading" aria-level={2} style={styles.title}>
        {title}
      </Text>
      {line ? <Text style={styles.line}>{line}</Text> : null}
    </View>
  );
}

export const SheetActions = ({ children }: { children: ReactNode }) => (
  <View style={styles.actions}>{children}</View>
);

export function SheetButton({
  label,
  onPress,
  kind = 'main',
  busy = false,
  disabled = false,
  role = 'button',
  wide = false,
}: {
  label?: string;
  onPress: () => void;
  /** The thing to do, the other thing, or something that cannot be undone. */
  kind?: 'main' | 'quiet' | 'danger';
  busy?: boolean;
  disabled?: boolean;
  /** A link, when all it does is go somewhere. */
  role?: 'button' | 'link';
  /** On its own, and not in a row with another. */
  wide?: boolean;
}) {
  const ink = kind === 'main';
  return (
    <Pressable
      onPress={onPress}
      disabled={busy || disabled}
      role={role}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.button,
        !wide && styles.share,
        styles[kind],
        hovered && styles[`${kind}Over`],
        disabled && styles.off,
        pressed && styles.pressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={ink ? COLORS.deepNavy : COLORS.beige} />
      ) : (
        <Text style={[styles.label, ink && styles.labelInk]} numberOfLines={1}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  light: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', opacity: 0.8 },
  words: { alignItems: 'center', gap: 6 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: INK_TEXT.primary,
    textAlign: 'center',
  },
  line: {
    maxWidth: 340,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 24,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 28 },
  button: {
    height: 52,
    paddingHorizontal: 18,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    ...(isWeb
      ? ({ transition: 'background-color 160ms ease, transform 160ms ease' } as object)
      : null),
  },
  share: { flex: 1 },
  main: { backgroundColor: COLORS.orange },
  mainOver: { backgroundColor: '#f08a4b' },
  quiet: { backgroundColor: 'rgba(245,235,220,0.14)' },
  quietOver: { backgroundColor: 'rgba(245,235,220,0.24)' },
  danger: { backgroundColor: COLORS.red },
  dangerOver: { backgroundColor: '#c93d37' },
  off: { opacity: 0.4 },
  pressed: { transform: [{ scale: 0.97 }] },
  label: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, lineHeight: 20, color: COLORS.beige },
  labelInk: { color: COLORS.deepNavy },
});
