import type { StyleProp } from 'react-native';
import type { ImageStyle } from 'expo-image';

export interface UnknownProps {
  /** The same as the picture there is none of would have had. */
  style?: StyleProp<ImageStyle>;
  /** Stood further back, where it is nearly all there is on the screen. */
  far?: boolean;
  /** For whoever is waiting for a picture, as there is never going to be one. */
  onLoad?: () => void;
}
