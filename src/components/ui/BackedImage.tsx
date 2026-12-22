// expo-image, for the phone app, with somewhere else to look when Cloudinary fails.
//
// Nothing imports this by name. metro.config.js hands it to every `import { Image } from
// 'expo-image'` in src/ and app/ on a phone, so no screen has to know. The web does the
// same job for every <img> with one script: see src/lib/pictureBackup.ts.
import { forwardRef, useState } from 'react';
import { Image as ExpoImage, type ImageProps } from 'expo-image';
import { SITE_URL } from '../../constants/site';
import { pictureBackup } from '../../lib/pictureBackup';

function addressOf(source: ImageProps['source']): string | null {
  if (typeof source === 'string') return source;
  if (source && typeof source === 'object' && 'uri' in source) return source.uri ?? null;
  return null;
}

const BackedImage = forwardRef<ExpoImage, ImageProps>(function BackedImage(
  { source, onError, ...rest },
  ref,
) {
  // The address that failed, not just that one did: a recycled card moves on to another.
  const [failed, setFailed] = useState<string | null>(null);
  const address = addressOf(source);
  const backup = address ? pictureBackup(address) : null;
  const useBackup = backup !== null && failed === address;

  return (
    <ExpoImage
      ref={ref}
      {...rest}
      source={useBackup ? { uri: SITE_URL + backup } : source}
      onError={(event) => {
        if (backup && !useBackup) setFailed(address);
        else onError?.(event);
      }}
    />
  );
});

/**
 * With expo-image's own `Image.prefetch` and the rest still on it. It is the only thing
 * our code takes from expo-image that exists at run time; the rest are types.
 */
export const Image = Object.assign(BackedImage, {
  prefetch: ExpoImage.prefetch,
  loadAsync: ExpoImage.loadAsync,
  clearMemoryCache: ExpoImage.clearMemoryCache,
  clearDiskCache: ExpoImage.clearDiskCache,
  getCachePathAsync: ExpoImage.getCachePathAsync,
});
