import type { Dispatch, SetStateAction } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { COLORS } from '../../../constants/colors';
import type { EditTarget, ReportTarget } from './types';

// Open invitation to contribute — expands into a small menu of the
// contributions not tied to a section (a fact, or a report).
export function ContributeFooter({
  contributeMenu,
  setContributeMenu,
  setEditTarget,
  setReportCtx,
}: {
  contributeMenu: boolean;
  setContributeMenu: Dispatch<SetStateAction<boolean>>;
  setEditTarget: Dispatch<SetStateAction<EditTarget | null>>;
  setReportCtx: Dispatch<SetStateAction<ReportTarget | null>>;
}) {
  return (
    <View style={styles.contributeFooter as object}>
      <Pressable
        role="button"
        aria-expanded={contributeMenu}
        style={styles.contributeBtn as object}
        onPress={() => setContributeMenu((o) => !o)}
      >
        <Text style={styles.contributeBtnText as object}>Something missing or wrong?</Text>
        <Ionicons
          name={contributeMenu ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={COLORS.navy}
        />
      </Pressable>
      {contributeMenu ? (
        <View style={styles.contributeMenu as object}>
          <Pressable
            style={styles.contributeMenuItem as object}
            onPress={() => {
              setContributeMenu(false);
              setEditTarget({ field: null, current: null });
            }}
          >
            <Ionicons name="bulb-outline" size={17} color={COLORS.navy} />
            <Text style={styles.contributeMenuText as object}>Add a “Did You Know” fact</Text>
          </Pressable>
          <View style={styles.contributeMenuDivider as object} />
          <Pressable
            style={styles.contributeMenuItem as object}
            onPress={() => {
              setContributeMenu(false);
              setReportCtx({ context: 'page' });
            }}
          >
            <Ionicons name="flag-outline" size={17} color={COLORS.navy} />
            <Text style={styles.contributeMenuText as object}>Report a problem</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contributeFooter: { alignItems: 'center', marginTop: 44 } as object,
  contributeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 48,
    paddingHorizontal: 22,
    borderRadius: 999,
    backgroundColor: 'rgba(41,60,67,0.09)',
    cursor: 'pointer',
  } as object,
  contributeBtnText: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    color: COLORS.navy,
  } as object,
  contributeMenu: {
    marginTop: 12,
    width: '100%',
    maxWidth: 340,
    backgroundColor: 'rgba(41,60,67,0.06)',
    borderRadius: 14,
    overflow: 'hidden',
  } as object,
  contributeMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
    cursor: 'pointer',
  } as object,
  contributeMenuText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14.5,
    color: COLORS.navy,
  } as object,
  contributeMenuDivider: {
    height: 1,
    backgroundColor: 'rgba(41,60,67,0.08)',
    marginHorizontal: 16,
  } as object,
});
