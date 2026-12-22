// One slot on the week's chart. Until it is played, whoever is on that day is
// printed on the page in faint ink; playing it sticks the sticker on top.
import { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, PAPER_TEXT } from '../../constants/colors';
import { PACKET_ASPECT } from '../../lib/game/packetLayout';
import { heroStickerUrl } from '../../lib/game/packets';
import type { Face, Slot } from '../../lib/week/week';
import { MiniPacket } from '../game/packet/MiniPacket';
import { Sheen } from '../game/packet/Sheen';
import { Text } from '../ui/Text';

const isWeb = Platform.OS === 'web';

/** Brought down flat, a touch hard, and pressed on. */
const SLAP = {
  '0%': { opacity: 0, transform: [{ scale: 1.9 }, { rotate: '16deg' }] },
  '50%': { opacity: 1, transform: [{ scale: 0.92 }, { rotate: '-2deg' }] },
  '75%': { opacity: 1, transform: [{ scale: 1.03 }, { rotate: '1deg' }] },
  '100%': { opacity: 1, transform: [{ scale: 1 }, { rotate: '0deg' }] },
};
export const SLAP_MS = 460;

function Sticker({ face, style }: { face: Face; style?: StyleProp<ViewStyle> }) {
  if (face.photo === undefined) {
    return (
      <View style={style}>
        <Image
          source={{ uri: heroStickerUrl(face.id, 360) }}
          style={styles.fill}
          contentFit="contain"
          accessible={false}
        />
      </View>
    );
  }
  return (
    <View style={[style, styles.centre]}>
      <View style={styles.photo}>
        <Image
          source={face.photo}
          style={styles.photoArt}
          contentFit="cover"
          contentPosition="top"
          accessible={false}
        />
      </View>
    </View>
  );
}

export function WeekSlot({
  slot,
  today,
  tilt,
  height,
  delay,
  onPress,
}: {
  slot: Slot;
  today: boolean;
  tilt: number;
  height: number;
  /** When its sticker lands, or null if it has been on there a while. */
  delay: number | null;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const [over, setOver] = useState(false);
  const open = !slot.done && !slot.away;
  const [first, second] = slot.faces;
  const slap =
    delay === null || reduced
      ? null
      : ({
          animationName: SLAP,
          animationDuration: SLAP_MS,
          animationDelay: delay,
          animationTimingFunction: cubicBezier(0.3, 0, 0.4, 1),
          animationFillMode: 'backwards',
        } as object as StyleProp<ViewStyle>);

  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setOver(true)}
      onHoverOut={() => setOver(false)}
      role="link"
      accessibilityLabel={slot.label}
      style={({ pressed }) => [styles.slot, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.art,
          isWeb && styles.move,
          {
            height,
            transform: [
              { rotate: `${slot.done ? (over ? -tilt : tilt) : 0}deg` },
              { scale: over ? 1.07 : 1 },
            ],
          },
          !slot.done && styles.printed,
          !slot.done && today && !slot.away && styles.printedToday,
          open && over && styles.lifted,
          slot.done && isWeb && styles.shadow,
        ]}
      >
        <Animated.View style={[styles.fill, slap]}>
          {slot.packet ? (
            <MiniPacket hero={slot.packet} style={[styles.packet, { height: height * 0.96 }]} />
          ) : second ? (
            <>
              <Sticker face={first} style={[styles.at, styles.left]} />
              <Sticker face={second} style={[styles.at, styles.right]} />
            </>
          ) : first ? (
            <>
              <Sticker face={first} style={styles.fill} />
              {slot.done ? <Sheen id={first.id} finish={slot.finish} /> : null}
            </>
          ) : null}
        </Animated.View>
      </View>
      {open && today ? (
        <View style={styles.play}>
          <Text style={styles.playText}>Play</Text>
        </View>
      ) : (
        <Text
          style={[
            styles.note,
            (slot.note?.length ?? 0) > 13 && styles.noteLong,
            !slot.done && styles.noteFaint,
          ]}
          numberOfLines={1}
        >
          {slot.note ?? (open && over ? 'Play' : ' ')}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slot: { width: '100%', alignItems: 'center' },
  pressed: { transform: [{ scale: 0.96 }] },
  art: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  fill: { width: '100%', height: '100%' },
  centre: { alignItems: 'center', justifyContent: 'center' },
  at: { position: 'absolute', bottom: 0, height: '82%', width: '62%' },
  left: { left: 0 },
  right: { right: 0 },
  packet: { alignSelf: 'center', aspectRatio: PACKET_ASPECT },
  move: {
    transitionProperty: 'transform, opacity, filter',
    transitionDuration: '360ms',
    transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  } as object,
  // One faint ink, the way an album prints the picture you have yet to find.
  printed: isWeb
    ? ({
        opacity: 0.34,
        filter: 'grayscale(1) sepia(0.55) hue-rotate(150deg) saturate(1.1)',
        mixBlendMode: 'multiply',
      } as object)
    : { opacity: 0.26 },
  printedToday: isWeb ? ({ opacity: 0.55 } as object) : { opacity: 0.5 },
  lifted: isWeb
    ? ({
        opacity: 1,
        filter: 'grayscale(0) sepia(0) hue-rotate(0deg) saturate(1)',
        mixBlendMode: 'normal',
      } as object)
    : {},
  shadow: {
    filter: 'drop-shadow(0 1px 1px rgba(20,34,40,0.28)) drop-shadow(0 6px 9px rgba(20,34,40,0.2))',
  } as object,
  photo: {
    height: '94%',
    aspectRatio: 0.78,
    padding: 4,
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  photoArt: { flex: 1, borderRadius: 8, backgroundColor: '#24424f' },
  note: {
    marginTop: 6,
    maxWidth: '100%',
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    lineHeight: 20,
    color: PAPER_TEXT.primary,
    textAlign: 'center',
  },
  noteLong: { fontSize: 11 },
  noteFaint: { color: PAPER_TEXT.muted },
  play: {
    marginTop: 4,
    height: 24,
    paddingHorizontal: 14,
    borderRadius: 999,
    justifyContent: 'center',
    backgroundColor: COLORS.orange,
  },
  playText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.deepNavy,
  },
});
