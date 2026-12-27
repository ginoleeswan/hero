// The days along the bottom of the cover: everybody who has been on it this week, today's, and
// whoever is tomorrow, who is only a shape.
import { useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import type { CoverDay } from '../../../lib/cover/cover';
import { Text } from '../../ui/Text';
import { IconHead } from './IconHead';

const FACE = 42;

export function Days({
  week,
  on,
  onPick,
}: {
  week: CoverDay[];
  on: number;
  onPick: (i: number) => void;
}) {
  const row = useRef<View>(null);
  const go = (i: number) => {
    if (i < 0 || i >= week.length) return;
    onPick(i);
    (row.current as unknown as HTMLElement | null)?.querySelectorAll<HTMLElement>('[role=tab]')[i]?.focus(); // prettier-ignore
  };
  return (
    <View
      ref={row}
      role="tablist"
      aria-label="This week’s covers"
      style={styles.row}
      {...({
        onKeyDown: (e: { key: string; preventDefault: () => void }) => {
          const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (!by) return;
          e.preventDefault();
          go(on + by);
        },
      } as object)}
    >
      {week.map((day, i) => {
        const picked = i === on;
        const next = day.when === 'next';
        return (
          <Pressable
            key={day.date}
            role="tab"
            aria-selected={picked}
            tabIndex={picked ? 0 : -1}
            accessibilityLabel={
              next ? 'Tomorrow, somebody in the dark' : `${day.label}, ${day.cover.name}`
            }
            onPress={() => onPick(i)}
            style={({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) => [
              styles.day,
              hovered && styles.over,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.stand, picked && styles.up]}>
              <IconHead id={day.cover.id} icon={day.cover.icon} size={FACE} dark={next} />
            </View>
            <Text style={[styles.label, picked && styles.on]}>{day.label}</Text>
            <View style={[styles.mark, picked && styles.marked]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flex: 1 },
  day: {
    flex: 1,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'flex-end',
    cursor: 'pointer',
    transition: 'transform 220ms cubic-bezier(0.16,1,0.3,1)',
  } as object,
  over: { transform: [{ translateY: -3 }] },
  pressed: { transform: [{ scale: 0.95 }] },
  stand: { transition: 'transform 320ms cubic-bezier(0.16,1,0.3,1)' } as object,
  up: { transform: [{ scale: 1.14 }] },
  label: {
    marginTop: 3,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 17,
    color: INK_TEXT.muted,
  },
  on: { fontFamily: 'Nunito_800ExtraBold', color: COLORS.beige },
  mark: { width: 18, height: 3, marginTop: 2, borderRadius: 999 },
  marked: { backgroundColor: COLORS.orange },
});
