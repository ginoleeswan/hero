// How each round went: every test, what each of them scored and who took it, as one
// bar split between their two colours, the way the picture above it is. Until a side
// has been picked it holds its place and gives nothing away.
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, ORANGE_INK, PAPER_TEXT } from '../../constants/colors';
import type { Fighter } from '../../lib/clash/clash';
import { leader, winsFor, type Round } from '../../lib/debate/debate';
import type { MatchupSide } from '../../lib/home/matchupVote';
import { groundOf } from '../../lib/profile/star';
import { TEST_ART, testIcon } from '../clash/clashArt';
import { PaperCard } from '../ui/PaperCard';
import { Text } from '../ui/Text';

const SIDES: MatchupSide[] = ['a', 'b'];
/** However one-sided it was, the other is still on the bar. */
const LEAST = 6;
const SETTLE = cubicBezier(0.22, 1.2, 0.36, 1);

/** Both scores on one bar. Whoever lost the round is the paler of the two. */
function Split({ round, colours }: { round: Round | null; colours: Record<MatchupSide, string> }) {
  const reduced = useReducedMotion();
  const share = round && round.a + round.b > 0 ? (round.a / (round.a + round.b)) * 100 : 50;
  const at = `${Math.max(LEAST, Math.min(100 - LEAST, share))}%` as const;
  const moving = (property: string) =>
    ({
      transitionProperty: property,
      transitionDuration: reduced ? 0 : 620,
      transitionTimingFunction: SETTLE,
    }) as object;
  const half = (side: MatchupSide) => [
    styles.half,
    {
      backgroundColor: colours[side],
      opacity: round ? (round.to === null || round.to === side ? 1 : 0.28) : 0.14,
    },
  ];
  return (
    <View style={styles.track}>
      <Animated.View style={[{ width: at }, moving('width')]}>
        <View style={half('a')} />
      </Animated.View>
      <View style={styles.rest}>
        <View style={half('b')} />
      </View>
      <Animated.View style={[styles.edge, { left: at }, moving('left')]} />
    </View>
  );
}

export function OnPaper({
  fighters,
  rounds,
  open,
  says,
  wide,
  onHero,
  onSwap,
}: {
  fighters: Record<MatchupSide, Fighter>;
  rounds: Round[];
  /** The numbers can be shown. */
  open: boolean;
  says: string;
  wide: boolean;
  onHero: (side: MatchupSide) => void;
  onSwap: (side: MatchupSide) => void;
}) {
  const colours = { a: groundOf(fighters.a.id), b: groundOf(fighters.b.id) };
  const won = open ? leader(rounds) : null;
  return (
    <View style={styles.section}>
      <View style={styles.words}>
        <Text role="heading" aria-level={2} style={[styles.title, wide && styles.titleWide]}>
          Round by round
        </Text>
        {says ? <Text style={styles.says}>{says}</Text> : null}
      </View>
      <PaperCard style={[styles.card, wide && styles.cardWide]}>
        <View style={styles.heads}>
          {SIDES.map((side) => {
            const { name } = fighters[side];
            const end = side === 'b' && styles.right;
            return (
              <View key={side} style={[styles.head, side === 'b' && styles.headRight]}>
                <Pressable
                  onPress={() => onHero(side)}
                  role="link"
                  accessibilityLabel={`${name}’s page`}
                  style={({ pressed }) => pressed && styles.pressed}
                >
                  <Text
                    style={[
                      styles.name,
                      wide && styles.nameWide,
                      end,
                      won !== null && won !== side && styles.lost,
                    ]}
                    numberOfLines={2}
                  >
                    {name}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => onSwap(side)}
                  role="link"
                  accessibilityLabel={`Swap ${name} for somebody else`}
                  style={({ pressed }) => [styles.swap, pressed && styles.pressed]}
                >
                  <Text style={styles.swapText}>Swap</Text>
                </Pressable>
              </View>
            );
          })}
          <Text style={[styles.score, wide && styles.scoreWide]}>
            {open ? `${winsFor(rounds, 'a')}–${winsFor(rounds, 'b')}` : 'vs'}
          </Text>
        </View>
        {rounds.map((round) => {
          const { test, a, b, to } = round;
          const label = test === 'skill' ? 'Skill' : TEST_ART[test].label;
          return (
            <View
              key={test}
              accessible
              accessibilityLabel={
                open ? `${label}: ${fighters.a.name} ${a}, ${fighters.b.name} ${b}` : label
              }
              style={styles.row}
            >
              <View style={styles.facts}>
                <Text style={[styles.number, to === 'b' && styles.lost]}>{open ? a : ''}</Text>
                <View style={styles.test}>
                  <Image
                    source={{ uri: testIcon(test, 30) }}
                    style={styles.icon}
                    contentFit="contain"
                    accessible={false}
                  />
                  <Text style={styles.label} numberOfLines={1}>
                    {label}
                  </Text>
                </View>
                <Text style={[styles.number, styles.right, to === 'a' && styles.lost]}>
                  {open ? b : ''}
                </Text>
              </View>
              <Split round={open ? round : null} colours={colours} />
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
  card: { gap: 18, paddingTop: 18, paddingBottom: 24, paddingHorizontal: 18, borderRadius: 20 },
  cardWide: {
    gap: 24,
    paddingTop: 28,
    paddingBottom: 36,
    paddingHorizontal: 36,
    borderRadius: 24,
  },
  heads: { flexDirection: 'row', justifyContent: 'space-between' },
  /** Leaves the middle for the score, which is laid over it. */
  head: { width: '38%', alignItems: 'flex-start' },
  headRight: { alignItems: 'flex-end' },
  name: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 24, color: COLORS.navy },
  nameWide: { fontSize: 23, lineHeight: 30 },
  right: { textAlign: 'right' },
  lost: { color: PAPER_TEXT.faint },
  score: {
    position: 'absolute',
    left: '38%',
    right: '38%',
    top: -7,
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: COLORS.navy,
    textAlign: 'center',
  },
  scoreWide: { fontSize: 38, lineHeight: 47, top: -8 },
  swap: { minHeight: 44, justifyContent: 'center' },
  swapText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: ORANGE_INK },
  row: { gap: 6 },
  facts: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  number: {
    width: 56,
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 30,
    color: COLORS.navy,
  },
  test: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  icon: { width: 30, height: 30 },
  label: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13.5, lineHeight: 20, color: COLORS.navy },
  track: {
    height: 14,
    flexDirection: 'row',
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: 'rgba(41,60,67,0.06)',
  },
  rest: { flex: 1 },
  half: { flex: 1 },
  /** The same slant as the edge between the paintings. */
  edge: {
    position: 'absolute',
    top: -1,
    bottom: -1,
    width: 4,
    marginLeft: -2,
    backgroundColor: '#fff',
    transform: [{ skewX: '-9deg' }],
  },
  pressed: { opacity: 0.6 },
});
