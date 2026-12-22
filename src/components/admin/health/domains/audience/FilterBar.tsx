// What the Visitors page is filtered by, floating over the page.
//
// The rows that set a filter are screens away from the Sessions list it
// applies to, so tapping "Germany" used to change nothing you could see. This
// answers on the spot: how many sessions match, one chip per filter to take it
// off again, and a jump to the list.
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../../../ui/Text';
import { COLORS } from '../../../../../constants/colors';
import { RADIUS } from '../../../../../constants/tokens';
import { LABEL } from '../../../../../design/type';
import type { SessionFilters } from '../../../../../lib/db/audience';

export interface ActiveFilter {
  key: keyof SessionFilters;
  label: string;
}

export function FilterBar({
  filters,
  status,
  narrow,
  onRemove,
  onClear,
  onShow,
}: {
  filters: ActiveFilter[];
  /** 'loading', 'failed', or how many sessions match ("12", "25+"). */
  status: string;
  narrow: boolean;
  onRemove: (key: keyof SessionFilters) => void;
  onClear: () => void;
  onShow: () => void;
}) {
  return (
    <View style={[s.wrap, narrow && s.wrapNarrow]} pointerEvents="box-none">
      <View style={s.bar}>
        {status === 'loading' ? (
          <ActivityIndicator size="small" color={COLORS.orange} />
        ) : (
          <Text style={s.count}>
            {status === 'failed'
              ? 'Couldn’t load the matches'
              : `${status} ${status === '1' ? 'session' : 'sessions'}`}
          </Text>
        )}
        <View style={s.chips}>
          {filters.map((f) => (
            <Pressable
              key={f.key}
              onPress={() => onRemove(f.key)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Remove filter ${f.label}`}
              style={s.chip}
            >
              <Text style={s.chipText} numberOfLines={1}>
                {f.label}
              </Text>
              <Ionicons name="close" size={12} color="#fff" />
            </Pressable>
          ))}
        </View>
        <Pressable onPress={onShow} hitSlop={8} accessibilityRole="button" style={s.show}>
          <Text style={s.showText}>See them</Text>
        </Pressable>
        <Pressable onPress={onClear} hitSlop={8} accessibilityRole="button">
          <Text style={s.clear}>Clear all</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 20,
    zIndex: 40,
    alignItems: 'center',
    paddingHorizontal: 12,
  } as object,
  // Above the phone's tab bar.
  wrapNarrow: { bottom: 'calc(env(safe-area-inset-bottom) + 78px)' } as object,
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    maxWidth: '100%',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: RADIUS.lg,
    backgroundColor: '#10242e',
    boxShadow: '0 0 0 1px rgba(231,115,51,0.4), 0 14px 34px -10px rgba(6,14,20,0.8)',
  } as object,
  count: { ...LABEL.md, color: '#fff', fontVariant: ['tabular-nums'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: 220,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  chipText: { ...LABEL.sm, color: '#fff' },
  show: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.orange,
  },
  showText: { ...LABEL.sm, color: '#fff' },
  clear: { ...LABEL.sm, color: 'rgba(255,255,255,0.75)' },
});
