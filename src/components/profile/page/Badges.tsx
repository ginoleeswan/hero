// The badges, and the one you are nearest to.
import { Pressable, StyleSheet, View } from 'react-native';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import type { ProfilePageModel } from '../../../hooks/useProfilePage';
import { nextBadge } from '../../../lib/profile/page';
import { PaperCard } from '../../ui/PaperCard';
import { Text } from '../../ui/Text';
import { BadgeSticker, BadgeStickers } from '../BadgeStickers';
import { Section } from './Section';

export function Badges({ page }: { page: ProfilePageModel }) {
  const { badges, earned, setBadge } = page;
  const next = nextBadge(badges);
  const { current = 0, target = 1 } = next?.progress ?? {};
  return (
    <Section title="Badges" line={`${earned} of ${badges.length} earned`}>
      {next ? (
        <Pressable
          onPress={() => setBadge(next)}
          role="button"
          accessibilityLabel={`Next badge: ${next.label}. ${current} of ${target}`}
          style={({ pressed }) => (pressed ? styles.pressed : null)}
        >
          <PaperCard style={styles.next}>
            <BadgeSticker badge={{ ...next, earned: true }} size={76} />
            <View style={styles.words}>
              <Text style={styles.small}>Next one</Text>
              <Text style={styles.label} numberOfLines={1}>
                {next.label}
              </Text>
              <View style={styles.track}>
                <View
                  style={[
                    styles.bar,
                    { width: `${Math.min(100, Math.max(4, (current / target) * 100))}%` },
                  ]}
                />
              </View>
              <Text style={styles.small}>
                {Math.min(current, target)} of {target}
              </Text>
            </View>
          </PaperCard>
        </Pressable>
      ) : null}
      <BadgeStickers badges={badges} onSelect={setBadge} />
    </Section>
  );
}

const styles = StyleSheet.create({
  pressed: { transform: [{ scale: 0.98 }] },
  next: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 12 },
  words: { flex: 1, minWidth: 0 },
  small: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: PAPER_TEXT.muted,
  },
  label: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 30, color: PAPER_TEXT.primary },
  track: {
    height: 6,
    marginTop: 6,
    marginBottom: 6,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(41,60,67,0.12)',
  },
  bar: { height: '100%', borderRadius: 999, backgroundColor: COLORS.orange },
});
