import { StyleSheet, View } from 'react-native';
import { ProfileLinks } from '../../profile/ProfileLinks';
import { Text } from '../../ui/Text';
import { PAPER_TEXT } from '../../../constants/colors';

function Foot() {
  return (
    <>
      <ProfileLinks />
      <Text style={styles.disclaimer}>
        Unofficial fan app. Not affiliated with or endorsed by Marvel Entertainment, DC Comics, or
        any other publisher.
      </Text>
    </>
  );
}

// The foot of the mobile page.
export const MobileAccountCards = () => (
  <View style={styles.mobile}>
    <Foot />
  </View>
);

// The foot of the desktop sidebar.
export const DesktopAccountCards = () => (
  <View style={styles.desktop}>
    <Foot />
  </View>
);

const styles = StyleSheet.create({
  mobile: { marginHorizontal: 16 },
  desktop: { marginTop: 12 },
  disclaimer: {
    marginTop: 18,
    marginBottom: 12,
    fontFamily: 'Nunito_400Regular',
    fontSize: 11,
    lineHeight: 17,
    color: PAPER_TEXT.muted,
    textAlign: 'center',
  },
});
