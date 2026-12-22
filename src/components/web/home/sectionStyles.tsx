import { StyleSheet } from 'react-native';
import { COLORS, EYEBROW_ON_PAPER, PAPER_TEXT } from '../../../constants/colors';

// The chapter heading on Explore's beige canvas, shared by the Library and
// Arena sections so each value is defined exactly once.
//
// A .tsx with no JSX on purpose: `yarn check:ui` scans .tsx files only, and
// these literals belong in its design-scale counts.
export const sectionStyles = StyleSheet.create({
  // "Browse the Universe" chapter break between the dynamic zone and the library.
  // Positive top gap, not a negative pull-up: the section header sits below the
  // sponsor slot (and, for supporters who see no slot, below the row above). The
  // old marginTop:-36 was tuned for a since-changed predecessor and yanked
  // "Greatest Rivalries" up over the sponsor card.
  browseHead: { paddingBottom: 30, marginTop: 24 } as object,
  browseKicker: {
    ...EYEBROW_ON_PAPER,
    letterSpacing: 2.5,
    marginBottom: 4,
  } as object,
  browseTitle: {
    fontFamily: 'Flame-Regular',
    fontSize: 40,
    color: COLORS.navy,
    lineHeight: 42,
  } as object,
  browseTitleMobile: {
    fontSize: 30,
    lineHeight: 32,
  } as object,
  browseSubtitle: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 14,
    color: PAPER_TEXT.faint,
    lineHeight: 19,
    marginTop: 6,
    maxWidth: 560,
  } as object,
});
