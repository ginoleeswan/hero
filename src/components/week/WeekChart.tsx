// The chart itself: a sheet of paper with a slot for every game of the last
// seven days. Days run down it on a phone and across it on anything wider, with
// today at the end your eye goes to: the top, or the right.
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, ORANGE_INK, PAPER_TEXT } from '../../constants/colors';
import { clueStickerUrl } from '../../lib/game/packets';
import { GAMES, type Game, type WeekDay } from '../../lib/week/week';
import { Text } from '../ui/Text';
import { SLAP_MS } from '../game/packet/slap';
import { WeekSlot } from './WeekSlot';

const GAME_NAME: Record<Game, string> = {
  packet: 'Guess the Hero',
  battle: 'Team battle',
  debate: 'Debate',
};
const GAME_SHORT: Record<Game, string> = { packet: 'Hero', battle: 'Battle', debate: 'Debate' };

const FIRST_MS = 480;
const EACH_MS = 200;

/** The sheet gives a little under the first sticker to land. */
const THUD = {
  '0%': { transform: [{ translateY: 0 }, { scale: 1 }] },
  '35%': { transform: [{ translateY: 3 }, { scale: 0.996 }] },
  '100%': { transform: [{ translateY: 0 }, { scale: 1 }] },
};

function DayName({ day, wide }: { day: WeekDay; wide: boolean }) {
  return (
    <View style={wide ? styles.dayWide : styles.dayTall}>
      <Text style={[styles.dayName, wide && styles.dayNameWide, day.today && styles.dayToday]}>
        {wide ? day.name : day.short}
      </Text>
      {day.today ? null : <Text style={styles.date}>{day.day}</Text>}
      {day.full ? (
        <Image
          source={{ uri: clueStickerUrl('trophy', wide ? 46 : 30) }}
          style={wide ? styles.trophyWide : styles.trophy}
          contentFit="contain"
          accessibilityLabel="All three played"
        />
      ) : null}
    </View>
  );
}

export function WeekChart({
  week,
  fresh,
  wide,
  slotHeight,
}: {
  week: WeekDay[];
  /** `date:game` of slots that have not been seen filling in, in the order they do. */
  fresh: string[];
  wide: boolean;
  slotHeight: number;
}) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const days = wide ? [...week].reverse() : week;
  const thud =
    fresh.length === 0 || reduced
      ? null
      : ({
          animationName: THUD,
          animationDuration: 280,
          animationDelay: FIRST_MS + SLAP_MS / 2,
          animationTimingFunction: cubicBezier(0.3, 0, 0.3, 1),
        } as object as StyleProp<ViewStyle>);

  return (
    <Animated.View style={[styles.sheet, wide ? styles.sheetWide : styles.sheetTall, thud]}>
      <View style={wide ? styles.gamesWide : styles.gamesTall} aria-hidden>
        {GAMES.map((g) => (
          <View
            key={g}
            style={
              wide
                ? {
                    height: slotHeight + SLOT_FOOT,
                    justifyContent: 'center',
                    paddingBottom: SLOT_FOOT,
                  }
                : styles.gameTall
            }
          >
            <Text style={[styles.game, !wide && styles.gameCentred]}>
              {wide ? GAME_NAME[g] : GAME_SHORT[g]}
            </Text>
          </View>
        ))}
      </View>
      <View style={wide ? styles.daysWide : null}>
        {days.map((day, d) => (
          <View
            key={day.date}
            style={[
              wide ? styles.column : styles.row,
              d > 0 &&
                !day.today &&
                !(days[d - 1].today && !wide) &&
                (wide ? styles.ruleWide : styles.rule),
              day.today && styles.today,
            ]}
          >
            <DayName day={day} wide={wide} />
            {GAMES.map((game, g) => {
              const slot = day.slots.find((s) => s.game === game);
              const landing = fresh.indexOf(`${day.date}:${game}`);
              return (
                <View key={game} style={wide ? { height: slotHeight + SLOT_FOOT } : styles.cell}>
                  {slot ? (
                    <WeekSlot
                      // A slot that has just been filled is a new sticker, so it lands.
                      key={slot.done ? 'done' : 'open'}
                      slot={slot}
                      today={day.today}
                      height={slotHeight}
                      tilt={((d * 31 + g * 17) % 9) - 4}
                      delay={landing < 0 ? null : FIRST_MS + landing * EACH_MS}
                      onPress={() => router.push(slot.href as Parameters<typeof router.push>[0])}
                    />
                  ) : null}
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

/** The line under a sticker, and the space after it. */
const SLOT_FOOT = 40;
const LABELS = 52;

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: COLORS.beige,
    borderRadius: 24,
    borderCurve: 'continuous',
    boxShadow: '0 28px 60px rgba(0,0,0,0.38), 0 2px 0 rgba(255,255,255,0.7) inset',
  },
  sheetWide: { flexDirection: 'row', paddingVertical: 14, paddingHorizontal: 14 },
  sheetTall: { padding: 8, paddingTop: 0 },
  gamesWide: { width: 104, paddingTop: 72, paddingLeft: 14 },
  gamesTall: { flexDirection: 'row', height: 40, alignItems: 'center', paddingLeft: LABELS },
  gameTall: { flex: 1 },
  game: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: PAPER_TEXT.muted,
  },
  gameCentred: { textAlign: 'center' },
  daysWide: { flex: 1, flexDirection: 'row' },
  column: { flex: 1, paddingHorizontal: 9, paddingTop: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  cell: { flex: 1, paddingHorizontal: 5 },
  rule: { borderTopWidth: 1, borderTopColor: 'rgba(41,60,67,0.1)' },
  ruleWide: { borderLeftWidth: 1, borderLeftColor: 'rgba(41,60,67,0.1)' },
  today: {
    borderRadius: 16,
    borderCurve: 'continuous',
    backgroundColor: '#fffaf1',
    boxShadow: '0 6px 20px rgba(41,60,67,0.14)',
  },
  dayWide: { height: 58, alignItems: 'center' },
  dayTall: { width: LABELS, alignItems: 'center' },
  dayName: { fontFamily: 'Flame-Regular', fontSize: 15, lineHeight: 20, color: PAPER_TEXT.primary },
  dayNameWide: { fontSize: 18, lineHeight: 24 },
  dayToday: { color: ORANGE_INK },
  date: { fontFamily: 'Nunito_700Bold', fontSize: 11, lineHeight: 16, color: PAPER_TEXT.muted },
  trophy: { width: 30, height: 30, marginTop: 4, transform: [{ rotate: '-6deg' }] },
  trophyWide: {
    // Pinned over the edge of the sheet, clear of the day's name.
    position: 'absolute',
    top: -56,
    width: 46,
    height: 46,
    transform: [{ rotate: '-7deg' }],
  },
});
