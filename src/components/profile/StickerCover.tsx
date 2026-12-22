/* eslint-disable react-hooks/immutability -- assigning to `.value` is how a
   Reanimated shared value is written, and the only way to drive a worklet. */
// The heroes you have named, as stickers you can drag about.
import { useCallback, useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { INK_TEXT } from '../../constants/colors';
import type { CoverSticker, useCoverStickers } from '../../hooks/useCoverStickers';
import { heroStickerUrl } from '../../lib/game/packets';
import {
  coverLayout,
  coverRoom,
  holdInside,
  type CoverBox,
  type CoverSpot,
} from '../../lib/profile/cover';
import { Sheen } from '../game/packet/Sheen';
import { slapStyle } from '../game/packet/slap';
import { Text } from '../ui/Text';

const isWeb = Platform.OS === 'web';
const PRESS_ON = { damping: 13, stiffness: 320, mass: 0.6 };
/** Between one sticker landing and the next. */
const STAGGER = 70;

function Sticker({
  sticker,
  spot,
  size,
  z,
  box,
  delay,
  onMove,
  onOpen,
}: {
  sticker: CoverSticker;
  spot: CoverSpot;
  size: number;
  z: number;
  box: CoverBox;
  delay: number;
  onMove: (id: string, at: { x: number; y: number }) => void;
  onOpen: (id: string) => void;
}) {
  const reduced = useReducedMotion();
  const x = useSharedValue(spot.x);
  const y = useSharedValue(spot.y);
  const tilt = useSharedValue(spot.tilt);
  /** 0 stuck down, 1 in the hand. */
  const lift = useSharedValue(0);
  const from = useSharedValue({ x: 0, y: 0 });
  const [held, setHeld] = useState(false);
  const [over, setOver] = useState(false);
  /** A drag ends in a click on the web, and that click is not a tap. */
  const dragged = useSharedValue(false);

  useEffect(() => {
    x.value = reduced ? spot.x : withTiming(spot.x, { duration: 420 });
    y.value = reduced ? spot.y : withTiming(spot.y, { duration: 420 });
    tilt.value = reduced ? spot.tilt : withTiming(spot.tilt, { duration: 420 });
  }, [spot.x, spot.y, spot.tilt, reduced, x, y, tilt]);

  const pickUp = () => {
    setHeld(true);
    if (!isWeb) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };
  const putDown = (atX: number, atY: number) => {
    setHeld(false);
    onMove(sticker.id, { x: atX / box.w, y: atY / box.h });
    if (!isWeb) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // After the click that ends the drag, and before the next real tap.
    setTimeout(() => {
      dragged.value = false;
    }, 60);
  };

  const pan = Gesture.Pan()
    .minDistance(4)
    .onStart(() => {
      dragged.value = true;
      from.value = { x: x.value, y: y.value };
      lift.value = reduced ? 1 : withSpring(1, PRESS_ON);
      scheduleOnRN(pickUp);
    })
    .onUpdate((e) => {
      const to = holdInside(
        from.value.x + e.translationX,
        from.value.y + e.translationY,
        size,
        box,
      );
      x.value = to.x;
      y.value = to.y;
      // It swings behind the hand carrying it.
      if (!reduced) {
        const swing = Math.max(-16, Math.min(16, e.velocityX / 70));
        tilt.value = withSpring(spot.tilt + swing, { damping: 14, stiffness: 120 });
      }
    })
    .onEnd(() => {
      scheduleOnRN(putDown, x.value, y.value);
    })
    .onFinalize(() => {
      lift.value = reduced ? 0 : withSpring(0, PRESS_ON);
      tilt.value = reduced ? spot.tilt : withSpring(spot.tilt, PRESS_ON);
    });
  // In the app the page scrolls under the same finger, so a sticker is held
  // before it comes off.
  if (!isWeb) pan.activateAfterLongPress(160);

  const at = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value - size / 2 },
      { translateY: y.value - size / 2 - lift.value * 6 },
      { rotate: `${tilt.value}deg` },
      { scale: 1 + lift.value * 0.1 },
    ],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[styles.at, { width: size, height: size, zIndex: held ? 9999 : z }, at]}
      >
        <Animated.View style={[styles.fill, reduced ? null : slapStyle(delay)]}>
          <Pressable
            onPress={() => {
              if (!dragged.value) onOpen(sticker.id);
            }}
            onHoverIn={() => setOver(true)}
            onHoverOut={() => setOver(false)}
            role="link"
            accessibilityLabel={sticker.name}
            style={[
              styles.fill,
              isWeb && styles.sticker,
              over && !held && styles.over,
              held && styles.held,
            ]}
          >
            <Image
              source={{ uri: heroStickerUrl(sticker.id, size) }}
              style={styles.fill}
              contentFit="contain"
              draggable={false}
              accessible={false}
            />
            <Sheen id={sticker.id} finish={sticker.finish} points={size} />
          </Pressable>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

export function StickerCover({
  height,
  board: { cover, move, tidy },
  style,
}: {
  height: number;
  board: ReturnType<typeof useCoverStickers>;
  style?: StyleProp<ViewStyle>;
}) {
  const router = useRouter();
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const open = useCallback(
    (id: string) => router.push({ pathname: '/character/[id]', params: { id } }),
    [router],
  );

  const pad = Math.round(height * 0.05);
  const box: CoverBox = { w: width, h: height, top: pad, bottom: pad };
  const shown = cover && width ? cover.stickers.slice(0, coverRoom(width)) : [];
  const { size, spots } = coverLayout(shown.length, box);

  return (
    <View onLayout={onLayout} style={[styles.cover, { height }, style]}>
      <LinearGradient colors={['#16272f', '#294450']} style={StyleSheet.absoluteFill} />

      {shown.map((sticker, i) => {
        const put = cover?.placed[sticker.id];
        const spot = put ? { x: put.x * width, y: put.y * height, tilt: spots[i].tilt } : spots[i];
        return (
          <Sticker
            key={sticker.id}
            sticker={sticker}
            spot={spot}
            size={size}
            z={put ? 100 + put.z : i + 1}
            box={box}
            delay={120 + i * STAGGER}
            onMove={move}
            onOpen={open}
          />
        );
      })}

      {cover && Object.keys(cover.placed).length > 0 && shown.length > 0 ? (
        <Pressable onPress={tidy} role="button" hitSlop={8} style={[styles.tidy, { bottom: 12 }]}>
          <Text style={styles.tidyText}>Tidy up</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { width: '100%', overflow: 'hidden', backgroundColor: '#16272f' },
  at: { position: 'absolute', left: 0, top: 0 },
  fill: { width: '100%', height: '100%' },
  sticker: {
    cursor: 'grab',
    userSelect: 'none',
    filter: 'drop-shadow(0 1px 1px rgba(4,12,16,0.5)) drop-shadow(0 6px 10px rgba(4,12,16,0.32))',
    transitionProperty: 'filter, transform',
    transitionDuration: '220ms',
  } as object,
  over: { transform: [{ translateY: -3 }, { scale: 1.03 }] },
  held: {
    cursor: 'grabbing',
    filter: 'drop-shadow(0 2px 2px rgba(4,12,16,0.35)) drop-shadow(0 22px 22px rgba(4,12,16,0.45))',
  } as object,
  tidy: {
    position: 'absolute',
    right: 12,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 999,
    justifyContent: 'center',
    backgroundColor: 'rgba(11,24,32,0.6)',
    zIndex: 10000,
  },
  tidyText: { fontFamily: 'Nunito_700Bold', fontSize: 13, color: INK_TEXT.primary },
});
