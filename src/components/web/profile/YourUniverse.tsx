import { View, StyleSheet } from 'react-native';
import { Text } from '../../ui/Text';
import { SectionShell } from '../../profile/SectionShell';
import { TasteMixBar } from '../../profile/TasteMixBar';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { pageStyles } from './pageStyles';
import type { ProfilePageModel } from './types';

export function MobileUniverse({
  taste,
  tasteAlignment,
  tasteTopUniverse,
  tasteChips,
  tasteFootnote,
}: Pick<
  ProfilePageModel,
  'taste' | 'tasteAlignment' | 'tasteTopUniverse' | 'tasteChips' | 'tasteFootnote'
>) {
  return (
    <SectionShell title="Your Universe" style={pageStyles.shellGutter}>
      <View style={mob.tasteReadout}>
        {!!tasteAlignment && (
          <View style={mob.tasteFacet}>
            <Text style={mob.tasteFacetLabel}>Leans</Text>
            <Text style={mob.tasteFacetValue}>{tasteAlignment}</Text>
          </View>
        )}
        {!!tasteTopUniverse && (
          <View style={mob.tasteFacet}>
            <Text style={mob.tasteFacetLabel}>Top universe</Text>
            <Text style={mob.tasteFacetValue}>{tasteTopUniverse}</Text>
          </View>
        )}
      </View>
      {!!taste && <TasteMixBar facets={taste.publishers} />}
      {tasteChips.length > 0 && (
        <>
          <Text style={mob.tasteEyebrow}>Favourite franchises</Text>
          <View style={mob.tasteChipRow}>
            {tasteChips.map((c) => (
              <View key={c} style={mob.tasteChip}>
                <Text style={mob.tasteChipText}>{c}</Text>
              </View>
            ))}
          </View>
        </>
      )}
      <Text style={mob.tasteFootnote}>{tasteFootnote}</Text>
    </SectionShell>
  );
}

export function DesktopUniverse({
  taste,
  tasteAlignment,
  tasteTopUniverse,
  tasteChips,
  tasteFootnote,
}: Pick<
  ProfilePageModel,
  'taste' | 'tasteAlignment' | 'tasteTopUniverse' | 'tasteChips' | 'tasteFootnote'
>) {
  return (
    <SectionShell title="Your Universe">
      <View style={desk.tasteReadout}>
        {!!tasteAlignment && (
          <View style={desk.tasteFacet}>
            <Text style={desk.tasteFacetLabel}>Leans</Text>
            <Text style={desk.tasteFacetValue}>{tasteAlignment}</Text>
          </View>
        )}
        {!!tasteTopUniverse && (
          <View style={desk.tasteFacet}>
            <Text style={desk.tasteFacetLabel}>Top universe</Text>
            <Text style={desk.tasteFacetValue}>{tasteTopUniverse}</Text>
          </View>
        )}
      </View>
      {!!taste && <TasteMixBar facets={taste.publishers} />}
      {tasteChips.length > 0 && (
        <>
          <Text style={desk.tasteEyebrow}>Favourite franchises</Text>
          <View style={desk.tasteChipRow}>
            {tasteChips.map((c) => (
              <View key={c} style={desk.tasteChip}>
                <Text style={desk.tasteChipText}>{c}</Text>
              </View>
            ))}
          </View>
        </>
      )}
      <Text style={desk.tasteFootnote}>{tasteFootnote}</Text>
    </SectionShell>
  );
}

const mob = StyleSheet.create({
  // Your Universe
  tasteReadout: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  tasteFacet: {
    flex: 1,
    backgroundColor: '#fbf3ea',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f0e2d0',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  tasteFacetLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: PAPER_TEXT.faint,
    marginBottom: 3,
  } as object,
  tasteFacetValue: {
    fontFamily: 'Flame-Regular',
    fontSize: 17,
    lineHeight: 22,
    color: COLORS.navy,
  },
  tasteEyebrow: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10.5,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: PAPER_TEXT.faint,
    marginBottom: 9,
  } as object,
  tasteChipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tasteChip: {
    backgroundColor: '#fbf4ec',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#efe1cf',
  },
  tasteChipText: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: COLORS.navy },
  tasteFootnote: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    color: PAPER_TEXT.faint,
    marginTop: 12,
  },
});

const desk = StyleSheet.create({
  // Your Universe
  tasteReadout: { flexDirection: 'row', gap: 10, marginBottom: 18 },
  tasteFacet: {
    flex: 1,
    backgroundColor: '#fbf3ea',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#f0e2d0',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  tasteFacetLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: PAPER_TEXT.faint,
    marginBottom: 4,
  } as object,
  tasteFacetValue: {
    fontFamily: 'Flame-Regular',
    fontSize: 19,
    lineHeight: 24,
    color: COLORS.navy,
  },
  tasteEyebrow: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: PAPER_TEXT.faint,
    marginBottom: 10,
  } as object,
  tasteChipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tasteChip: {
    backgroundColor: '#fbf4ec',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: '#efe1cf',
  },
  tasteChipText: { fontFamily: 'Nunito_700Bold', fontSize: 13, color: COLORS.navy },
  tasteFootnote: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    color: PAPER_TEXT.faint,
    marginTop: 16,
  },
});
