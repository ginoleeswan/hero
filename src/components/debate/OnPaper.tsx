// The two of them in numbers: every test, what each scored, and the way to
// their pages or to somebody else in their place.
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { COLORS, ORANGE_INK, PAPER_TEXT } from '../../constants/colors';
import type { Fighter } from '../../lib/clash/clash';
import type { Round } from '../../lib/debate/debate';
import type { MatchupSide } from '../../lib/home/matchupVote';
import { HeroMonogram } from '../HeroImage';
import { TEST_ART, faceUrl, testIcon } from '../clash/clashArt';
import { PaperCard } from '../ui/PaperCard';
import { Text } from '../ui/Text';

const SIDES: MatchupSide[] = ['a', 'b'];

function Bar({ value, won, side }: { value: number; won: boolean; side: MatchupSide }) {
  return (
    <View style={[styles.track, side === 'a' && styles.trackLeft]}>
      <View style={[styles.fill, won && styles.fillWon, { width: `${value}%` }]} />
    </View>
  );
}

export function OnPaper({
  fighters,
  rounds,
  says,
  wide,
  onHero,
  onSwap,
}: {
  fighters: Record<MatchupSide, Fighter>;
  rounds: Round[];
  says: string;
  wide: boolean;
  onHero: (side: MatchupSide) => void;
  onSwap: (side: MatchupSide) => void;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.words}>
        <Text role="heading" aria-level={2} style={[styles.title, wide && styles.titleWide]}>
          On paper
        </Text>
        {says ? <Text style={styles.says}>{says}</Text> : null}
      </View>
      <PaperCard style={[styles.card, wide && styles.cardWide]}>
        <View style={styles.heads}>
          {SIDES.map((side) => {
            const f = fighters[side];
            const face = faceUrl(f);
            return (
              <View key={side} style={styles.head}>
                <Pressable
                  onPress={() => onHero(side)}
                  role="link"
                  accessibilityLabel={`${f.name}’s page`}
                  style={({ pressed }) => [styles.who, pressed && styles.pressed]}
                >
                  {face ? (
                    <Image
                      source={{ uri: face }}
                      style={[
                        wide ? styles.faceWide : styles.face,
                        f.photo !== undefined && styles.photo,
                        side === 'b' && f.photo === undefined && styles.turned,
                      ]}
                      contentFit={f.photo === undefined ? 'contain' : 'cover'}
                      contentPosition={f.photo === undefined ? 'bottom' : 'top'}
                      accessible={false}
                    />
                  ) : (
                    <HeroMonogram
                      seed={f.id}
                      name={f.name}
                      style={[wide ? styles.faceWide : styles.face, styles.photo]}
                    />
                  )}
                  <Text style={[styles.name, wide && styles.nameWide]} numberOfLines={2}>
                    {f.name}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => onSwap(side)}
                  role="link"
                  accessibilityLabel={`Swap ${f.name} for somebody else`}
                  style={({ pressed }) => [styles.swap, pressed && styles.pressed]}
                >
                  <Text style={styles.swapText}>Swap</Text>
                </Pressable>
              </View>
            );
          })}
        </View>
        {rounds.map(({ test, a, b, to }) => {
          const label = test === 'skill' ? 'Skill' : TEST_ART[test].label;
          return (
            <View
              key={test}
              accessible
              accessibilityLabel={`${label}: ${fighters.a.name} ${a}, ${fighters.b.name} ${b}`}
              style={styles.row}
            >
              <Text style={[styles.number, to === 'b' && styles.numberLost]}>{a}</Text>
              <Bar value={a} won={to !== 'b'} side="a" />
              <View style={[styles.test, wide && styles.testWide]}>
                <Image
                  source={{ uri: testIcon(test) }}
                  style={wide ? styles.iconWide : styles.icon}
                  contentFit="contain"
                  accessible={false}
                />
                <Text style={styles.label} numberOfLines={1}>
                  {label}
                </Text>
              </View>
              <Bar value={b} won={to !== 'a'} side="b" />
              <Text style={[styles.number, styles.numberRight, to === 'a' && styles.numberLost]}>
                {b}
              </Text>
            </View>
          );
        })}
      </PaperCard>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 18 },
  words: { gap: 4 },
  title: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 30, color: COLORS.navy },
  titleWide: { fontSize: 30, lineHeight: 38 },
  says: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 15,
    lineHeight: 22,
    color: PAPER_TEXT.muted,
  },
  card: { gap: 10, paddingVertical: 20, borderRadius: 20 },
  cardWide: { gap: 14, paddingVertical: 32, paddingHorizontal: 36, borderRadius: 24 },
  heads: { flexDirection: 'row', gap: 16, marginBottom: 6 },
  head: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  who: { alignItems: 'center', gap: 8 },
  face: { width: 92, height: 92 },
  faceWide: { width: 132, height: 132 },
  photo: { width: 72, borderRadius: 12, overflow: 'hidden' },
  turned: { transform: [{ scaleX: -1 }] },
  name: {
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 23,
    color: COLORS.navy,
    textAlign: 'center',
  },
  nameWide: { fontSize: 23, lineHeight: 30 },
  swap: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' },
  swapText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: ORANGE_INK },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  number: {
    width: 44,
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 30,
    color: COLORS.navy,
  },
  numberRight: { textAlign: 'right' },
  numberLost: { color: PAPER_TEXT.faint },
  track: {
    flex: 1,
    height: 12,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(41,60,67,0.06)',
  },
  trackLeft: { alignItems: 'flex-end' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: 'rgba(41,60,67,0.24)' },
  fillWon: { backgroundColor: COLORS.navy },
  test: { width: 72, alignItems: 'center' },
  testWide: { width: 104 },
  icon: { width: 38, height: 38 },
  iconWide: { width: 48, height: 48 },
  label: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
    lineHeight: 16,
    color: PAPER_TEXT.muted,
  },
  pressed: { opacity: 0.6 },
});
