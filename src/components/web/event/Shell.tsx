// What the page of an event and the page of one of its years are both in, and what is there when
// there is nothing to put in it: it is still coming, it was never there, or it would not come.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { INK_TEXT, COLORS } from '../../../constants/colors';
import { CallButton } from '../../landing/CallButton';
import { INK } from '../../landing/light';
import { Text } from '../../ui/Text';
import { PaperSheet } from '../../ui/PaperSheet';
import { PageEndCap } from '../PageEndCap';

export function Shell({ children }: { children: ReactNode }) {
  return (
    <View style={styles.page}>
      {children}
      <PageEndCap sheetFoot={false} />
    </View>
  );
}

export function Waiting({ height }: { height: number }) {
  return (
    <View style={styles.page} aria-busy>
      <View style={{ height: Math.max(560, height * 0.8) }} />
      <PaperSheet style={styles.rest}>{null}</PaperSheet>
    </View>
  );
}

export function Nothing({
  title,
  said,
  label,
  onPress,
  role = 'link',
}: {
  title: string;
  said: string;
  label: string;
  onPress: () => void;
  role?: 'link' | 'button';
}) {
  return (
    <Shell>
      <View style={styles.nothing}>
        <Text role="heading" aria-level={1} style={styles.title}>
          {title}
        </Text>
        <Text style={styles.said}>{said}</Text>
        <CallButton label={label} onPress={onPress} role={role} />
      </View>
    </Shell>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', minHeight: '100lvh', backgroundColor: INK, overflowX: 'clip' } as object,
  rest: { minHeight: '70lvh' } as object,
  nothing: {
    minHeight: '78vh',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  } as object,
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 38,
    lineHeight: 47,
    color: COLORS.beige,
    textAlign: 'center',
  },
  said: {
    marginTop: 8,
    marginBottom: 26,
    maxWidth: 420,
    fontFamily: 'FlameSans-Regular',
    fontSize: 18,
    lineHeight: 26,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
});
