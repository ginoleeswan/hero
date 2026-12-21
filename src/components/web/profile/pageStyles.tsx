import { StyleSheet } from 'react-native';
import { COLORS } from '../../../constants/colors';

// Page-level layout shared by the route, the guest page and the section files,
// so each value is defined exactly once.
//
// A .tsx with no JSX on purpose: `yarn check:ui` scans .tsx files only.
export const pageStyles = StyleSheet.create({
  root: { minHeight: '100lvh', backgroundColor: COLORS.beige } as object,
  scroll: { paddingBottom: 0 },
  shellGutter: { marginHorizontal: 16 },
  contentOuter: {
    maxWidth: 1200,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 32,
  } as object,
});
