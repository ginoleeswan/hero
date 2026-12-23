// Somebody as they were painted, with the middle of their head at nought, looking right. For
// the two who are being looked at: everybody else in the web is an icon.
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { INK_TEXT } from '../../../constants/colors';
import type { NeighborNode } from '../../../lib/db/heroes/neighborhood';
import { TO_NOSE } from '../../../lib/character/web';
import { stand } from '../../../lib/debate/stand';
import { stands } from '../../../lib/debate/stands';
import { faceUri } from '../../film/faceUri';
import { boxStyle } from '../../game/packet/GuessField';
import { HeroImage } from '../../HeroImage';
import { runOut } from '../../landing/Bust';
import { cutout } from '../../landing/cutout';
import { Text } from '../../ui/Text';

export type Bare = Pick<
  NeighborNode,
  'id' | 'name' | 'avatar_url' | 'portrait_url' | 'image_url' | 'image_md_url'
>;

const DOWN = 1.12;

export const Body = memo(function Body({
  who,
  size,
  looks,
}: {
  who: Bare;
  size: number;
  looks: 'left' | 'right';
}) {
  const nose = (looks === 'right' ? 1 : -1) * size * TO_NOSE;
  const spot = stands(who.id) ? stand(who.id, { x: nose, y: 0, size, looks }) : null;
  if (spot)
    return (
      <View style={[styles.at, boxStyle(spot)]}>
        <Image
          source={{ uri: faceUri(who.id, spot.w) }}
          placeholder={{ uri: cutout(who.id) }}
          placeholderContentFit="fill"
          contentFit="fill"
          style={[
            StyleSheet.absoluteFill,
            spot.flip && styles.flip,
            runOut(size * DOWN - spot.y, spot.h, spot.painted),
          ]}
          accessible={false}
        />
      </View>
    );
  const box = { left: -size * 0.72, top: -size * 0.95, width: size * 1.44, height: size * 1.95 };
  return (
    <View style={[styles.at, styles.window, box]}>
      {who.portrait_url ? (
        <HeroImage
          id={who.id}
          name={who.name}
          imageUrl={who.image_url}
          portraitUrl={who.portrait_url}
          imageMdUrl={who.image_md_url}
          grid
          contentFit="cover"
          contentPosition="top"
          style={StyleSheet.absoluteFill}
        />
      ) : (
        // Nobody has painted them, and a grey head is nobody. It is their name that is there.
        <Text style={styles.initial}>{who.name.replace(/^the /i, '').charAt(0)}</Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  flip: { transform: [{ scaleX: -1 }] },
  window: {
    borderRadius: 24,
    borderCurve: 'continuous',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(245,235,220,0.12)',
  },
  initial: { fontFamily: 'Flame-Regular', fontSize: 46, lineHeight: 58, color: INK_TEXT.muted },
});
