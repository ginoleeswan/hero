// The other families, each in a window of its own, and the names of whichever nobody in has
// been painted.
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import type { HouseSearchResult } from '../../../lib/db/houses';
import faces from '../../../lib/family/houseFaces.json';
import { Text } from '../../ui/Text';
import { Window } from './Window';

const FACES = faces as Record<string, string[] | undefined>;
export const facesOf = (slug: string): string[] => FACES[slug] ?? [];
export const pictured = (slug: string): number => facesOf(slug).length;

/** How much of a family there is to know: what they say, or how many of them there are. */
const saidOf = ({ words, memberCount }: HouseSearchResult) =>
  words ? `“${words}”` : `${memberCount} people`;

export function Family({
  house,
  w,
  big = false,
  tall,
  eager,
  onOpen,
}: {
  house: HouseSearchResult;
  w: number;
  /** The one that is shown the most of. */
  big?: boolean;
  /** How high it is, where that is to be the same as what is next to it. */
  tall?: number;
  eager?: boolean;
  onOpen: (slug: string) => void;
}) {
  const people = useMemo(
    () => (FACES[house.slug] ?? []).slice(0, big ? (w > 520 ? 7 : 5) : 3).map((id) => ({ id, name: '' })), // prettier-ignore
    [house.slug, big, w],
  );
  const h = Math.round(tall ?? (big ? w * 0.62 : w * 0.78));
  const over = Math.round(big ? 34 : w * 0.13);
  return (
    <Pressable
      role="link"
      aria-label={`${house.name}, ${house.memberCount} people`}
      onPress={() => onOpen(house.slug)}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        { width: w },
        styles.card,
        hovered && styles.over,
        pressed && styles.pressed,
      ]}
    >
      <Window
        people={people}
        tint={house.sigil_tint ?? COLORS.orange}
        w={w}
        h={h}
        over={over}
        eager={eager}
      />
      <Text style={[styles.name, big && styles.nameBig]} numberOfLines={2}>
        {house.name}
      </Text>
      <Text style={styles.said} numberOfLines={2}>
        {big && house.words ? `${saidOf(house)} · ${house.memberCount} people` : saidOf(house)}
      </Text>
    </Pressable>
  );
}

/** Whoever there is no picture of any of, one under another where a window would be. */
export function Named({
  houses,
  w,
  onOpen,
}: {
  houses: HouseSearchResult[];
  w: number;
  onOpen: (slug: string) => void;
}) {
  return (
    <View style={[styles.names, { width: w }]}>
      {houses.map((h) => (
        <Pressable key={h.slug} role="link" onPress={() => onOpen(h.slug)}>
          {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
            <>
              <Text style={[styles.rowName, hovered && styles.rowOver]}>{h.name}</Text>
              <Text style={styles.said}>{saidOf(h)}</Text>
            </>
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { transitionProperty: 'transform', transitionDuration: '260ms' } as object,
  over: { transform: [{ translateY: -4 }] },
  pressed: { transform: [{ scale: 0.98 }] },
  name: {
    marginTop: 12,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 24,
    color: PAPER_TEXT.primary,
  },
  nameBig: { marginTop: 14, fontSize: 23, lineHeight: 30 },
  said: {
    marginTop: 3,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 21,
    color: PAPER_TEXT.muted,
  },
  names: { justifyContent: 'center', gap: 22 },
  rowName: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 24, color: PAPER_TEXT.primary },
  rowOver: { textDecorationLine: 'underline' },
});
