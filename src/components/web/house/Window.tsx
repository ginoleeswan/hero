// A family in a lit window, with the tops of their heads out over it.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { lightOf } from '../../../lib/debate/light';
import { inRow, inRows, type Sitter } from '../../../lib/family/portrait';
import { groundOf } from '../../../lib/profile/star';
import type { HousePerson } from '../../../hooks/useHouseTree';
import { ink, lamp } from '../../landing/light';
import { Face, walkerOf } from '../character/FamilyTree';
import { Portrait } from './Portrait';

export function Window({
  people,
  tint,
  w,
  h,
  over,
  looks = 'right',
  eager,
}: {
  /** The best known first. */
  people: Sitter[];
  tint: string;
  w: number;
  h: number;
  /** For the tops of their heads. */
  over: number;
  looks?: 'left' | 'right';
  eager?: boolean;
}) {
  const placed = useMemo(
    () =>
      people.length < 3
        ? inRow(people, { w, h, over, looks }).reverse()
        : inRows(people, { w, h: h + over, top: 2, most: 200, tall: h > w * 0.8 }),
    [people, w, h, over, looks],
  );
  return (
    <View style={{ width: w, height: h + over }}>
      <View
        style={[
          styles.window,
          { height: h, backgroundImage: lamp('50% 42%', `${w * 0.72}px ${h * 0.95}px`, lightOf(tint)) } as object, // prettier-ignore
        ]}
      />
      <View style={styles.clip}>
        <Portrait who={placed} floor={h + over} eager={eager} />
      </View>
    </View>
  );
}

/**
 * One of them, small, for on the dark: a black mask on ink is only a pair of eyes, so there is
 * a light on behind them there too.
 */
export function Lit({ who, w }: { who: HousePerson; w: number }) {
  const up = Math.round(w * 0.1);
  return (
    <View style={{ width: w, height: w + up }} aria-hidden>
      <View
        style={[
          styles.window,
          { height: w, borderRadius: w * 0.26, backgroundImage: lamp('50% 46%', `${w * 0.86}px ${w * 0.9}px`, lightOf(groundOf(who.id))) } as object, // prettier-ignore
        ]}
      />
      <View
        style={{ position: 'absolute', left: w * 0.05, top: up * 0.6, width: w * 0.9, height: w }}
      >
        <Face who={walkerOf(who)!} w={w * 0.9} looks="right" />
      </View>
    </View>
  );
}

const ROUND = 20;
const styles = StyleSheet.create({
  window: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: ROUND,
    backgroundColor: ink(1),
  },
  clip: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    borderBottomLeftRadius: ROUND,
    borderBottomRightRadius: ROUND,
  } as object,
});
