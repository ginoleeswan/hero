// Today's packet, with its stickers waiting to be taken off. Take hold of one and it comes
// up at the corner. Tap it and it is gone, and there is somebody in there. The packet itself
// is the way to the rest of the game.
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { COLORS } from '../../constants/colors';
import { holeBox, PACKET_ASPECT, spotBox, STICKER_SPOTS } from '../../lib/game/packetLayout';
import {
  CLUE_KINDS,
  clueStickerUrl,
  paintingUrl,
  type ClueKind,
  type PacketHero,
} from '../../lib/game/packets';
import { PACKET_STILL } from '../game/packet/FlatPacket';
import { boxStyle } from '../game/packet/GuessField';

const SPRING = cubicBezier(0.3, 1.6, 0.5, 1);
const LAND = cubicBezier(0.2, 0.9, 0.3, 1);
/** Between one being stuck on and the next. */
const EACH = 110;
/** Coming away from the corner it was picked up by, and off. */
const PEEL_MS = 460;
/** Once they are all on, one of them shows that it is not on very well. */
const LOOSE: ClueKind = 'home';

const SLAP = {
  from: { opacity: 0, transform: [{ scale: 1.7 }, { rotate: '9deg' }] },
  to: { opacity: 1, transform: [{ scale: 1 }, { rotate: '0deg' }] },
};
const HOLE = {
  from: { opacity: 0, transform: [{ scale: 0.6 }] },
  to: { opacity: 1, transform: [{ scale: 1 }] },
};
/** Which way is up and out for each of them, from the corner it peels from. */
const pull = (kind: ClueKind, far: number) => {
  const [x, y] = STICKER_SPOTS[kind].dir;
  return [{ translateX: x * far }, { translateY: -Math.abs(y) * far - far * 0.3 }];
};
const peeled = (kind: ClueKind, size: number) => {
  const lean = STICKER_SPOTS[kind].dir[0] < 0 ? -1 : 1;
  return {
    '0%': { opacity: 1, transform: [...pull(kind, 0), { rotate: '0deg' }, { skewX: '0deg' }, { scale: 1 }] }, // prettier-ignore
    '35%': { opacity: 1, transform: [...pull(kind, size * 0.1), { rotate: `${lean * 9}deg` }, { skewX: `${lean * -9}deg` }, { scale: 1.14 }] }, // prettier-ignore
    '100%': { opacity: 0, transform: [...pull(kind, size * 0.7), { rotate: `${lean * 24}deg` }, { skewX: `${lean * -4}deg` }, { scale: 1.24 }] }, // prettier-ignore
  };
};
const loose = (kind: ClueKind, size: number) => {
  const flat = [...pull(kind, 0), { rotate: '0deg' }, { scale: 1 }];
  const up = [...pull(kind, size * 0.06), { rotate: '9deg' }, { scale: 1.1 }];
  return { '0%': { transform: flat }, '30%': { transform: up }, '55%': { transform: flat }, '78%': { transform: up }, '100%': { transform: flat } }; // prettier-ignore
};

export function PeelPacket({
  hero,
  off,
  live,
  height,
  still,
  label,
  onPeel,
  onOpen,
}: {
  /** Null while it is not known yet, and once it is tomorrow's: a bare packet. */
  hero: PacketHero | null;
  off: ClueKind[];
  /** Whether they come off. */
  live: boolean;
  height: number;
  still: boolean;
  /** What the packet itself does. */
  label: string;
  onPeel: (kind: ClueKind) => void;
  onOpen: () => void;
}) {
  const box = useMemo(() => ({ x: 0, y: 0, w: height * PACKET_ASPECT, h: height }), [height]);
  // Whatever was already off when it got here did not come off just now.
  const [before, setBefore] = useState<ClueKind[] | null>(null);
  if (live && before === null) setBefore(off);
  const fresh = (kind: ClueKind) => off.includes(kind) && !before?.includes(kind);
  return (
    <View style={{ width: box.w, height: box.h }}>
      <Pressable role="link" accessibilityLabel={label} onPress={onOpen}>
        <Image
          source={PACKET_STILL}
          style={[styles.packet, { width: box.w, height: box.h }]}
          contentFit="fill"
        />
      </Pressable>
      {hero
        ? off.map((kind) => {
            const { hole, painting } = holeBox(box, kind);
            return (
              <Animated.View
                key={kind}
                pointerEvents="none"
                style={[
                  styles.at,
                  styles.hole,
                  boxStyle(hole),
                  { borderRadius: hole.w / 2 },
                  still || !fresh(kind) ? null : animate(HOLE, 420, 90, SPRING),
                ]}
              >
                <Image
                  source={{ uri: paintingUrl(hero) }}
                  style={[styles.at, boxStyle(painting)]}
                  contentFit="cover"
                />
                <View style={[styles.rim, { borderRadius: hole.w / 2 }]} />
              </Animated.View>
            );
          })
        : null}
      {hero
        ? CLUE_KINDS.map((kind, i) => {
            const gone = off.includes(kind);
            if (gone && (still || !fresh(kind))) return null;
            return (
              <Sticker
                key={kind}
                name={hero.clues[i][0]}
                kind={kind}
                place={i}
                gone={gone}
                live={live}
                still={still}
                height={height}
                hint={kind === LOOSE && off.length === 0}
                onPeel={onPeel}
              />
            );
          })
        : null}
    </View>
  );
}

const animate = (animationName: object, ms: number, after: number, timing: object) =>
  ({
    animationName,
    animationDuration: ms,
    animationDelay: after,
    animationTimingFunction: timing,
    animationFillMode: 'both',
  }) as object;

function Sticker({
  name,
  kind,
  place,
  gone,
  live,
  still,
  height,
  hint,
  onPeel,
}: {
  name: string;
  kind: ClueKind;
  place: number;
  gone: boolean;
  live: boolean;
  still: boolean;
  height: number;
  hint: boolean;
  onPeel: (kind: ClueKind) => void;
}) {
  const [held, setHeld] = useState(false);
  const spot = spotBox({ x: 0, y: 0, w: height * PACKET_ASPECT, h: height }, kind);
  const up = held && live && !gone && !still;
  return (
    <View
      pointerEvents={gone ? 'none' : 'auto'}
      style={[
        styles.at,
        boxStyle(spot),
        { transform: [{ rotate: `${-STICKER_SPOTS[kind].rot}rad` }] },
        gone && styles.above,
      ]}
    >
      <Pressable
        role="button"
        accessibilityLabel={`Peel sticker ${place + 1} of 5 for a clue`}
        disabled={!live || gone}
        onPress={() => onPeel(kind)}
        onHoverIn={() => setHeld(true)}
        onHoverOut={() => setHeld(false)}
        onPressIn={() => setHeld(true)}
        onPressOut={() => setHeld(false)}
        style={styles.fill}
      >
        <Animated.View
          style={[styles.fill, still ? null : animate(SLAP, 340, 200 + place * EACH, LAND)]}
        >
          <Animated.View
            // Coming off is a different thing from being stuck on not very well.
            key={gone ? 'off' : 'on'}
            style={[
              styles.fill,
              gone
                ? animate(peeled(kind, spot.w), PEEL_MS, 0, cubicBezier(0.4, 0, 0.7, 0.6))
                : hint && !still
                  ? animate(loose(kind, spot.w), 1500, 1500, cubicBezier(0.4, 0, 0.3, 1))
                  : null,
            ]}
          >
            <Animated.View
              style={[
                styles.fill,
                {
                  transform: [
                    ...pull(kind, up ? spot.w * 0.06 : 0),
                    { rotate: up ? `${STICKER_SPOTS[kind].dir[0] < 0 ? -7 : 7}deg` : '0deg' },
                    { scale: up ? 1.1 : 1 },
                  ],
                  transitionProperty: 'transform',
                  transitionDuration: still ? 0 : 260,
                  transitionTimingFunction: SPRING,
                } as object,
                up && styles.lifted,
              ]}
            >
              <Image
                source={{ uri: clueStickerUrl(name, spot.w) }}
                style={styles.fill}
                contentFit="contain"
                accessible={false}
              />
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  above: { zIndex: 2 },
  fill: { width: '100%', height: '100%' },
  packet: { filter: 'drop-shadow(0 18px 30px rgba(11,24,32,0.7))' } as object,
  lifted: { filter: 'drop-shadow(0 10px 10px rgba(11,24,32,0.45))' } as object,
  hole: { overflow: 'hidden', backgroundColor: COLORS.deepNavy },
  rim: {
    ...StyleSheet.absoluteFill,
    borderWidth: 3,
    borderColor: 'rgba(245,235,220,0.9)',
    boxShadow: 'inset 0 6px 14px rgba(11,24,32,0.55)',
  } as object,
});
