// Anybody at all, for the cover. Search for them, or take one of the well-known ones.
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { useHeroSearchInfinite } from '../../../lib/query/heroQueries';
import { fitLine } from '../../../lib/game/fit';
import type { Star } from '../../../lib/profile/star';
import { Face, Ground } from '../../matchmaker/DeckTile';
import { Sheet } from '../../ui/Sheet';
import { Text, TextInput } from '../../ui/Text';

const COLUMNS = 4;
const GAP = 10;
const PAD = 20;

function Results({ query, onPick }: { query: string; onPick: (star: Star) => void }) {
  const [width, setWidth] = useState(0);
  const search = useHeroSearchInfinite(query, 'All', 'All');
  const people = useMemo(() => search.data?.pages.flat() ?? [], [search.data]);
  const size = Math.floor((width - PAD * 2 - GAP * (COLUMNS - 1)) / COLUMNS);
  return (
    <View style={styles.results} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width === 0 || (search.isPending && people.length === 0) ? (
        <ActivityIndicator color={COLORS.orange} style={styles.wait} />
      ) : (
        <FlatList
          data={people}
          keyExtractor={(h) => h.id}
          numColumns={COLUMNS}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          columnWrapperStyle={styles.line}
          contentContainerStyle={styles.grid}
          initialNumToRender={20}
          onEndReachedThreshold={1}
          onEndReached={() => {
            if (search.hasNextPage && !search.isFetchingNextPage) void search.fetchNextPage();
          }}
          ListEmptyComponent={
            <Text style={styles.none}>
              {search.isError
                ? 'Could not look anybody up. Try again in a moment.'
                : `Nobody here called “${query.trim()}”.`}
            </Text>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => onPick(item)}
              role="button"
              accessibilityLabel={`Put ${item.name} on your cover`}
              style={({ pressed }) => [{ width: size }, pressed && styles.pressed]}
            >
              <View style={[styles.card, { height: size }]}>
                <Ground id={item.id} />
                <Face hero={item} w={size} h={size} still={false} />
              </View>
              <Text
                style={[styles.name, { fontSize: Math.max(10, fitLine(item.name, size, 12)) }]}
                numberOfLines={1}
              >
                {item.name}
              </Text>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

export function StarPicker({
  visible,
  onClose,
  onPick,
}: {
  visible: boolean;
  onClose: () => void;
  onPick: (star: Star) => void;
}) {
  const [text, setText] = useState('');
  const query = useDebouncedValue(text, 200);
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      tone="ink"
      avoidKeyboard
      closer
      label="Who’s your hero?"
    >
      <Text style={styles.title}>Who’s your hero?</Text>
      <View style={styles.field}>
        <Ionicons name="search" size={18} color={INK_TEXT.muted} />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Search every character"
          placeholderTextColor={INK_TEXT.placeholder}
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search every character"
          style={styles.input}
        />
      </View>
      <Results query={query} onPick={onPick} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  title: {
    paddingHorizontal: PAD,
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: INK_TEXT.primary,
    textAlign: 'center',
  },
  field: {
    marginHorizontal: PAD,
    marginTop: 18,
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(245,235,220,0.1)',
  },
  // 16 so that a phone's browser does not zoom in on it.
  input: {
    flex: 1,
    height: 48,
    fontFamily: 'Nunito_400Regular',
    fontSize: 16,
    color: INK_TEXT.primary,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  // Gives way to a keyboard.
  results: { height: 440, flexShrink: 1, marginTop: 18 },
  wait: { marginTop: 80 },
  grid: { paddingHorizontal: PAD, paddingBottom: 12, rowGap: 14 },
  line: { gap: GAP },
  card: { borderRadius: 16, borderCurve: 'continuous', overflow: 'hidden' },
  pressed: { transform: [{ scale: 0.95 }] },
  name: {
    marginTop: 5,
    fontFamily: 'Flame-Regular',
    lineHeight: 18,
    color: INK_TEXT.primary,
    textAlign: 'center',
  },
  none: {
    paddingTop: 60,
    fontFamily: 'Nunito_400Regular',
    fontSize: 15,
    lineHeight: 23,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
});
