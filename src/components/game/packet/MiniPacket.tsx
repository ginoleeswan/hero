// A packet at any size, wearing its own five stickers. Plain pictures placed by
// percentage, so it needs neither WebGL nor measuring: the album is made of
// these, and so is the way in from Explore.
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import Animated, { FadeIn } from 'react-native-reanimated';
import { PACKET_ASPECT, spotBox, STICKER_SPOTS } from '../../../lib/game/packetLayout';
import { CLUE_KINDS, clueStickerUrl, type PacketHero } from '../../../lib/game/packets';
import { PACKET_STILL } from './FlatPacket';

const percent = (n: number) => `${n * 100}%` as const;

const SPOTS = CLUE_KINDS.map((kind) => {
  const b = spotBox({ x: 0, y: 0, w: PACKET_ASPECT, h: 1 }, kind);
  return {
    /** As a share of how tall the packet is. */
    across: b.w,
    style: {
      left: percent(b.x / PACKET_ASPECT),
      top: percent(b.y),
      width: percent(b.w / PACKET_ASPECT),
      height: percent(b.h),
      transform: [{ rotate: `${-STICKER_SPOTS[kind].rot}rad` }],
    },
  };
});

export function MiniPacket({
  hero,
  height,
  style,
}: {
  /** Null while it is not known yet: a bare packet, and the stickers go on when it is. */
  hero: PacketHero | null;
  /** How tall it is, in points. When `style` says otherwise, a good guess: its
   *  stickers are fetched to suit. */
  height: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.packet, { height }, style]}>
      <Image source={PACKET_STILL} style={styles.fill} contentFit="fill" />
      {hero ? (
        <Animated.View entering={FadeIn.duration(260)} style={[styles.fill, styles.at]}>
          {hero.clues.map(([name], i) => (
            <Image
              key={CLUE_KINDS[i]}
              source={{ uri: clueStickerUrl(name, SPOTS[i].across * height) }}
              style={[styles.at, SPOTS[i].style]}
              contentFit="contain"
            />
          ))}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  packet: { aspectRatio: PACKET_ASPECT },
  at: { position: 'absolute' },
  fill: { width: '100%', height: '100%' },
});
