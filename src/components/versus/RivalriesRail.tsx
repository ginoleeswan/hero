// The "Greatest Rivalries" rail on the Arena in the app: two people facing each
// other, their names underneath, and the fight itself behind the card.
import { View, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Text } from '../ui/Text';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, INK_TEXT } from '../../constants/colors';
import { FaceOff } from '../debate/FaceOff';
import type { Rivalry } from '../../lib/db/heroes';
import type { FighterArt } from '../../lib/compareHandoff';

function RivalryCard({ r, onPress }: { r: Rivalry; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${r.a.name} versus ${r.b.name}`}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <FaceOff a={r.a} b={r.b} height={CARD_H} />
      <LinearGradient
        colors={['transparent', 'rgba(8,12,24,0.9)']}
        locations={[0.5, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <Text style={styles.label} numberOfLines={1}>
        {r.a.name} vs {r.b.name}
      </Text>
    </Pressable>
  );
}

export function RivalriesRail({
  rivalries,
  onOpen,
  /** Suppress the built-in heading when the surrounding section supplies one —
   *  two headings for one rail is exactly the duplication this hub had. */
  headless = false,
}: {
  rivalries: Rivalry[];
  onOpen: (a: FighterArt, b: FighterArt) => void;
  headless?: boolean;
}) {
  if (rivalries.length === 0) return null;
  return (
    <View>
      {headless ? null : (
        <View style={styles.head}>
          <Text style={styles.heading}>Greatest Rivalries</Text>
          <Text style={styles.sub}>the grudge matches fans want to see</Text>
        </View>
      )}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {rivalries.map((r) => (
          <RivalryCard key={`${r.a.id}-${r.b.id}`} r={r} onPress={() => onOpen(r.a, r.b)} />
        ))}
      </ScrollView>
    </View>
  );
}

const CARD_W = 220;
const CARD_H = 140;

const styles = StyleSheet.create({
  head: { paddingHorizontal: 16, marginBottom: 14 },
  heading: { fontFamily: 'Flame-Regular', fontSize: 22, color: COLORS.beige },
  sub: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 12.5,
    color: INK_TEXT.faint,
    marginTop: 2,
  },
  row: { gap: 12, paddingHorizontal: 16, paddingBottom: 4 },
  card: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.deepNavy,
  },
  cardPressed: { opacity: 0.9 },
  label: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 10,
    textAlign: 'center',
    fontFamily: 'Nunito_700Bold',
    fontSize: 11.5,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
    color: COLORS.beige,
  },
});
