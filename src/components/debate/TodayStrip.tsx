// Today's three games, as the week's chart shows them: printed in faint ink
// until they are played, and a sticker once they are.
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ORANGE_INK, PAPER_TEXT } from '../../constants/colors';
import { GAMES, type Game, type WeekDay } from '../../lib/week/week';
import { PaperCard } from '../ui/PaperCard';
import { Text } from '../ui/Text';
import { WeekSlot } from '../week/WeekSlot';

const NAME: Record<Game, string> = {
  packet: 'Guess the Hero',
  battle: 'Team battle',
  debate: 'Debate',
};
const TILT = [-3, 2, 4];

export function TodayStrip({
  day,
  fresh,
  streak,
  wide,
  onDebate,
  style,
}: {
  /** Null while it is being read from the device. */
  day: WeekDay | null;
  fresh: string[];
  streak: number;
  wide: boolean;
  /** The debate is on this page already. */
  onDebate: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const router = useRouter();
  const height = wide ? 132 : 96;
  const go = (path: string) => router.push(path as Parameters<typeof router.push>[0]);
  return (
    <PaperCard style={[styles.card, wide && styles.cardWide, style]}>
      <View style={styles.head}>
        <Text role="heading" aria-level={2} style={[styles.title, wide && styles.titleWide]}>
          {day?.full ? 'All three done' : 'Today’s three'}
        </Text>
        <Pressable
          onPress={() => go('/notifications')}
          role="link"
          style={({ pressed }) => [styles.more, pressed && styles.pressed]}
        >
          <Text style={styles.moreText}>{streak > 1 ? `${streak}-day streak` : 'Your week'}</Text>
          <Ionicons name="chevron-forward" size={14} color={ORANGE_INK} />
        </Pressable>
      </View>
      <View style={styles.row}>
        {GAMES.map((game, i) => {
          const slot = day?.slots.find((s) => s.game === game);
          const landing = day ? fresh.indexOf(`${day.date}:${game}`) : -1;
          return (
            <View key={game} style={[styles.slot, { minHeight: height + 66 }]}>
              <Text style={styles.game} numberOfLines={1}>
                {wide ? NAME[game] : NAME[game].replace('Guess the ', '').replace('Team b', 'B')}
              </Text>
              {slot ? (
                <WeekSlot
                  key={slot.done ? 'done' : 'open'}
                  slot={slot}
                  today
                  height={height}
                  tilt={TILT[i]}
                  delay={landing < 0 ? null : 200 + landing * 200}
                  onPress={() => (game === 'debate' && !slot.done ? onDebate() : go(slot.href))}
                />
              ) : null}
            </View>
          );
        })}
      </View>
    </PaperCard>
  );
}

const styles = StyleSheet.create({
  card: { paddingTop: 16, paddingBottom: 12, paddingHorizontal: 12 },
  cardWide: { paddingTop: 24, paddingBottom: 20, paddingHorizontal: 28 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    marginBottom: 14,
  },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 30,
    color: PAPER_TEXT.primary,
  },
  titleWide: { fontSize: 30, lineHeight: 38 },
  more: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  moreText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: ORANGE_INK },
  pressed: { opacity: 0.6 },
  row: { flexDirection: 'row' },
  slot: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  game: {
    marginBottom: 8,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13,
    lineHeight: 18,
    color: PAPER_TEXT.muted,
  },
});
