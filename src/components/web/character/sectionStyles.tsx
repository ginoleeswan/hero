import { StyleSheet } from 'react-native';
import { COLORS, ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';

// The web character page's section grammar — the desktop white card and the
// mobile sheet's flat sections — shared by every section component in this
// folder so each value is defined exactly once.
//
// A .tsx with no JSX on purpose: `yarn check:ui` scans .tsx files only, and
// these literals belong in its design-scale counts.
export const sectionStyles = StyleSheet.create({
  // Cards
  card: {
    backgroundColor: 'white',
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e8ddd0',
    boxShadow: '0 6px 22px rgba(41,60,67,0.06)',
  } as object,
  cardTitle: {
    fontFamily: 'Flame-Regular',
    fontSize: 11,
    color: ORANGE_INK,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 10,
  },
  cardDivider: { height: 1, backgroundColor: '#ede5da', marginBottom: 14 },
  mBlock: { paddingHorizontal: 20, paddingTop: 18 },
  mSection: { paddingTop: 18 },
  // Pads the title/divider of full-bleed strip sections (Enemies, On Screen) while
  // the strip itself stays edge-to-edge.
  mSectionHead: { paddingHorizontal: 20 },
  mSectionTitle: {
    fontFamily: 'Flame-Regular',
    fontSize: 20,
    color: COLORS.navy,
    textAlign: 'right',
    paddingVertical: 5,
  },
  mSectionDivider: {
    height: 2,
    backgroundColor: COLORS.navy,
    borderRadius: 30,
    marginBottom: 14,
  },
  // External links — the page's quiet footer register.
  linksFooter: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(41,60,67,0.12)',
    paddingTop: 18,
    marginTop: 4,
    gap: 12,
  },
  linksFooterLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: PAPER_TEXT.faint,
  },
});
