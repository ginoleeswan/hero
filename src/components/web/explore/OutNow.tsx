// Everything there is to watch and read at the moment, on one shelf: you pick which.
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { PAPER_TEXT } from '../../../constants/colors';
import { outNow, type ShelfKey, type Tile } from '../../../lib/home/shelves';
import { POSTER, over } from '../../film/Sections';
import { Text } from '../../ui/Text';
import { Choices, Rail, Section, type Column } from '../character/parts';

const FADE = {
  animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
  animationDuration: 280,
  animationTimingFunction: 'ease-out',
} as object;

export function OutNow({
  from,
  c,
  onOpen,
}: {
  from: Parameters<typeof outNow>[0];
  c: Column;
  onOpen: (tile: Tile, comic: boolean) => void;
}) {
  const still = useReducedMotion();
  const shelves = useMemo(() => outNow(from), [from]);
  const [picked, setPicked] = useState<ShelfKey | null>(null);
  const shelf = shelves.find((s) => s.key === picked) ?? shelves[0];
  if (!shelf) return null;
  const w = POSTER[c.wide ? 'wide' : 'narrow'];
  return (
    <Section title="Out now" c={c}>
      <Choices
        options={shelves.map(({ key, label }) => ({ key, label }))}
        picked={shelf.key}
        onPick={setPicked}
        c={c}
      />
      <Animated.View key={shelf.key} style={still || !picked ? null : FADE}>
        <Rail c={c} gap={c.wide ? 20 : 14}>
          {shelf.tiles.map((t) => (
            <Pressable
              key={t.id}
              role="link"
              accessibilityLabel={[t.title, t.note].filter(Boolean).join(', ')}
              onPress={() => onOpen(t, shelf.key === 'comics')}
              style={(s) => [{ width: w }, ...over(s)]}
            >
              <View style={[styles.poster, { width: w, height: w * 1.5 }]}>
                {t.picture ? (
                  <Image
                    source={{ uri: t.picture }}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    accessible={false}
                  />
                ) : (
                  <Text style={styles.none} numberOfLines={4}>
                    {t.title}
                  </Text>
                )}
              </View>
              <Text style={styles.name} numberOfLines={2}>
                {t.title}
              </Text>
              {t.note ? <Text style={styles.note}>{t.note}</Text> : null}
            </Pressable>
          ))}
        </Rail>
      </Animated.View>
    </Section>
  );
}

const styles = StyleSheet.create({
  poster: {
    borderRadius: 12,
    borderCurve: 'continuous',
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(41,60,67,0.13)',
  },
  none: {
    padding: 14,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 23,
    color: PAPER_TEXT.primary,
  },
  name: {
    marginTop: 10,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 14.5,
    lineHeight: 20,
    color: PAPER_TEXT.primary,
  },
  note: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 18, color: PAPER_TEXT.muted },
});
