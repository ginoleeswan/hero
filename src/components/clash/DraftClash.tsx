// A battle between two teams somebody built: the same game, with their line-ups.
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS, INK_TEXT, SURFACE } from '../../constants/colors';
import { useDraftClash } from '../../hooks/useDraftClash';
import { useScreenChrome } from '../../hooks/useScreenChrome';
import { parseIds } from '../../lib/parseIds';
import { shareLink } from '../../lib/share';
import { BALANCED } from '../game/packet/Rise';
import { Text } from '../ui/Text';
import { ClashGame } from './ClashGame';

export function DraftClash() {
  const router = useRouter();
  const params = useLocalSearchParams<{ a?: string; b?: string }>();
  const a = parseIds(params.a);
  const b = parseIds(params.b);
  const { loading, squads } = useDraftClash(a, b);
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });

  if (squads) {
    return (
      <ClashGame
        key={`${squads[0].id}|${squads[1].id}`}
        squads={squads}
        link={shareLink.draftClash(a, b)}
        onEdit={() => (router.canGoBack() ? router.back() : router.replace('/compare/pick'))}
      />
    );
  }
  return (
    <View style={styles.page}>
      {loading ? (
        <ActivityIndicator color={COLORS.orange} accessibilityLabel="Loading the teams" />
      ) : (
        <>
          <Text role="heading" aria-level={1} style={styles.title}>
            Two teams, please
          </Text>
          <Text style={styles.body}>
            This link does not have two full sides. Pick up to five for each and send them in.
          </Text>
          <Pressable
            onPress={() => router.replace('/compare/pick')}
            role="button"
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            <Text style={styles.buttonText}>Build the teams</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    minHeight: 520,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: SURFACE.ink,
  },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 38,
    lineHeight: 47,
    color: INK_TEXT.primary,
    textAlign: 'center',
  },
  body: {
    ...BALANCED,
    marginTop: 8,
    maxWidth: 340,
    fontFamily: 'Nunito_700Bold',
    fontSize: 18,
    lineHeight: 24,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
  button: {
    marginTop: 24,
    height: 54,
    paddingHorizontal: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.beige,
  },
  pressed: { transform: [{ scale: 0.96 }] },
  buttonText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 18, color: COLORS.deepNavy },
});
