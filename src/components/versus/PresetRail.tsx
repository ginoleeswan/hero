import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { COLORS, INK_TEXT } from '../../constants/colors';
import { SQUADS } from '../../lib/clash/clash';
import { faceUrl } from '../clash/clashArt';
import { Text } from '../ui/Text';

interface Props {
  /** Ids of the five to send to the side being filled. */
  onPick: (heroIds: string[]) => void;
  /** Page inset, so the first squad lines up and the rest run off the edge. */
  inset: number;
  /** 'light' on the paper sheet, 'dark' on the ink stage. */
  tone?: 'light' | 'dark';
}

/** Ready-made squads: one tap puts all five on the side being filled. */
export function PresetRail({ onPick, inset, tone = 'light' }: Props) {
  const dark = tone === 'dark';
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -inset }}
      contentContainerStyle={[styles.row, { paddingHorizontal: inset }]}
    >
      {SQUADS.map((s) => (
        <Pressable
          key={s.id}
          onPress={() => onPick(s.fighters.map((f) => f.id))}
          role="button"
          accessibilityLabel={`Add the whole squad: ${s.name}`}
          style={({ pressed }) => [
            styles.squad,
            dark ? styles.dark : styles.light,
            pressed && styles.pressed,
          ]}
        >
          <View style={styles.faces}>
            {s.fighters.slice(0, 3).map((f, i) => (
              <Image
                key={f.id}
                source={faceUrl(f)}
                style={[styles.face, i > 0 && styles.behind]}
                contentFit="contain"
                accessible={false}
              />
            ))}
          </View>
          <Text style={[styles.name, dark && styles.nameDark]} numberOfLines={1}>
            {s.name}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 10 },
  squad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 52,
    paddingLeft: 8,
    paddingRight: 16,
    borderRadius: 999,
  },
  light: { backgroundColor: 'rgba(255,255,255,0.6)' },
  dark: { backgroundColor: 'rgba(245,235,220,0.08)' },
  pressed: { transform: [{ scale: 0.96 }] },
  faces: { flexDirection: 'row' },
  face: { width: 34, height: 44 },
  behind: { marginLeft: -12 },
  name: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 20, color: COLORS.navy },
  nameDark: { color: INK_TEXT.primary },
});
