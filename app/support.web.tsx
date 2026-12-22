// app/support.web.tsx
import { View, Pressable, StyleSheet } from 'react-native';
import { Text } from '../src/components/ui/Text';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, SURFACE, PAPER_TEXT } from '../src/constants/colors';
import { useScreenChrome } from '../src/hooks/useScreenChrome';
import { StageHeader } from '../src/components/StageHeader';
import { SectionShell } from '../src/components/profile/SectionShell';
import { openKofi } from '../src/lib/support/kofi';
import { PageEndCap } from '../src/components/web/PageEndCap';
import { SeoHead } from '../src/components/web/SeoHead';

const TIERS = [
  { icon: 'cafe' as const, label: 'Coffee', amount: '$3' },
  { icon: 'heart' as const, label: 'Fan', amount: '$10' },
  { icon: 'star' as const, label: 'Champion', amount: '$25' },
];

export default function WebSupportScreen() {
  const router = useRouter();
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });

  return (
    <View style={styles.root}>
      <SeoHead
        title="Support Mythique"
        description="Help keep Mythique free and online."
        path="/support"
      />

      <StageHeader title="Support Mythique" onBack={() => router.back()} maxWidth={640} />
      <View style={styles.column}>
        <SectionShell title="Why support?">
          <Text style={styles.body}>
            Mythique is a free, unofficial fan encyclopedia built by one person. No ads, no paywall
            — just heroes. If it’s brought you a bit of joy, a coffee keeps it alive.
          </Text>
        </SectionShell>

        <SectionShell title="Ways to help">
          <View style={styles.tierRow}>
            {TIERS.map((t) => (
              <Pressable
                key={t.label}
                onPress={openKofi}
                style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
                  styles.tier,
                  hovered && (styles.tierHover as object),
                ]}
              >
                <Ionicons name={t.icon} size={20} color={COLORS.orange} style={styles.tierIcon} />
                <Text style={styles.tierLabel}>{t.label}</Text>
                <Text style={styles.tierAmount}>{t.amount}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.note}>Amounts are suggestions — Ko-fi lets you choose.</Text>
          <Pressable
            onPress={openKofi}
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
              styles.primary,
              hovered && (styles.primaryHover as object),
            ]}
          >
            <Ionicons name="cafe" size={16} color="#fff" />
            <Text style={styles.primaryText}>Buy me a coffee</Text>
          </Pressable>
        </SectionShell>

        <Text style={styles.thanks}>Thank you — it genuinely means a lot.</Text>
      </View>

      {/* Close the paper sheet onto the ink floor (constant-ink chrome). */}
      <PageEndCap />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { minHeight: '100lvh', backgroundColor: COLORS.beige } as object,
  column: {
    maxWidth: 640,
    alignSelf: 'center',
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 26,
    paddingBottom: 48,
  } as object,
  body: { fontFamily: 'Nunito_400Regular', fontSize: 14, lineHeight: 21, color: PAPER_TEXT.faint },
  tierRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  tier: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#fbf3ea',
    borderWidth: 1,
    borderColor: '#f0e2d0',
    cursor: 'pointer',
  } as object,
  tierHover: { backgroundColor: '#fdece0', borderColor: COLORS.orange } as object,
  tierIcon: { marginBottom: 2 },
  tierLabel: { fontFamily: 'Nunito_700Bold', fontSize: 13, color: COLORS.navy },
  tierAmount: { fontFamily: 'Nunito_400Regular', fontSize: 12, color: PAPER_TEXT.faint },
  note: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    color: PAPER_TEXT.faint,
    marginBottom: 16,
  },
  primary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    paddingVertical: 13,
    cursor: 'pointer',
  } as object,
  primaryHover: { opacity: 0.92 } as object,
  primaryText: { fontFamily: 'Nunito_700Bold', fontSize: 15, color: '#fff', letterSpacing: 0.3 },
  thanks: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    color: COLORS.navy,
    textAlign: 'center',
    marginTop: 8,
  },
});
