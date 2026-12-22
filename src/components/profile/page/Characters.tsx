// Everybody you have saved, as the panels of a comic page.
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, ORANGE_INK } from '../../../constants/colors';
import type { ProfilePageModel } from '../../../hooks/useProfilePage';
import { galleryRows } from '../../../lib/profile/page';
import { Text } from '../../ui/Text';
import { PortraitPanel } from './PortraitPanel';
import { Section } from './Section';

const GAP = 8;

export function Characters({
  page,
  wide,
  room,
}: {
  page: ProfilePageModel;
  wide: boolean;
  /** How wide it can be. */
  room: number;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const { favourites, askToUnsave } = page;
  const rows = useMemo(() => galleryRows(favourites.length + 1, wide), [favourites.length, wide]);
  if (page.loading || favourites.length === 0) return null;
  const starts = rows.map((_, i) => rows.slice(0, i).reduce((n, r) => n + r.length, 0));

  return (
    <Section
      title={favourites.length === 1 ? 'Your character' : `Your ${favourites.length} characters`}
      action={{
        label: editing ? 'Done' : 'Edit',
        role: 'button',
        onPress: () => setEditing((on) => !on),
      }}
    >
      <View style={styles.rows}>
        {rows.map((row, r) => {
          const height = wide ? (row.length > 3 ? 236 : 290) : row.length > 2 ? 158 : 216;
          const parts = row.reduce((sum, n) => sum + n, 0);
          const share = (room - GAP * (row.length - 1)) / parts;
          return (
            <View key={starts[r]} style={styles.row}>
              {row.map((grow, i) => {
                const hero = favourites[starts[r] + i];
                if (hero) {
                  const open = () =>
                    router.push({ pathname: '/character/[id]', params: { id: hero.id } });
                  const remove = () => askToUnsave(hero);
                  return (
                    <PortraitPanel
                      key={hero.id}
                      hero={hero}
                      width={share * grow}
                      height={height}
                      role={editing ? 'button' : 'link'}
                      label={editing ? `Remove ${hero.name}` : hero.name}
                      onPress={editing ? remove : open}
                      onLongPress={remove}
                      corner={
                        editing ? (
                          <View style={styles.cross}>
                            <Ionicons name="close" size={18} color={COLORS.deepNavy} />
                          </View>
                        ) : null
                      }
                    />
                  );
                }
                // The one after the last is a space for another, and a low one if it
                // has the row to itself.
                const alone = row.length === 1;
                return (
                  <Pressable
                    key="add"
                    onPress={() => router.push('/explore')}
                    role="link"
                    accessibilityLabel="Find more characters"
                    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                      styles.add,
                      { width: share * grow, height: alone ? 72 : height },
                      alone && styles.addRow,
                      (pressed || hovered) && styles.addOver,
                    ]}
                  >
                    <Ionicons name="add" size={24} color={ORANGE_INK} />
                    <Text style={styles.addText}>Add another</Text>
                  </Pressable>
                );
              })}
            </View>
          );
        })}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  rows: { gap: GAP },
  row: { flexDirection: 'row', gap: GAP },
  cross: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 34,
    height: 34,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.beige,
  },
  add: {
    borderRadius: 16,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: 'rgba(231,115,51,0.1)',
  },
  addRow: { flexDirection: 'row' },
  addOver: { backgroundColor: 'rgba(231,115,51,0.18)' },
  addText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: ORANGE_INK },
});
