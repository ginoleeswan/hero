// The villains the most people have for an enemy, each up out of a window on to their own
// light. Pick one and you choose who faces them.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import type { FearedVillain } from '../../../lib/db/heroes';
import { lightOf } from '../../../lib/debate/light';
import { atSide, backOf, frontOf, looksOf, stand, topOf, whole } from '../../../lib/debate/stand';
import { groundOf } from '../../../lib/profile/star';
import { faceUri } from '../../film/faceUri';
import { boxStyle } from '../../game/packet/GuessField';
import { HeroImage } from '../../HeroImage';
import { INK, ink, lamp } from '../../landing/light';
import { Text } from '../../ui/Text';
import { wornOf } from '../../versus/worn';

const SIZE = { wide: { w: 220, h: 300 }, narrow: { w: 172, h: 244 } };
/** How far down the window starts, for how tall all of it is. */
const SILL = 0.19;

function Villain({
  villain,
  w,
  h,
  onPress,
}: {
  villain: FearedVillain;
  w: number;
  h: number;
  onPress: () => void;
}) {
  const [over, setOver] = useState(false);
  const { id, name } = villain;
  const looks = looksOf(id);
  const sill = Math.round(h * SILL);
  const tall = topOf(id);
  // With room in front of their nose, and all of the back of their head in the window.
  const nose = w * 0.82;
  const place = (up: boolean) => {
    const head = up
      ? Math.min(w * 0.5, (h * 0.45) / Math.max(1.2, tall), (nose - 5) / backOf(id))
      : Math.min(w * 0.42, (h - sill) / (tall + 1.4));
    const at = nose - head * frontOf(id);
    const x = looks === 'right' ? at : w - at;
    const spot = stand(id, { x, y: up ? h * 0.47 : sill + 8 + head * tall, size: head, looks });
    return spot && atSide(spot, w, looks);
  };
  const first = whole(id) ? place(true) : null;
  const out = first !== null && !first.cut;
  const spot = out ? first : place(false);
  const eyes = h * 0.47;
  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setOver(true)}
      onHoverOut={() => setOver(false)}
      role="link"
      accessibilityLabel={`Choose who fights ${name}, with ${villain.fearedBy} enemies`}
      style={({ pressed }) => [styles.card, { width: w }, pressed && styles.pressed]}
    >
      <View style={[styles.all, { height: h }]}>
        <View style={[StyleSheet.absoluteFill, styles.window, { top: sill }]}>
          {spot ? (
            <View
              style={[
                StyleSheet.absoluteFill,
                styles.light,
                {
                  opacity: over ? 1 : 0.8,
                  backgroundImage: lamp(
                    `50% ${eyes - sill}px`,
                    `${w * 0.95}px ${h * 0.8}px`,
                    lightOf(groundOf(id)),
                  ),
                } as object,
              ]}
            />
          ) : (
            <HeroImage
              id={id}
              name={name}
              imageUrl={villain.image_url}
              portraitUrl={villain.portrait_url}
              contentFit="cover"
              contentPosition="top"
              style={StyleSheet.absoluteFill}
            />
          )}
        </View>
        {spot ? (
          <View style={[StyleSheet.absoluteFill, !out && [styles.within, { top: sill }]]}>
            <View
              style={[
                styles.at,
                boxStyle(out ? spot : { ...spot, y: spot.y - sill }),
                styles.move,
                over && styles.nearer,
              ]}
            >
              <Image
                source={{ uri: faceUri(id, spot.w) }}
                contentFit="fill"
                style={[StyleSheet.absoluteFill, spot.flip && styles.flip, wornOf(spot)]}
                accessible={false}
              />
            </View>
          </View>
        ) : null}
        <View style={[StyleSheet.absoluteFill, styles.floor]} />
      </View>
      <View style={styles.words}>
        <Text style={[styles.name, over && styles.nameOver]} numberOfLines={2}>
          {name}
        </Text>
        <Text style={styles.enemies}>{villain.fearedBy} enemies</Text>
      </View>
    </Pressable>
  );
}

export function Villains({
  villains,
  wide,
  edge,
  onPick,
}: {
  villains: FearedVillain[];
  wide: boolean;
  edge: number;
  onPick: (villain: FearedVillain) => void;
}) {
  const { w, h } = SIZE[wide ? 'wide' : 'narrow'];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // Only the tops of heads are up there, so there is no need of all of it.
      style={{ marginTop: -Math.round(h * SILL * 0.55) }}
      contentContainerStyle={{ paddingHorizontal: edge, gap: wide ? 24 : 14 }}
    >
      {villains.map((v) => (
        <Villain key={v.id} villain={v} w={w} h={h} onPress={() => onPick(v)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { cursor: 'pointer', transition: 'transform 200ms ease' } as object,
  pressed: { transform: [{ scale: 0.97 }] },
  all: { overflow: 'hidden', borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  window: { overflow: 'hidden', borderRadius: 20, backgroundColor: INK },
  within: { overflow: 'hidden', borderRadius: 20 },
  at: { position: 'absolute' },
  light: { transition: 'opacity 260ms ease' } as object,
  move: { transition: 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1)' } as object,
  nearer: { transform: [{ scale: 1.05 }] },
  flip: { transform: [{ scaleX: -1 }] },
  floor: {
    backgroundImage: `linear-gradient(to bottom, ${ink(0)} 62%, ${ink(0.66)})`,
  } as object,
  words: { marginTop: 12, alignItems: 'center' },
  name: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 29,
    color: PAPER_TEXT.primary,
    textAlign: 'center',
  },
  nameOver: { color: ORANGE_INK },
  enemies: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13.5,
    lineHeight: 19,
    color: PAPER_TEXT.muted,
  },
});
