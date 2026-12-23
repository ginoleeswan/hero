// The villains the most people have for an enemy, each standing in their own light. Pick one
// and you choose who faces them.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import type { FearedVillain } from '../../../lib/db/heroes';
import { lightOf } from '../../../lib/debate/light';
import { looksOf, stand, topOf } from '../../../lib/debate/stand';
import { groundOf } from '../../../lib/profile/star';
import { faceUri } from '../../film/faceUri';
import { boxStyle } from '../../game/packet/GuessField';
import { HeroImage } from '../../HeroImage';
import { ink, lamp } from '../../landing/light';
import { Text } from '../../ui/Text';
import { wornOf } from '../../versus/worn';

const SIZE = { wide: { w: 236, h: 300 }, narrow: { w: 190, h: 246 } };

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
  const head = Math.min(w * 0.44, (h * 0.46) / Math.max(1.2, topOf(id)));
  const eyes = h * 0.49;
  // The nose is off to one side, so that it is their head that is in the middle.
  const spot = stand(id, {
    x: w / 2 + (looks === 'right' ? 1 : -1) * head * 0.56,
    y: eyes,
    size: head,
    looks,
  });
  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => setOver(true)}
      onHoverOut={() => setOver(false)}
      role="link"
      accessibilityLabel={`Choose who fights ${name}, with ${villain.fearedBy} enemies`}
      style={({ pressed }) => [styles.card, { width: w }, pressed && styles.pressed]}
    >
      <View style={[styles.stage, { height: h }]}>
        {spot ? (
          <>
            <View
              style={[
                StyleSheet.absoluteFill,
                styles.light,
                {
                  opacity: over ? 1 : 0.8,
                  backgroundImage: lamp(
                    `50% ${eyes}px`,
                    `${w / 2}px ${eyes}px`,
                    lightOf(groundOf(id)),
                  ),
                } as object,
              ]}
            />
            <View style={[styles.at, boxStyle(spot), styles.move, over && styles.nearer]}>
              <Image
                source={{ uri: faceUri(id, spot.w) }}
                contentFit="fill"
                style={[StyleSheet.absoluteFill, spot.flip && styles.flip, wornOf(spot)]}
                accessible={false}
              />
            </View>
          </>
        ) : (
          <HeroImage
            id={id}
            name={name}
            imageUrl={villain.image_url}
            portraitUrl={villain.portrait_url}
            contentFit="cover"
            contentPosition="top"
            style={[StyleSheet.absoluteFill, styles.painting]}
          />
        )}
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
      contentContainerStyle={{ paddingHorizontal: edge, gap: wide ? 10 : 4 }}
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
  stage: {
    overflow: 'hidden',
    maskImage: 'linear-gradient(to right, transparent, #000 14%, #000 86%, transparent)',
  } as object,
  at: { position: 'absolute' },
  light: { transition: 'opacity 260ms ease' } as object,
  move: { transition: 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1)' } as object,
  nearer: { transform: [{ scale: 1.05 }] },
  flip: { transform: [{ scaleX: -1 }] },
  painting: {
    maskImage: 'radial-gradient(ellipse 50% 50% at 50% 46%, #000 52%, transparent 100%)',
  } as object,
  floor: {
    backgroundImage: `linear-gradient(to bottom, ${ink(0)} 66%, ${ink(0.8)} 88%, ${ink(1)})`,
  } as object,
  /** Up over where they run out. */
  words: { marginTop: -22, alignItems: 'center' },
  name: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 29,
    color: INK_TEXT.primary,
    textAlign: 'center',
  },
  nameOver: { color: COLORS.orange },
  enemies: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13.5,
    lineHeight: 19,
    color: INK_TEXT.muted,
  },
});
