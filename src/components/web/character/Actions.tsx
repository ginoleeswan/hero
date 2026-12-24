// What there is to do about somebody: put them in a fight, keep them, send them to somebody.
// Anybody can press all of it. Keeping one is for when you are signed in, so it goes there first.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../../constants/colors';
import { loginHref } from '../../../lib/loginRedirect';
import { characterShareLine, shareLink } from '../../../lib/share';
import { CallButton } from '../../landing/CallButton';
import { Text } from '../../ui/Text';
import { HeartPop } from '../HeartPop';
import type { CharacterPageModel } from './types';

const SAID_MS = 1800;

export function Back({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      role="button"
      accessibilityLabel="Back"
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [styles.round, styles.back, pressed && styles.pressed]}
    >
      <Ionicons name="arrow-back" size={19} color={COLORS.beige} />
    </Pressable>
  );
}

export function Actions({
  id,
  stats,
  details,
  canFight,
  router,
  user,
  favourited,
  favLoading,
  toggleFavourite,
}: Pick<
  CharacterPageModel,
  | 'id'
  | 'stats'
  | 'details'
  | 'canFight'
  | 'router'
  | 'user'
  | 'favourited'
  | 'favLoading'
  | 'toggleFavourite'
>) {
  const pathname = usePathname();
  const [copied, setCopied] = useState(false);
  const go = (path: string) => router.push(path as Parameters<typeof router.push>[0]);
  const { name } = stats;

  const share = async () => {
    const url = shareLink.character(id);
    const text = characterShareLine(name, stats.biography.publisher);
    try {
      // A phone's own share sheet beats a clipboard. A laptop's does not.
      if (window.matchMedia('(pointer: coarse)').matches && navigator.share) {
        return await navigator.share({ title: name, text, url });
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), SAID_MS);
    } catch {
      // They closed the share sheet.
    }
  };

  return (
    <View style={styles.row}>
      {canFight ? (
        <CallButton
          label="Start a fight"
          onPress={() => go(`/compare/${id}/pick?name=${encodeURIComponent(name)}`)}
        />
      ) : details.hasBiography ? (
        <CallButton label="Read their story" onPress={() => go(`/biography/${id}`)} />
      ) : null}
      <Pressable
        role="button"
        disabled={favLoading}
        accessibilityLabel={favourited ? 'Remove from favourites' : 'Add to favourites'}
        aria-pressed={favourited}
        onPress={() => (user ? toggleFavourite() : router.push(loginHref(pathname)))}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
          styles.round,
          hovered && styles.over,
          pressed && styles.pressed,
        ]}
      >
        <HeartPop favourited={favourited} size={22} />
      </Pressable>
      <Pressable
        role="button"
        accessibilityLabel={`Share ${name}`}
        onPress={() => void share()}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
          styles.round,
          hovered && styles.over,
          pressed && styles.pressed,
        ]}
      >
        <Ionicons name={copied ? 'checkmark' : 'share-outline'} size={21} color={COLORS.beige} />
      </Pressable>
      <Text aria-live="polite" style={styles.said}>
        {copied ? 'Link copied' : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  round: {
    width: 52,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(245,235,220,0.16)',
  },
  over: { backgroundColor: 'rgba(245,235,220,0.26)' },
  pressed: { transform: [{ scale: 0.95 }] },
  /** Under the bar, on whatever they are painted on. */
  back: {
    position: 'absolute',
    zIndex: 2,
    left: 14,
    top: 72,
    width: 42,
    height: 42,
    backgroundColor: 'rgba(11,24,32,0.42)',
  },
  said: { fontFamily: 'Nunito_700Bold', fontSize: 14.5, color: COLORS.beige },
});
