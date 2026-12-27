// Where the people you like would be, until there are any: what an account is for, in a line.
import { StyleSheet, View } from 'react-native';
import { PAPER_TEXT } from '../../../constants/colors';
import { CallButton } from '../../landing/CallButton';
import { Text } from '../../ui/Text';
import { Section, type Column } from '../character/parts';

export function Join({ c, signedIn, onGo }: { c: Column; signedIn: boolean; onGo: () => void }) {
  return (
    <Section title="Keep the ones you like" c={c}>
      <View style={{ paddingHorizontal: c.edge }}>
        <Text style={styles.words}>
          {signedIn
            ? 'Press the heart on anybody’s page and they’ll be here every time you come back.'
            : 'Make a free account, press the heart on anybody’s page, and they’ll be here every time you come back.'}
        </Text>
        <View style={styles.call}>
          <CallButton
            solid
            tight={!c.wide}
            label={signedIn ? 'Find somebody' : 'Make an account'}
            onPress={onGo}
          />
        </View>
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  words: {
    maxWidth: 520,
    fontFamily: 'Nunito_400Regular',
    fontSize: 15,
    lineHeight: 23,
    color: PAPER_TEXT.primary,
  },
  call: { flexDirection: 'row', marginTop: 18 },
});
