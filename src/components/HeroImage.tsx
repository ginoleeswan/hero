import { useState } from 'react';
import type { StyleProp } from 'react-native';
import { Image, ImageContentFit, ImageContentPosition, ImageStyle } from 'expo-image';
import { heroGridImageSource, heroImageSource } from '../constants/heroImages';
import { Unknown } from './ui/Unknown';

interface HeroImageProps {
  /** expo-image fetch priority — 'high' for above-the-fold cards. */
  priority?: 'low' | 'normal' | 'high';
  /** Grid derivative width override (mobile 3-col grids want ~360, not 600). */
  gridWidth?: number;
  id: string | number;
  name: string;
  imageUrl?: string | null;
  portraitUrl?: string | null;
  imageMdUrl?: string | null;
  /** Use the grid (smaller) source chain instead of the full-res detail chain. */
  grid?: boolean;
  /** Same style you'd give the underlying expo-image; fills the card box. */
  style?: StyleProp<ImageStyle>;
  contentFit?: ImageContentFit;
  contentPosition?: ImageContentPosition;
  cachePolicy?: 'none' | 'disk' | 'memory' | 'memory-disk';
  recyclingKey?: string | null;
  transition?: number | null;
  /** BlurHash placeholder shown instantly while the portrait loads (LQIP). */
  blurhash?: string | null;
  /** A lower-res image URI to show while the main source loads — e.g. the
   *  already-cached grid derivative during a card→detail morph, so the portrait
   *  upgrades crisp→crisp instead of flashing through a blur. Takes precedence
   *  over `blurhash`. */
  placeholderUri?: string | null;
  /** Gaussian blur radius for the portrait (used by the daily reveal game). */
  blurRadius?: number;
  /** Where it is nearly all there is on the screen, whoever has no picture stands further back. */
  far?: boolean;
  /** Fires when the portrait loads, or immediately when there is none. */
  onLoad?: () => void;
}

/**
 * Drop-in replacement for the `<Image>` used across hero cards, banners and
 * rails. Renders the portrait when one exists; otherwise (or if the remote
 * image fails to load) fills the same box with somebody behind a mask (`Unknown`).
 *
 * It replaces only the image element, so each call site keeps its own
 * surrounding gradient/name/badge layout untouched.
 */
export function HeroImage({
  id,
  name,
  imageUrl,
  portraitUrl,
  imageMdUrl,
  grid = false,
  style,
  contentFit = 'cover',
  contentPosition = 'center',
  cachePolicy = 'memory-disk',
  recyclingKey,
  transition,
  blurhash,
  placeholderUri,
  blurRadius,
  far,
  onLoad,
  priority,
  gridWidth,
}: HeroImageProps) {
  const [errored, setErrored] = useState(false);

  const source = grid
    ? heroGridImageSource(id, imageUrl, portraitUrl, imageMdUrl, gridWidth)
    : heroImageSource(id, imageUrl, portraitUrl);

  if (!source.uri || errored) return <Unknown style={style} far={far} onLoad={onLoad} />;

  // A cached lower-res URI wins over the blurhash (crisp, not blurred); either
  // shows instantly while the full source loads.
  const placeholder = placeholderUri
    ? { uri: placeholderUri }
    : blurhash
      ? { blurhash }
      : undefined;

  return (
    <Image
      priority={priority}
      source={source}
      contentFit={contentFit}
      contentPosition={contentPosition}
      style={style}
      cachePolicy={cachePolicy}
      recyclingKey={recyclingKey ?? String(id)}
      transition={transition ?? 200}
      placeholder={placeholder}
      placeholderContentFit={contentFit}
      blurRadius={blurRadius}
      onLoad={onLoad}
      onError={(e) => {
        // TEMP DIAGNOSTIC: why does expo-image fail on native? Remove once root-caused.
        console.warn('[HeroImage onError]', source.uri, '::', e?.error ?? e);
        setErrored(true);
      }}
    />
  );
}
