import { StyleSheet } from 'react-native';
import { Text } from '../ui/Text';

/**
 * The page's main heading where the design shows a logo or a picture instead of words. Screen
 * readers and search engines get it, and nobody sees it.
 */
export function PageHeading({ children }: { children: string }) {
  return (
    <Text role="heading" aria-level={1} style={styles.hidden}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  hidden: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
});
