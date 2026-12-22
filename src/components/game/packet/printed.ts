// How an album prints the picture you have yet to find: one faint ink, on paper.
import { Platform, type ViewStyle } from 'react-native';

export const PRINTED: ViewStyle = Platform.select({
  web: {
    opacity: 0.34,
    filter: 'grayscale(1) sepia(0.55) hue-rotate(150deg) saturate(1.1)',
    mixBlendMode: 'multiply',
  } as object,
  default: { opacity: 0.26 },
});
