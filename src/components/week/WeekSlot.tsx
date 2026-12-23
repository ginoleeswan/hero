// One slot on the week's chart. Until it is played, whoever is on that day is
// printed on the page in faint ink; playing it fills them in. A hero you caught
// is a sticker, because that one you keep. The two games with sides are the two
// paintings, with whoever you were with in the light.
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT, PAPER_TEXT } from '../../constants/colors';
import { PLAIN_TINT } from '../../lib/clash/clash';
import { PACKET_ASPECT } from '../../lib/game/packetLayout';
import { heroStickerUrl } from '../../lib/game/packets';
import type { Slot } from '../../lib/week/week';
import { FacingPair } from '../debate/FacingPair';
import { MiniPacket } from '../game/packet/MiniPacket';
import { PRINTED } from '../game/packet/printed';
import { Sheen } from '../game/packet/Sheen';
import { slapStyle } from '../game/packet/slap';
import { Text } from '../ui/Text';

const isWeb = Platform.OS === 'web';

/** The two paintings, for the height of the slot. */
const SHAPE = 0.9;

export function WeekSlot({
  slot,
  today,
  ink = false,
  tilt,
  height,
  delay,
  onPress,
}: {
  slot: Slot;
  today: boolean;
  /** On the dark, where nothing can be printed in faint ink: it is lit instead. */
  ink?: boolean;
  tilt: number;
  height: number;
  /** When it fills in, or null if that was a while ago. */
  delay: number | null;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const [over, setOver] = useState(false);
  const open = !slot.done && !slot.away;
  const [first, second] = slot.faces;
  const pair = [first, second].map((f) => f && { art: null, tint: PLAIN_TINT, ...f });
  const collected = slot.done && !second;
  const slap = delay === null || reduced ? null : slapStyle(delay);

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
              { rotate: `${collected ? (over ? -tilt : tilt) : 0}deg` },
              { scale: over ? 1.07 : 1 },
            ],
          },
          !slot.done && !ink && PRINTED,
          !slot.done && today && !slot.away && !ink && styles.printedToday,
          open && over && !ink && styles.lifted,
          slot.done && isWeb && styles.shadow,
        ]}
      >
        <Animated.View style={[styles.fill, slap]}>
          {slot.packet ? (
            <MiniPacket hero={slot.packet} height={height * 0.96} style={styles.packet} />
          ) : second ? (
            <View
              style={[
                styles.tile,
                { width: height * SHAPE },
                slot.finish === 'gold' && styles.tileGold,
              ]}
            >
              <FacingPair
                a={pair[0]}
                b={pair[1]}
                width={height * SHAPE}
                height={height}
                won={slot.mine === null ? null : slot.mine === 0 ? 'a' : 'b'}
                still
              />
            </View>
          ) : first ? (
            <>
              <Image
                source={{ uri: heroStickerUrl(first.id, height) }}
                style={styles.fill}
                contentFit="contain"
                accessible={false}
              />
              {slot.done ? <Sheen id={first.id} finish={slot.finish} points={height} /> : null}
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
            ink && styles.noteInk,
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
  tile: { height: '100%', alignSelf: 'center', overflow: 'hidden', borderRadius: 12 },
  /** Five rounds out of five. */
  tileGold: { boxShadow: '0 0 0 3px #fbf7ef, 0 0 0 6px #e0a83a' } as object,
  packet: { alignSelf: 'center', aspectRatio: PACKET_ASPECT },
  move: {
    transitionProperty: 'transform, opacity, filter',
    transitionDuration: '360ms',
    transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  } as object,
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
  noteInk: { color: INK_TEXT.muted },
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
