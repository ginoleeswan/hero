// An event in a lit window: whoever everybody was looking up while it was on, or its own mark
// where none of them have been painted.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS } from '../../../constants/colors';
import { brandForEvent, fitMark } from '../../../constants/eventBrands';
import { lightOf } from '../../../lib/debate/light';
import shorn from '../../../lib/debate/shorn.json';
import { sits } from '../../../lib/family/portrait';
import { ink, lamp } from '../../landing/light';
import { Text } from '../../ui/Text';
import { Window } from '../house/Window';

export interface Somebody {
  heroId: string;
  name: string;
}

/** How much of the back of somebody stops dead at the side of their painting, in heads. */
const SHORN = shorn as Record<string, number>;
/** Shang-Chi's painting has red marks over his head that came with him when he was cut out. */
const MARKED = new Set(['587']);
/** Whether they can be stood up on nothing, with the back of them there to be seen. */
export const stood = (id: string): boolean => sits(id) && !MARKED.has(id) && (SHORN[id] ?? 0) < 0.4;

/** Those of them there is a picture of that can be stood up. */
export const standing = (who: readonly Somebody[]) =>
  who.filter((p) => stood(p.heroId)).map((p) => ({ id: p.heroId, name: p.name }));

export function Lit({
  slug,
  tint,
  who = [],
  w,
  h,
  over = 0,
  year,
  eager,
}: {
  slug: string;
  tint: string;
  who?: readonly Somebody[];
  w: number;
  h: number;
  /** For the tops of their heads, and kept for them where there are none. */
  over?: number;
  /** Which one of them it is, where its mark is already over all of them. */
  year?: string;
  eager?: boolean;
}) {
  const people = useMemo(() => standing(who), [who]);
  if (people.length > 0) {
    return <Window people={people} tint={tint} w={w} h={h} over={over} eager={eager} />;
  }
  const brand = brandForEvent(slug);
  const mark = brand ? fitMark(brand, w * 0.62, h * 0.46) : null;
  return (
    <View style={{ width: w, height: h + over }}>
      <View
        style={[
          styles.window,
          { height: h, backgroundImage: lamp('50% 46%', `${w * 0.74}px ${h * 0.98}px`, lightOf(tint)) } as object, // prettier-ignore
        ]}
      >
        {year ? (
          <Text style={[styles.year, { fontSize: h * 0.4, lineHeight: h * 0.5 }]}>{year}</Text>
        ) : brand && mark ? (
          <brand.mark width={mark.width} height={mark.height} color={COLORS.beige} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  year: { fontFamily: 'Flame-Regular', color: COLORS.beige },
  window: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ink(1),
  },
});
