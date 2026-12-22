// Two people facing each other, sized by their faces, with the VS low between
// them. This is the picture on any card about a fight, so that nobody's face ends
// up cropped by the card or underneath the VS. A whole screen wants FightStage.
import { memo, useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, SURFACE } from '../../constants/colors';
import { fighterOf, type Drawable } from '../../lib/debate/debate';
import { leanOf, vsBox } from '../../lib/debate/painting';
import { vsOrder } from '../../lib/debate/vs';
import type { MatchupSide } from '../../lib/home/matchupVote';
import { Text } from '../ui/Text';
import { VsClash } from '../vs/VsClash';
import { useVsKind } from '../vs/useVsKind';
import { FacingPair } from './FacingPair';

const SIDES = ['a', 'b'] as const;

export const FaceOff = memo(function FaceOff({
  a,
  b,
  height,
  vs = 0,
  picked = null,
  onPick,
}: {
  a: Drawable;
  b: Drawable;
  /** It is as wide as it is let be. About three quarters of that shows both chins. */
  height: number;
  /** How wide the VS is. Without one there is only the line between them. */
  vs?: number;
  picked?: MatchupSide | null;
  /** Each half can be pressed, until one has been. */
  onPick?: (side: MatchupSide) => void;
}) {
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [struck, setStruck] = useState(false);
  const [over, setOver] = useState<MatchupSide | null>(null);
  const [left, right] = useMemo(() => [fighterOf(a), fighterOf(b)], [a, b]);
  const pair = `${a.id},${b.id}`;
  const order = useMemo(() => vsOrder({}, pair), [pair]);
  const kind = useVsKind(order, pair);
  const seat = useMemo(
    () => (vs > 0 && width > 0 ? vsBox(width, vs, height - 6) : null),
    [vs, width, height],
  );
  const onStrike = useCallback(() => setStruck(true), []);
  const keen = picked ?? over;

  return (
    <View
      style={[styles.room, { height }]}
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
    >
      {width > 0 ? (
        <FacingPair
          key={pair}
          a={left}
          b={right}
          width={width}
          height={height}
          keen={keen}
          still={still || !vs}
          seat={seat}
          cut={!vs || struck || still ? kind : null}
          lazy
        />
      ) : null}
      {seat ? (
        <View
          key={`vs${pair}`}
          pointerEvents="none"
          style={[styles.vs, { left: seat.x, top: seat.y }]}
        >
          <VsClash
            order={order}
            kind={kind}
            width={seat.w}
            lean={leanOf(width, height) / height}
            keen={keen}
            onStrike={onStrike}
          />
        </View>
      ) : null}
      {picked ? (
        <View style={[styles.tag, picked === 'a' ? styles.tagLeft : styles.tagRight]}>
          <Text style={styles.tagText}>Your pick</Text>
        </View>
      ) : onPick ? (
        SIDES.map((side) => (
          <Pressable
            key={side}
            role="button"
            accessibilityLabel={`Vote for ${(side === 'a' ? a : b).name}`}
            onPress={() => onPick(side)}
            onHoverIn={() => setOver(side)}
            onHoverOut={() => setOver(null)}
            style={[styles.half, side === 'a' ? styles.left : styles.right]}
          />
        ))
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  room: { width: '100%', overflow: 'hidden', backgroundColor: SURFACE.ink },
  vs: { position: 'absolute' },
  half: { position: 'absolute', top: 0, bottom: 0, width: '50%' },
  left: { left: 0 },
  right: { right: 0 },
  tag: {
    position: 'absolute',
    bottom: 12,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: COLORS.orange,
  },
  tagLeft: { left: 12 },
  tagRight: { right: 12 },
  tagText: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: SURFACE.ink },
});
