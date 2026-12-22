// "Pick a hero" — the one search box behind the Debate, OG card and ad-link
// forms. Always says what it is doing: searching, nothing matched, or the
// search failed.
import { useState } from 'react';
import { ActivityIndicator, View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, TextInput } from '../../../ui/Text';
import { ACCENT_INK, COLORS } from '../../../../constants/colors';
import { CC } from '../format';
import { RADIUS } from '../../../../constants/tokens';
import { EYEBROW_TYPE, LABEL } from '../../../../design/type';
import { useHeroPickerSearch } from '../../../../hooks/useHeroPickerSearch';
import type { HeroSearchResult } from '../../../../lib/db/heroes';
import { HeroThumb } from '../atoms';

type HoverState = { pressed: boolean; hovered?: boolean };

export function HeroPicker({
  label,
  placeholder = 'Search hero…',
  picked,
  onPick,
}: {
  label?: string;
  placeholder?: string;
  picked: HeroSearchResult | null;
  onPick: (h: HeroSearchResult | null) => void;
}) {
  const [text, setText] = useState('');
  const { results, searching, failed, noMatch, retry } = useHeroPickerSearch(text);

  return (
    <View style={s.field}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      {picked ? (
        <View style={s.box}>
          <HeroThumb uri={picked.portrait_url ?? picked.image_url} size={26} radius={RADIUS.sm} />
          <Text style={s.name} numberOfLines={1}>
            {picked.name}
          </Text>
          <Pressable
            onPress={() => onPick(null)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={`Change ${picked.name}`}
          >
            <Text style={s.change}>Change</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={s.box}>
            <Ionicons name="search" size={14} color={CC.muted} />
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={placeholder}
              placeholderTextColor={CC.muted}
              accessibilityLabel={label ?? placeholder}
              style={[s.input, { outlineStyle: 'none' }] as object}
            />
            {searching ? <ActivityIndicator size="small" color={COLORS.orange} /> : null}
          </View>
          {noMatch ? <Text style={s.note}>No hero matches “{text.trim()}”.</Text> : null}
          {failed ? (
            <Pressable onPress={retry} hitSlop={8} accessibilityRole="button">
              <Text style={s.note}>
                The search didn’t load. <Text style={s.change}>Try again</Text>
              </Text>
            </Pressable>
          ) : null}
          {results.length > 0 ? (
            <View style={s.results}>
              {results.map((r) => (
                <Pressable
                  key={r.id}
                  onPress={() => {
                    onPick(r);
                    setText('');
                  }}
                  accessibilityRole="button"
                  style={({ hovered }: HoverState) => [s.result, hovered && s.resultHover]}
                >
                  <HeroThumb uri={r.portrait_url ?? r.image_url} size={26} radius={RADIUS.sm} />
                  <Text style={s.name} numberOfLines={1}>
                    {r.name}
                  </Text>
                  <Text style={s.publisher} numberOfLines={1}>
                    {r.publisher ?? ''}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  field: { flex: 1, gap: 5, minWidth: 180 },
  label: { ...EYEBROW_TYPE, color: CC.muted },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 11,
    borderRadius: RADIUS.sm,
    backgroundColor: '#efe6d6',
  },
  input: { flex: 1, minWidth: 0, paddingVertical: 10, ...LABEL.md, color: COLORS.black },
  name: { flex: 1, minWidth: 0, ...LABEL.md, color: COLORS.black },
  publisher: { ...LABEL.xs, color: CC.muted, maxWidth: '40%' },
  change: { ...LABEL.sm, color: ACCENT_INK.orange },
  note: { ...LABEL.sm, color: CC.muted },
  results: { borderRadius: RADIUS.sm, backgroundColor: '#fff', overflow: 'hidden' },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  resultHover: { backgroundColor: 'rgba(231,115,51,0.08)' },
});
