// What you like. Each universe has as much of the strip as it has of your attention.
import { StyleSheet, View } from 'react-native';
import { COLORS, INK_TEXT, PAPER_TEXT } from '../../../constants/colors';
import type { ProfilePageModel } from '../../../hooks/useProfilePage';
import { shortPublisher } from '../../../lib/db/taste';
import { fitLine } from '../../../lib/game/fit';
import { tasteLine, tasteParts } from '../../../lib/profile/page';
import { Text } from '../../ui/Text';
import { Section } from './Section';

const PANELS = [
  { ground: COLORS.orange, ink: COLORS.deepNavy },
  { ground: COLORS.navy, ink: INK_TEXT.primary },
  { ground: '#E0A44B', ink: COLORS.deepNavy },
  { ground: '#7a4f39', ink: INK_TEXT.primary },
];
/** Narrower than this and a name goes up it, as on the spine of a comic. */
const NARROW = 24;
/** How much of the spine a name has. */
const SPINE = 76;

export function Taste({ page }: { page: ProfilePageModel }) {
  const { taste, leans, universe, chips } = page;
  if (!taste) return null;
  const parts = tasteParts(taste.publishers, shortPublisher);
  return (
    <Section title="Your taste" line={tasteLine(leans, universe)}>
      {parts.length > 0 ? (
        <View style={styles.strip}>
          {parts.map((p, i) => {
            const { ground, ink } = PANELS[i % PANELS.length];
            return (
              <View
                key={p.name}
                accessibilityLabel={`${p.name}, ${p.pct}%`}
                style={[
                  styles.panel,
                  p.pct < NARROW && styles.thin,
                  { flex: Math.max(p.pct, 18), backgroundColor: ground },
                ]}
              >
                <Text style={[styles.share, p.pct < NARROW && styles.less, { color: ink }]}>
                  {p.pct}%
                </Text>
                {p.pct < NARROW ? (
                  <View style={styles.spine}>
                    <Text
                      style={[styles.up, { color: ink, fontSize: fitLine(p.name, SPINE, 15) }]}
                      numberOfLines={1}
                    >
                      {p.name}
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.name, { color: ink }]} numberOfLines={1}>
                    {p.name}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
      ) : null}
      {chips.length > 0 ? (
        <View style={styles.chips}>
          {chips.map((c) => (
            <View key={c} style={styles.chip}>
              <Text style={styles.chipText}>{c}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', gap: 4, height: 128 },
  panel: {
    minWidth: 0,
    borderRadius: 16,
    borderCurve: 'continuous',
    padding: 12,
    justifyContent: 'space-between',
  },
  thin: { paddingHorizontal: 0, alignItems: 'center' },
  less: { fontSize: 18, lineHeight: 30 },
  share: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 30 },
  name: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 24 },
  spine: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center' },
  up: {
    width: SPINE,
    // Longer than the panel is wide, which is the point of turning it.
    maxWidth: SPINE,
    fontFamily: 'Flame-Regular',
    lineHeight: 20,
    transform: [{ rotate: '-90deg' }],
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chip: {
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 999,
    justifyContent: 'center',
    backgroundColor: 'rgba(41,60,67,0.08)',
  },
  chipText: { fontFamily: 'Nunito_700Bold', fontSize: 13, color: PAPER_TEXT.primary },
});
