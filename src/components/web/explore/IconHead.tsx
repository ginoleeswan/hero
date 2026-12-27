// Somebody's face, straight on, with nothing round it. Whoever nobody has drawn an icon of is
// as they were painted, and whoever nobody has painted either is a plain head.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { heroNodeTextureSource } from '../../../constants/heroImages';
import { stands } from '../../../lib/debate/stands';
import { headOf } from '../../../lib/family/heads';
import { cutout } from '../../landing/cutout';
import { HeroImage } from '../../HeroImage';
import { UnknownHead } from '../../ui/Unknown';

export function IconHead({
  id,
  icon,
  size,
  dark = false,
  picture,
}: {
  id: string;
  icon: string | null | undefined;
  size: number;
  /** Only the shape of them. */
  dark?: boolean;
  /** For whoever has never been painted, and has a picture all the same. */
  picture?: { name: string; image_url: string | null; portrait_url?: string | null };
}) {
  const [gone, setGone] = useState<string | null>(null);
  const drawn = heroNodeTextureSource(icon, null, 256)?.uri;
  const uri = [drawn, headOf(id), stands(id) ? cutout(id) : null].find((u) => u && u !== gone);
  if (!uri && (picture?.image_url || picture?.portrait_url))
    return (
      <View
        style={[styles.frame, { width: size * 0.92, height: size * 0.92, margin: size * 0.04 }]}
      >
        <HeroImage
          id={id}
          name={picture.name}
          imageUrl={picture.image_url}
          portraitUrl={picture.portrait_url}
          grid
          contentFit="cover"
          contentPosition="top"
          style={StyleSheet.absoluteFill as object}
        />
      </View>
    );
  if (!uri)
    return (
      <View style={{ width: size, height: size }}>
        <UnknownHead size={size} />
      </View>
    );
  return (
    <Image
      source={{ uri }}
      style={[{ width: size, height: size }, dark && styles.dark]}
      contentFit="contain"
      onError={() => setGone(uri)}
      accessible={false}
    />
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden' },
  /** Lighter than what is behind it, or there is nothing there at all. */
  dark: { filter: 'brightness(0) invert(0.36) sepia(0.2) hue-rotate(150deg)' } as object,
});
