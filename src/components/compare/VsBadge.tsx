import { View, StyleSheet } from 'react-native';
import { COLORS } from '../../constants/colors';
import { VsMark } from '../vs/VsMark';

interface VsBadgeProps {
  size?: number;
  /**
   * `glass` — dark translucent disc for the seam between portraits (native).
   * `solid` — opaque navy medallion that reads cleanly on a light surface (web scorecard).
   */
  variant?: 'glass' | 'solid';
}

/** The flat VS logo on a small disc, for a card or a row. A fight with room to
 *  itself gets the painted one (vs/VsClash). */
export function VsBadge({ size = 46, variant = 'glass' }: VsBadgeProps) {
  const solid = variant === 'solid';
  return (
    <View
      style={[
        styles.ring,
        solid && (styles.ringSolid as object),
        { width: size, height: size, borderRadius: size / 2 },
      ]}
    >
      <VsMark width={size * 0.66} />
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11,24,32,0.72)',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: 'rgba(245,235,220,0.45)',
  },
  ringSolid: {
    backgroundColor: COLORS.deepNavy,
    borderColor: 'rgba(245,235,220,0.22)',
    boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
  } as object,
});
