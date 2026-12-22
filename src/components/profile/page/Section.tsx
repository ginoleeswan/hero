// One part of the profile, straight on the paper: a heading, what is beside it, and
// whatever it holds. No box round it. The things inside are the things to look at.
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import { Text } from '../../ui/Text';

export function Section({
  title,
  line,
  action,
  children,
}: {
  title: string;
  /** Said once, under the heading. */
  line?: string;
  action?: { label: string; onPress: () => void; role?: 'link' | 'button' };
  children?: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.head}>
        <Text role="heading" aria-level={2} style={styles.title}>
          {title}
        </Text>
        {action ? (
          <Pressable
            onPress={action.onPress}
            role={action.role ?? 'link'}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
              styles.press,
              (pressed || hovered) && styles.dim,
            ]}
          >
            <Text style={styles.action}>{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
      {line ? <Text style={styles.line}>{line}</Text> : null}
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 48 },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 16 },
  title: {
    flexShrink: 1,
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: PAPER_TEXT.primary,
  },
  action: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, lineHeight: 22, color: ORANGE_INK },
  // Room for a thumb, that takes up none: browsers have no hitSlop.
  press: { padding: 11, margin: -11 },
  dim: { opacity: 0.7 },
  line: {
    marginTop: 2,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 24,
    color: PAPER_TEXT.muted,
  },
  body: { marginTop: 16 },
});
