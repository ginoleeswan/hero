// How the battle went: the winning squad (drawn by the game, behind this), the
// score, each round side by side, and what to do next.
import { useEffect, useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { COLORS, INK_TEXT } from '../../constants/colors';
import type { ClashSide, Side } from '../../hooks/useClash';
import { track } from '../../lib/analytics';
import { statFor, type Outcome, type Score } from '../../lib/clash/clash';
import type { ClashLayout } from '../../lib/clash/clashLayout';
import { untilNextPacket } from '../../lib/game/packets';
import { buildClashShare } from '../../lib/game/shareGrid';
import { boxStyle } from '../game/packet/GuessField';
import { BALANCED, Rise } from '../game/packet/Rise';
import { Text } from '../ui/Text';
import { TEST_ART, faceUrl, testIcon } from './clashArt';

const isWeb = Platform.OS === 'web';

/** "7 h 12 min", to the minute. */
function useCountdown(): string {
  const [ms, setMs] = useState(() => untilNextPacket());
  useEffect(() => {
    const id = setInterval(() => setMs(untilNextPacket()), 20_000);
    return () => clearInterval(id);
  }, []);
  const minutes = Math.ceil(ms / 60_000);
  const h = Math.floor(minutes / 60);
  return h > 0 ? `${h} h ${minutes % 60} min` : `${minutes} min`;
}

export function headlineFor({ mine, theirs }: Score, them: string): string {
  if (mine === theirs) return `All square, ${mine}–${theirs}`;
  return mine > theirs ? `You won ${mine}–${theirs}` : `${them} won ${theirs}–${mine}`;
}

/** What to make of the score, given the best that hand could have done. */
export function verdictFor({ mine, theirs }: Score, best: number, rounds: number): string {
  if (mine === rounds) return 'Every single round. Flawless.';
  if (mine >= best) return 'Nobody could have done better with that squad.';
  const more = `The best line-up takes ${best}.`;
  if (mine > theirs) return more;
  return mine === theirs ? `So close. ${more}` : `It can be won. ${more}`;
}

export function ClashEnding({
  layout,
  set,
  picks,
  outcomes,
  score,
  best,
  link,
  daily,
  still,
  onAgain,
  onBuild,
  buildLabel,
}: {
  layout: ClashLayout;
  set: ClashSide;
  picks: number[];
  outcomes: Outcome[];
  score: Score;
  best: number;
  link: string;
  daily: boolean;
  still: boolean;
  onAgain: (side: Side) => void;
  onBuild: () => void;
  buildLabel: string;
}) {
  const { end, wide } = layout;
  const next = useCountdown();
  const [copied, setCopied] = useState(false);
  const centred = end.align === 'center';
  const title = headlineFor(score, set.theirs.name);
  const size = title.length > 18 ? end.title.size * 0.66 : end.title.size;

  const share = async () => {
    const message = buildClashShare({
      mine: set.mine.name,
      theirs: set.theirs.name,
      outcomes,
      link,
    });
    track('share_started', { surface: 'team_clash', kind: 'link' });
    if (!isWeb) {
      await Share.share({ message }).catch(() => {});
      return;
    }
    // A phone's own share sheet beats a clipboard; a laptop's does not.
    const touch = window.matchMedia('(pointer: coarse)').matches;
    if (touch && typeof navigator.share === 'function') {
      await navigator.share({ text: message }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // the browser refused the clipboard; there is nothing to recover
    }
  };

  return (
    <>
      <View
        pointerEvents="none"
        style={[styles.at, styles.title, centred && styles.centre, boxStyle(end.title)]}
      >
        <Rise still={still} delay={420}>
          <Text
            role="heading"
            aria-level={2}
            style={[
              styles.flame,
              centred && styles.middle,
              BALANCED,
              { fontSize: size, lineHeight: size * 1.2 },
            ]}
          >
            {title}
          </Text>
        </Rise>
      </View>
      <View style={[styles.at, styles.card, boxStyle(end.card)]}>
        <Rise still={still} delay={520}>
          <Text style={[styles.line, wide && styles.lineWide, centred && styles.middle]}>
            {verdictFor(score, best, outcomes.length)}
          </Text>
        </Rise>
        <View style={styles.rounds}>
          {outcomes.map((o, r) => {
            const test = set.plan.tests[r];
            const mine = set.mine.fighters[picks[r]];
            const foe = set.theirs.fighters[set.plan.foes[r]];
            return (
              <Rise key={r} still={still} delay={600 + r * 70} style={styles.round}>
                <View
                  accessible
                  accessibilityLabel={`${TEST_ART[test].label}: ${mine.name} ${statFor(mine, test)}, ${foe.name} ${statFor(foe, test)}`}
                  style={styles.duel}
                >
                  <View
                    style={[styles.face, wide && styles.faceWide, o === 'win' && styles.faceMine]}
                  >
                    <Image
                      source={faceUrl(mine)}
                      style={[styles.faceArt, o === 'loss' && styles.beaten]}
                      contentFit="contain"
                      accessible={false}
                    />
                  </View>
                  <Text style={[styles.score, o === 'loss' && styles.beaten]}>
                    {statFor(mine, test)}
                  </Text>
                  <Image
                    source={testIcon(test)}
                    style={styles.icon}
                    contentFit="contain"
                    accessible={false}
                  />
                  <Text style={[styles.score, o === 'win' && styles.beaten]}>
                    {statFor(foe, test)}
                  </Text>
                  <View
                    style={[
                      styles.face,
                      wide && styles.faceWide,
                      o === 'loss' && styles.faceTheirs,
                    ]}
                  >
                    <Image
                      source={faceUrl(foe)}
                      style={[styles.faceArt, styles.mirror, o === 'win' && styles.beaten]}
                      contentFit="contain"
                      accessible={false}
                    />
                  </View>
                </View>
              </Rise>
            );
          })}
        </View>
        <Rise still={still} delay={960} style={styles.buttons}>
          <Pressable
            onPress={() => void share()}
            role="button"
            style={({ pressed }) => [styles.button, styles.solid, pressed && styles.pressed]}
          >
            <Text style={styles.solidText}>{copied ? 'Copied' : 'Share'}</Text>
          </Pressable>
          <Pressable
            onPress={() => onAgain(set.side)}
            role="button"
            style={({ pressed }) => [styles.button, styles.outline, pressed && styles.pressed]}
          >
            <Text style={styles.outlineText}>Play again</Text>
          </Pressable>
        </Rise>
        <Rise still={still} delay={1040} style={[styles.links, centred && styles.linksCentred]}>
          <Pressable
            onPress={() => onAgain(set.side === 0 ? 1 : 0)}
            role="button"
            style={styles.link}
          >
            <Text style={styles.linkText} numberOfLines={1}>
              Be {set.theirs.name}
            </Text>
          </Pressable>
          <Pressable onPress={onBuild} role="link" style={styles.link}>
            <Text style={styles.linkText} numberOfLines={1}>
              {buildLabel}
            </Text>
          </Pressable>
        </Rise>
        {daily ? (
          <Rise still={still} delay={1100}>
            <Text style={[styles.next, centred && styles.middle]}>Next battle in {next}</Text>
          </Rise>
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  middle: { textAlign: 'center' },
  centre: { alignItems: 'center' },
  title: { justifyContent: 'flex-end' },
  flame: { fontFamily: 'Flame-Regular', color: INK_TEXT.primary },
  card: { justifyContent: 'flex-start' },
  line: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 17,
    lineHeight: 24,
    color: INK_TEXT.primary,
    ...BALANCED,
  },
  lineWide: { fontSize: 20, lineHeight: 28 },
  rounds: { flexDirection: 'row', gap: 6, marginTop: 12 },
  round: { flex: 1 },
  duel: { alignItems: 'center' },
  face: { width: 50, height: 50, padding: 4, borderRadius: 999 },
  faceWide: { width: 66, height: 66 },
  faceMine: { backgroundColor: COLORS.orange },
  faceTheirs: { backgroundColor: COLORS.blue },
  faceArt: { width: '100%', height: '100%' },
  mirror: { transform: [{ scaleX: -1 }] },
  beaten: { opacity: 0.45 },
  score: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 20,
    color: INK_TEXT.primary,
  },
  icon: { width: 24, height: 24 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 14 },
  button: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.96 }] },
  solid: { backgroundColor: COLORS.beige },
  solidText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 17, color: COLORS.deepNavy },
  outline: { borderWidth: 1.5, borderColor: 'rgba(245,235,220,0.5)' },
  outlineText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 17, color: INK_TEXT.primary },
  links: { flexDirection: 'row', gap: 22, justifyContent: 'flex-start' },
  linksCentred: { justifyContent: 'center' },
  link: { minHeight: 44, justifyContent: 'center', flexShrink: 1 },
  linkText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    color: INK_TEXT.primary,
    textDecorationLine: 'underline',
  },
  next: { fontFamily: 'Nunito_700Bold', fontSize: 14, lineHeight: 20, color: INK_TEXT.muted },
});
