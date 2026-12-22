// One badge, up close: stuck on in the light if it is yours, and if it is not, how far round
// you are and the way to get the rest of it.
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { COLORS } from '../../constants/colors';
import type { Badge } from '../../lib/profile/badges';
import { openKofi } from '../../lib/support/kofi';
import { slapStyle } from '../game/packet/slap';
import { BadgeSticker } from '../profile/BadgeStickers';
import { Sheet } from './Sheet';
import { SheetActions, SheetButton, SheetLight, SheetWords } from './SheetParts';
import { Text } from './Text';

const ART = 168;
const RING = 188;
const THICK = 6;
const ROUND = Math.PI * (RING - THICK);

/** What gets you nearer to each of them. The rest only take time. */
const WAYS: Record<string, { label: string; to: Href } | undefined> = {
  curator: { label: 'Find characters', to: '/search' },
  archivist: { label: 'Find characters', to: '/search' },
  loyalist: { label: 'Find characters', to: '/search' },
  oracle: { label: 'Call a fight', to: '/versus' },
  'on-fire': { label: 'Call a fight', to: '/versus' },
};

function Progress({ share }: { share: number }) {
  return (
    <Svg width={RING} height={RING} style={styles.ring}>
      <Circle
        cx={RING / 2}
        cy={RING / 2}
        r={(RING - THICK) / 2}
        stroke="rgba(245,235,220,0.14)"
        strokeWidth={THICK}
        fill="none"
      />
      {share > 0 ? (
        <Circle
          cx={RING / 2}
          cy={RING / 2}
          r={(RING - THICK) / 2}
          stroke={COLORS.orange}
          strokeWidth={THICK}
          strokeLinecap="round"
          strokeDasharray={`${ROUND * share} ${ROUND}`}
          fill="none"
        />
      ) : null}
    </Svg>
  );
}

interface Props {
  badge: Badge | null;
  onClose: () => void;
}

export function BadgeDetailModal({ badge, onClose }: Props) {
  const router = useRouter();
  const still = useReducedMotion();
  // Keep last badge during the close animation so content doesn't blank out.
  const [shown, setShown] = useState<Badge | null>(badge);
  if (badge && badge !== shown) setShown(badge);
  const b = badge ?? shown;
  if (!b) return null;

  const { progress, earned } = b;
  const done = progress ? Math.min(progress.current, progress.target) : 0;
  const way = earned ? undefined : WAYS[b.id];
  const go = () => {
    onClose();
    if (b.id === 'supporter') openKofi();
    else if (way) router.push(way.to);
  };
  const act = b.id === 'supporter' && !earned ? 'Buy a coffee' : way?.label;

  return (
    <Sheet
      visible={!!badge}
      onClose={onClose}
      tone="ink"
      label={b.label}
      style={styles.body}
      behind={earned ? <SheetLight id="badge-light" down={132} /> : null}
    >
      <View style={styles.art}>
        {earned || !progress ? null : <Progress share={done / progress.target} />}
        <Animated.View style={still || !earned ? null : slapStyle(120)}>
          {earned ? (
            <BadgeSticker badge={b} size={ART} />
          ) : (
            <View style={styles.unlit}>
              <BadgeSticker badge={{ ...b, earned: true }} size={progress ? 116 : ART} />
            </View>
          )}
        </Animated.View>
      </View>
      <SheetWords title={b.label} line={b.description} />
      <Text style={[styles.state, earned && styles.yours]}>
        {earned ? 'You have this one' : progress ? `${done} of ${progress.target}` : 'Not yet'}
      </Text>
      <SheetActions>
        <SheetButton kind="quiet" label="Close" onPress={onClose} />
        {act ? <SheetButton label={act} onPress={go} /> : null}
      </SheetActions>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 24 },
  art: {
    height: RING,
    marginTop: 8,
    marginBottom: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // From the top, and round the way a clock goes.
  ring: { position: 'absolute', transform: [{ rotate: '-90deg' }] },
  unlit: Platform.select({
    web: { opacity: 0.6, filter: 'grayscale(1) brightness(0.72)' } as object,
    default: { opacity: 0.35 },
  }),
  state: {
    marginTop: 12,
    marginBottom: -4,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13,
    lineHeight: 18,
    color: 'rgba(245,235,220,0.72)',
    textAlign: 'center',
  },
  yours: { color: '#f08a4b' },
});
