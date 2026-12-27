// The stage before anybody is on it: the pre-rendered page does not know what day it is where
// it is being read, or on what.
import { StyleSheet, View } from 'react-native';
import { INK_TEXT } from '../../../constants/colors';
import { INK } from '../../landing/light';
import { Text } from '../../ui/Text';

export function CoverWaiting() {
  return (
    <View style={styles.stage}>
      <Text role="heading" aria-level={1} style={styles.title}>
        Explore every universe
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { height: '100svh', backgroundColor: INK, alignItems: 'center', justifyContent: 'center' } as object,
  title: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 29, color: INK_TEXT.faint, textAlign: 'center' },
}); // prettier-ignore
