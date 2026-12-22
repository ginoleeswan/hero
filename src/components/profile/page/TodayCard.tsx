// The one thing to do next, and the days you have kept going: the reason to come back.
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import Svg, { Defs, Rect } from 'react-native-svg';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { useToday, type Today } from '../../../hooks/useToday';
import { vsOrder } from '../../../lib/debate/vs';
import { PACKET_ASPECT } from '../../../lib/game/packetLayout';
import { heroStickerUrl } from '../../../lib/game/packets';
import type { Day } from '../../../lib/profile/today';
import { Lamp } from '../../debate/StageLight';
import { MiniPacket } from '../../game/packet/MiniPacket';
import { slapStyle } from '../../game/packet/slap';
import { AMBER, SheetButton } from '../../ui/SheetParts';
import { Text } from '../../ui/Text';
import { VsClash } from '../../vs/VsClash';

const isWeb = Platform.OS === 'web';
const PAD = 22;
/** How wide the packet is. */
const ART = 104;
const DISC = 30;
const FIRST = 300;
const EACH = 70;
const LANDS = {
  from: { opacity: 0, transform: [{ scale: 0.3 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};
const RUNS = {
  from: { transform: [{ scaleX: 0 }] },
  to: { transform: [{ scaleX: 1 }] },
};
const plays = (animationName: object, ms: number, delay: number, timing: object) =>
  ({
    animationName,
    animationDuration: ms,
    animationDelay: delay,
    animationTimingFunction: timing,
    animationFillMode: 'backwards',
  }) as object;

/** Seven days, and a line through the ones in a row. */
function Week({ days, still }: { days: Day[]; still: boolean }) {
  const kept = days.filter((d) => d.done).length;
  return (
    <View
      style={styles.week}
      role="img"
      accessibilityLabel={`Your week: ${kept} of the last seven days${days[6]?.done ? ', today included' : ''}`}
    >
      {/* All of the line first, so that it is under every one of them. */}
      <View style={styles.path} aria-hidden>
        {days.map((day, i) => (
          <View key={day.date} style={styles.day}>
            {day.done && days[i - 1]?.done ? (
              <Animated.View
                style={[
                  styles.join,
                  still
                    ? null
                    : plays(RUNS, 180, FIRST + i * EACH - 40, cubicBezier(0.4, 0, 0.6, 1)),
                ]}
              />
            ) : null}
          </View>
        ))}
      </View>
      {days.map((day, i) => {
        const at = FIRST + i * EACH;
        return (
          <View key={day.date} style={styles.day}>
            <Animated.View
              style={[
                styles.disc,
                day.done ? styles.done : day.today ? styles.due : null,
                still || !day.done ? null : plays(LANDS, 420, at, cubicBezier(0.3, 1.6, 0.5, 1)),
              ]}
            >
              {day.done ? <Ionicons name="checkmark" size={17} color={COLORS.deepNavy} /> : null}
            </Animated.View>
            <Text style={[styles.letter, day.today && styles.now]}>{day.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

/** Whatever today is about, sticking a little way out of the card. */
function Art({ today: { plan, days, hero, named }, still }: { today: Today; still: boolean }) {
  if (plan.art === 'fight') return <VsClash order={vsOrder({}, days[6].date)} width={ART + 28} />;
  const won = plan.art === 'won' && named && hero;
  return (
    <Animated.View style={still ? null : slapStyle(160)}>
      <View style={[styles.lean, isWeb && styles.shadow]}>
        {won ? (
          <Image
            source={{ uri: heroStickerUrl(hero.id, ART + 28) }}
            style={styles.sticker}
            contentFit="contain"
            accessibilityLabel={`Today’s sticker: ${hero.name}`}
          />
        ) : (
          <MiniPacket hero={hero} height={ART / PACKET_ASPECT} />
        )}
      </View>
    </Animated.View>
  );
}

export function TodayCard() {
  const today = useToday();
  const router = useRouter();
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  // Its own height, so that nothing under it moves when it is known.
  if (!today) return <View onLayout={onLayout} style={[styles.card, styles.waiting]} />;
  const { plan, days } = today;
  const { go } = plan;
  const at = { x: width - PAD - ART / 2, y: 70, rx: 210, ry: 170 };
  return (
    <View onLayout={onLayout} style={styles.card}>
      {width > 0 ? (
        <View style={styles.light}>
          <Svg width={width} height={at.y + at.ry}>
            <Defs>
              <Lamp id="today-lamp" colours={AMBER} at={at} />
            </Defs>
            <Rect width={width} height={at.y + at.ry} fill="url(#today-lamp)" />
          </Svg>
        </View>
      ) : null}
      <View style={styles.top}>
        <View style={styles.words}>
          <Text role="heading" aria-level={2} style={styles.title}>
            {plan.title}
          </Text>
          <Text style={styles.line}>{plan.line}</Text>
        </View>
        <View style={styles.art}>
          <Art key={plan.art} today={today} still={still} />
        </View>
      </View>
      <Pressable
        onPress={() => router.push('/notifications')}
        role="link"
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) =>
          pressed || hovered ? styles.dim : null
        }
      >
        <Week days={days} still={still} />
      </Pressable>
      <SheetButton
        label={go?.label ?? 'See your week'}
        kind={go ? 'main' : 'quiet'}
        role="link"
        wide
        onPress={() => router.push(go?.path ?? '/notifications')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 20,
    padding: PAD,
    marginTop: 10,
    marginBottom: 48,
    borderRadius: 24,
    borderCurve: 'continuous',
    backgroundColor: '#0e2029',
  },
  waiting: { height: 292 },
  light: { ...StyleSheet.absoluteFill, borderRadius: 24, overflow: 'hidden', opacity: 0.85 },
  top: { minHeight: 124, flexDirection: 'row', alignItems: 'center', gap: 16 },
  words: { flex: 1, minWidth: 0 },
  // The row is as tall as the words are. What is beside them may be taller than that.
  art: { width: ART, height: 124, alignItems: 'center', justifyContent: 'flex-end' },
  lean: { transform: [{ rotate: '5deg' }] },
  shadow: { filter: 'drop-shadow(0 10px 16px rgba(4,12,16,0.5))' } as object,
  sticker: { width: ART + 28, height: ART + 28 },
  title: { fontFamily: 'Flame-Regular', fontSize: 30, lineHeight: 38, color: INK_TEXT.primary },
  line: {
    marginTop: 6,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 23,
    color: INK_TEXT.muted,
  },
  dim: { opacity: 0.75 },
  week: { flexDirection: 'row' },
  path: { ...StyleSheet.absoluteFill, flexDirection: 'row' },
  day: { flex: 1, alignItems: 'center', gap: 6 },
  // From the middle of the day before to the middle of this one.
  join: {
    position: 'absolute',
    top: DISC / 2 - 3,
    left: '-50%',
    width: '100%',
    height: 6,
    backgroundColor: COLORS.orange,
    transformOrigin: 'left',
  },
  disc: {
    width: DISC,
    height: DISC,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(245,235,220,0.13)',
  },
  done: { backgroundColor: COLORS.orange },
  due: { backgroundColor: 'transparent', borderWidth: 2, borderColor: COLORS.orange },
  letter: { fontFamily: 'Nunito_700Bold', fontSize: 12, lineHeight: 16, color: INK_TEXT.muted },
  now: { fontFamily: 'Nunito_800ExtraBold', color: INK_TEXT.primary },
});
