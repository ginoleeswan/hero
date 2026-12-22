// Segmented pill selector for small option sets (batch size, range, status).
// `inset` = a beige track whose selected pill turns white; `solid` = free-standing
// beige pills whose selected one turns navy. `busy` marks the selected pill while
// what it asked for is still on its way, so a tap always gets an answer.
import { ActivityIndicator, View, Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { Text } from '../../../ui/Text';
import { COLORS } from '../../../../constants/colors';
import { CC } from '../format';

export interface PillOption<T> {
  label: string;
  value: T;
  /** How many rows this option would show. */
  count?: number;
}

type HoverState = { pressed: boolean; hovered?: boolean };

export function PillGroup<T extends string | number>({
  options,
  value,
  onChange,
  variant = 'inset',
  busy = false,
  label,
  wrap = false,
  style,
}: {
  options: PillOption<T>[];
  value: T;
  onChange: (v: T) => void;
  variant?: 'inset' | 'solid';
  busy?: boolean;
  /** What the group chooses, for screen readers ("Date range"). */
  label?: string;
  /** Let an `inset` track run onto a second line instead of overflowing. */
  wrap?: boolean;
  style?: ViewStyle | ViewStyle[];
}) {
  const inset = variant === 'inset';
  return (
    <View
      style={[inset ? styles.track : styles.solidRow, wrap && styles.wrap, style as ViewStyle]}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            hitSlop={8}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, busy: on && busy }}
            style={({ hovered }: HoverState) => [
              inset ? styles.insetPill : styles.solidPill,
              hovered && !on && styles.hover,
              on && (inset ? styles.insetOn : styles.solidOn),
            ]}
          >
            {on && busy ? (
              <ActivityIndicator
                size="small"
                color={inset ? COLORS.orange : '#fff'}
                style={styles.spin}
              />
            ) : null}
            <Text
              style={[
                inset ? styles.insetText : styles.solidText,
                on && (inset ? styles.insetTextOn : styles.solidTextOn),
              ]}
            >
              {o.label}
            </Text>
            {o.count != null ? (
              <Text style={[styles.count, on && !inset && styles.countOn]}>
                {o.count.toLocaleString()}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const pill: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 8 };

const styles = StyleSheet.create({
  hover: { backgroundColor: 'rgba(41,60,67,0.1)' },
  spin: { transform: [{ scale: 0.6 }], marginHorizontal: -5, height: 14 },
  // inset
  track: { flexDirection: 'row', backgroundColor: '#efe6d6', borderRadius: 10, padding: 3 },
  wrap: { flexWrap: 'wrap' },
  insetPill: { ...pill, paddingHorizontal: 12, paddingVertical: 6 },
  insetOn: { backgroundColor: '#fff' },
  insetText: { fontFamily: 'Nunito_700Bold', fontSize: 13, color: CC.muted },
  insetTextOn: { color: COLORS.navy },
  // solid
  solidRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  solidPill: { ...pill, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: '#efe6d6' },
  solidOn: { backgroundColor: COLORS.navy },
  solidText: { fontFamily: 'Nunito_700Bold', fontSize: 13, color: COLORS.navy },
  solidTextOn: { color: '#fff' },
  count: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: CC.muted },
  countOn: { color: 'rgba(255,255,255,0.75)' },
});
