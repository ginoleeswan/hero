// The way into the daily packet from Explore: today's actual packet, or once it
// is open, the sticker that came out of it. Shared by both platforms.
import {
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Image } from 'expo-image';
import { COLORS, INK_TEXT, SURFACE } from '../../constants/colors';
import { RADIUS } from '../../constants/tokens';
import { useDailyStreak } from '../../hooks/useDailyStreak';
import { useTodaysPacket } from '../../hooks/useTodaysPacket';
import { heroStickerUrl } from '../../lib/game/packets';
import { dailyBanner } from '../home/homeGeometry';
import { RadialBloom } from '../ui/RadialBloom';
import { Text } from '../ui/Text';
import { MiniPacket } from './packet/MiniPacket';

export function DailyChallengeBanner({
  onPress,
  style,
  tall = false,
}: {
  onPress: () => void;
  /** Override the outer card box (web centres + constrains it to the column). */
  style?: StyleProp<ViewStyle>;
  /** Fills the height it is given, beside the matchup card on wide web. */
  tall?: boolean;
}) {
  const streak = useDailyStreak();
  const { hero, entry } = useTodaysPacket();
  // The same left edge as every other card in the feed, tablet included.
  const { width } = useWindowDimensions();
  const { hMargin } = dailyBanner(width);

  const won = entry?.finish != null;
  const title = entry && hero ? hero.name : 'Who’s inside?';
  const line = entry
    ? won
      ? 'Today’s sticker is in your album.'
      : 'Got away today. A new packet comes tomorrow.'
    : streak > 0
      ? `${streak} day streak. Keep it going.`
      : 'Peel a sticker for a clue, or guess without one.';

  const object =
    entry && hero ? (
      <Image
        source={{ uri: heroStickerUrl(hero.id, 360) }}
        style={[tall ? styles.objectTall : styles.objectRow, !won && styles.away]}
        contentFit="contain"
      />
    ) : (
      <MiniPacket
        hero={hero}
        size={tall ? 360 : 160}
        style={tall ? styles.packetTall : styles.packetRow}
      />
    );

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Play the daily Guess the Hero challenge"
      style={({ pressed }) => [
        styles.card,
        { marginHorizontal: hMargin },
        pressed && styles.pressed,
        style,
      ]}
    >
      <View style={[styles.row, tall && styles.rowTall]}>
        <View style={tall ? styles.glowTall : styles.glowRow} pointerEvents="none">
          <RadialBloom color="#2c6173" size={tall ? 560 : 340} opacity={0.9} />
        </View>
        <View style={tall ? styles.stageTall : styles.stageRow}>
          <View style={styles.stage}>{object}</View>
        </View>
        <View style={styles.words}>
          <Text style={[styles.title, tall && styles.titleTall]} numberOfLines={2}>
            {title}
          </Text>
          <Text style={styles.line}>{line}</Text>
          {tall ? (
            <View style={styles.button}>
              <Text style={styles.buttonText}>{entry ? 'See it' : 'Open today’s packet'}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 16,
    marginBottom: 4,
    borderRadius: RADIUS.xl,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: SURFACE.ink,
    // Soft lift off the beige sheet.
    shadowColor: COLORS.navy,
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  pressed: { opacity: 0.92 },

  row: { flexDirection: 'row', alignItems: 'center', height: 148, paddingRight: 20 },
  glowRow: { position: 'absolute', left: -100, top: -96 },
  // Bigger than the card, so the packet runs off the top and bottom of it.
  stageRow: { width: 140, alignSelf: 'stretch' },
  stage: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  packetRow: { height: 172, transform: [{ rotate: '-7deg' }] },
  objectRow: { width: 124, height: 138, transform: [{ rotate: '-4deg' }] },
  words: { flex: 1, gap: 4 },

  // Beside the matchup card on wide web, which sets the height of both.
  rowTall: { flex: 1, height: undefined, minHeight: 248, paddingRight: 16 },
  glowTall: { position: 'absolute', left: -180, top: '50%', marginTop: -280 },
  stageTall: { width: 216, alignSelf: 'stretch' },
  packetTall: { height: 284, transform: [{ rotate: '-7deg' }] },
  objectTall: { width: 184, height: 214, transform: [{ rotate: '-4deg' }] },
  away: { opacity: 0.4 },

  title: { fontFamily: 'Flame-Regular', fontSize: 27, lineHeight: 34, color: INK_TEXT.primary },
  titleTall: { fontSize: 29, lineHeight: 36 },
  line: { fontFamily: 'Nunito_700Bold', fontSize: 15, lineHeight: 21, color: INK_TEXT.muted },
  button: {
    height: 44,
    marginTop: 14,
    paddingHorizontal: 20,
    borderRadius: 999,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    backgroundColor: COLORS.beige,
  },
  buttonText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: COLORS.deepNavy },
});
