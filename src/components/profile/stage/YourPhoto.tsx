// You, at the left of the stage: your photo, or your first letter until there is one.
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { COLORS } from '../../../constants/colors';
import type { ProfilePageModel } from '../../../hooks/useProfilePage';
import { FLAME_LINE } from '../../../lib/game/fit';
import { Text } from '../../ui/Text';

const isWeb = Platform.OS === 'web';
const POP = {
  from: { opacity: 0, transform: [{ scale: 0.7 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};

export function YourPhoto({
  page,
  size,
  editing,
  still,
  onPress,
}: {
  page: ProfilePageModel;
  size: number;
  editing: boolean;
  still: boolean;
  onPress: () => void;
}) {
  const { avatar, avatarUploading, name, signedIn } = page;
  const letter = name.trim().slice(0, 1).toUpperCase();
  const font = Math.round(size * 0.46);
  const badge = Math.max(30, Math.round(size * 0.26));
  const inner = { width: size - 6, height: size - 6, borderRadius: 999 };
  return (
    <Animated.View
      style={
        still
          ? null
          : ({
              animationName: POP,
              animationDuration: 620,
              animationDelay: 180,
              animationTimingFunction: cubicBezier(0.3, 1.45, 0.5, 1),
              animationFillMode: 'backwards',
            } as object)
      }
    >
      <Pressable
        onPress={onPress}
        disabled={avatarUploading}
        role="button"
        accessibilityLabel={
          !signedIn ? 'Sign in' : editing ? 'Change your photo' : 'Edit your profile'
        }
        style={({ pressed }) => [
          styles.photo,
          { width: size, height: size },
          !signedIn && styles.empty,
          pressed && styles.pressed,
        ]}
      >
        {avatar ? (
          <Image source={{ uri: avatar }} style={inner} contentFit="cover" accessible={false} />
        ) : (
          <View style={[styles.letter, inner, !signedIn && styles.nobody]}>
            {signedIn || letter ? (
              <Text
                style={[
                  styles.initial,
                  { fontSize: font, lineHeight: Math.ceil(font * FLAME_LINE) },
                  !signedIn && styles.faint,
                ]}
              >
                {letter}
              </Text>
            ) : (
              <Ionicons name="person" size={font} color="rgba(245,235,220,0.5)" />
            )}
          </View>
        )}
        {avatarUploading ? (
          <View style={[styles.busy, inner]}>
            <ActivityIndicator color={COLORS.beige} />
          </View>
        ) : signedIn ? (
          <View style={[styles.badge, { width: badge, height: badge }]}>
            <Ionicons
              name={editing || !avatar ? 'camera' : 'pencil'}
              size={Math.round(badge * 0.48)}
              color={COLORS.deepNavy}
            />
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  photo: {
    padding: 3,
    borderRadius: 999,
    backgroundColor: COLORS.beige,
    ...(isWeb ? ({ boxShadow: '0 10px 30px rgba(6,14,20,0.45)' } as object) : null),
  },
  // Nobody yet: a place for one.
  empty: { backgroundColor: 'rgba(245,235,220,0.28)' },
  pressed: { transform: [{ scale: 0.96 }] },
  letter: { alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.orange },
  nobody: { backgroundColor: COLORS.navy },
  initial: { fontFamily: 'Flame-Regular', color: COLORS.deepNavy },
  faint: { color: COLORS.beige },
  busy: {
    position: 'absolute',
    left: 3,
    top: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11,24,32,0.55)',
  },
  badge: {
    position: 'absolute',
    right: -2,
    bottom: 0,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: COLORS.deepNavy,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.beige,
  },
});
