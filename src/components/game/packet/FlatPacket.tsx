// The packet without WebGL: the same five stickers on a picture of the foil,
// the same moves, none of the physics. It is what an old phone, a locked-down
// browser or a failed download gets, so the day's game can always be played.
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { holeBox, spotBox, STICKER_SPOTS, type Box } from '../../../lib/game/packetLayout';
import type { ClueKind } from '../../../lib/game/packets';
import { COLORS } from '../../../constants/colors';
import { boxStyle } from './GuessField';

/** The empty packet, photographed from the live scene. */
export const PACKET_STILL = require('../../../../assets/game/packet.webp') as number;

export function FlatPacket({
  stickers,
  off,
  live,
  open,
  painting,
  prize,
  packetBox,
  slots,
  prizeBox,
  onPeel,
  onOpened,
}: {
  stickers: { id: ClueKind; url: string }[];
  off: ClueKind[];
  live: boolean;
  open: boolean;
  painting: string;
  prize: string;
  packetBox: Box;
  slots: Box[];
  prizeBox: Box;
  onPeel: (id: ClueKind) => Promise<void>;
  onOpened: () => Promise<void>;
}) {
  useEffect(() => {
    if (open) void onOpened();
  }, [open, onOpened]);

  if (open) {
    return (
      <Animated.View entering={FadeIn} style={[styles.at, boxStyle(prizeBox)]}>
        <Image source={{ uri: prize }} style={styles.fill} contentFit="contain" />
      </Animated.View>
    );
  }
  return (
    <>
      <Animated.View exiting={FadeOut} style={[styles.at, boxStyle(packetBox)]}>
        <Image source={PACKET_STILL} style={styles.fill} contentFit="contain" />
      </Animated.View>
      {off.map((id) => {
        const at = holeBox(packetBox, id);
        return (
          <Animated.View
            key={id}
            entering={FadeIn}
            style={[styles.at, styles.hole, boxStyle(at.hole), { borderRadius: at.hole.w / 2 }]}
          >
            <Image
              source={{ uri: painting }}
              style={[styles.at, boxStyle(at.painting)]}
              contentFit="cover"
            />
            <View style={[styles.fill, styles.rim, { borderRadius: at.hole.w / 2 }]} />
          </Animated.View>
        );
      })}
      {stickers.map(({ id, url }) => {
        const slot = slots[off.indexOf(id)];
        const at = slot ?? spotBox(packetBox, id);
        const turn = { transform: [{ rotate: `${slot ? 0 : -STICKER_SPOTS[id].rot}rad` }] };
        return (
          <Pressable
            key={id}
            disabled={!live || slot !== undefined}
            onPress={() => void onPeel(id)}
            // The labelled buttons over the scene speak for these.
            aria-hidden
            style={[styles.at, boxStyle(at), turn]}
          >
            <Image source={{ uri: url }} style={styles.fill} contentFit="contain" />
          </Pressable>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  hole: { overflow: 'hidden', backgroundColor: COLORS.deepNavy },
  rim: { borderWidth: 3, borderColor: 'rgba(245,235,220,0.9)' },
  fill: { width: '100%', height: '100%' },
});
