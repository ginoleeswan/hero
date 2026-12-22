// How the battle went: the winning squad (drawn by the game, behind this), the
// score, each round side by side, and what to do next.
import { useEffect, useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { Easing, ZoomIn } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../constants/colors';
import type { ClashSide, Side } from '../../hooks/useClash';
import { track } from '../../lib/analytics';
import { statFor, type Outcome, type Score } from '../../lib/clash/clash';
import { headlineFor, stampFor, verdictFor } from '../../lib/clash/words';
import type { ClashLayout } from '../../lib/clash/clashLayout';
import { untilNextPacket } from '../../lib/game/packets';
import { buildClashShare } from '../../lib/game/shareGrid';
import { boxStyle } from '../game/packet/GuessField';
import { BALANCED, Rise } from '../game/packet/Rise';
import { Text } from '../ui/Text';
import { TEST_ART, faceUrl, stampSticker, testIcon } from './clashArt';
import { fitLine } from '../../lib/game/fit';

const isWeb = Platform.OS === 'web';
/** Past its size and back, the way a sticker is slapped on. */
const LAND = Easing.bezier(0.3, 1.7, 0.5, 1);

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
  onWeek,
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
  /** Present when finishing filled in a slot on the week's chart. */
  onWeek?: () => void;
}) {
  const { end, wide } = layout;
  const next = useCountdown();
  const [copied, setCopied] = useState(false);
  const centred = end.align === 'center';
  /** A short screen, where everything has to be a size smaller to fit. */
  const tight = end.card.h < (wide ? 400 : 330);
  const big = wide && !tight;
  const title = headlineFor(score, set.theirs.name);
  // On one line if it can be read at that size, on two smaller ones if not.
  const oneLine = fitLine(title, end.title.w, end.title.size);
  const size = oneLine > end.title.size * 0.62 ? oneLine : end.title.size * 0.66;

  const stamp = stampFor(score, outcomes.length, [set.mine.fighters, set.theirs.fighters]);
  const stampW = Math.min(end.shot.w * 0.46, 330);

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
      {stamp ? (
        <Animated.View
          pointerEvents="none"
          entering={still ? undefined : ZoomIn.duration(420).delay(1250).easing(LAND)}
          style={[
            styles.at,
            {
              left: end.shot.x + end.shot.w - stampW * (wide ? 0.94 : 1.02),
              top: end.shot.y + end.shot.h - stampW * (wide ? 0.62 : 0.56),
              width: stampW,
              height: stampW * 0.72,
            },
          ]}
        >
          <Image
            source={stampSticker(stamp, stampW)}
            style={styles.stamp}
            contentFit="contain"
            accessible={false}
          />
        </Animated.View>
      ) : null}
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
          <Text
            style={[
              styles.line,
              big && styles.lineWide,
              tight && styles.lineTight,
              centred && styles.middle,
            ]}
          >
            {verdictFor(score, best, outcomes.length)}
          </Text>
        </Rise>
        <View style={[styles.rounds, tight && styles.roundsTight]}>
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
                    style={[
                      styles.face,
                      big && styles.faceWide,
                      tight && !wide && styles.faceTight,
                      o === 'win' && styles.faceMine,
                    ]}
                  >
                    <Image
                      source={faceUrl(mine)}
                      style={[styles.faceArt, o === 'loss' && styles.beaten]}
                      contentFit="cover"
                      contentPosition="top"
                      accessible={false}
                    />
                  </View>
                  <Text style={[styles.score, o === 'loss' && styles.beaten]}>
                    {statFor(mine, test)}
                  </Text>
                  <Image
                    source={testIcon(test, 24)}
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
                      big && styles.faceWide,
                      tight && !wide && styles.faceTight,
                      o === 'loss' && styles.faceTheirs,
                    ]}
                  >
                    <Image
                      source={faceUrl(foe)}
                      style={[styles.faceArt, styles.mirror, o === 'win' && styles.beaten]}
                      contentFit="cover"
                      contentPosition="top"
                      accessible={false}
                    />
                  </View>
                </View>
              </Rise>
            );
          })}
        </View>
        <Rise still={still} delay={960} style={[styles.buttons, tight && styles.buttonsTight]}>
          <Pressable
            onPress={() => void share()}
            role="button"
            style={({ pressed }) => [styles.button, styles.solid, pressed && styles.pressed]}
          >
            <Text style={styles.solidText}>{copied ? 'Copied' : 'Share'}</Text>
          </Pressable>
          <Pressable
            onPress={onWeek ?? (() => onAgain(set.side))}
            role={onWeek ? 'link' : 'button'}
            style={({ pressed }) => [styles.button, styles.outline, pressed && styles.pressed]}
          >
            <Text style={styles.outlineText}>{onWeek ? 'My week' : 'Play again'}</Text>
          </Pressable>
        </Rise>
        <Rise still={still} delay={1040} style={[styles.links, centred && styles.linksCentred]}>
          {onWeek ? (
            <Pressable onPress={() => onAgain(set.side)} role="button" style={styles.link}>
              <Text style={styles.linkText} numberOfLines={1}>
                Play again
              </Text>
            </Pressable>
          ) : null}
          <Pressable
            onPress={() => onAgain(set.side === 0 ? 1 : 0)}
            role="button"
            style={styles.link}
          >
            <Text style={styles.linkText} numberOfLines={1}>
              Swap sides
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
  stamp: { width: '100%', height: '100%', transform: [{ rotate: '-7deg' }] },
  at: { position: 'absolute' },
  middle: { textAlign: 'center' },
  centre: { alignItems: 'center' },
  title: { justifyContent: 'flex-end' },
  flame: { fontFamily: 'Flame-Regular', color: INK_TEXT.primary },
  card: { justifyContent: 'flex-start' },
  line: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 18,
    lineHeight: 24,
    color: INK_TEXT.primary,
    ...BALANCED,
  },
  lineWide: { fontSize: 23, lineHeight: 30 },
  lineTight: { fontSize: 15, lineHeight: 21 },
  rounds: { flexDirection: 'row', gap: 6, marginTop: 12 },
  roundsTight: { marginTop: 8 },
  round: { flex: 1 },
  duel: { alignItems: 'center' },
  face: { width: 50, height: 50, padding: 3, borderRadius: 999 },
  faceWide: { width: 66, height: 66 },
  faceTight: { width: 42, height: 42 },
  faceMine: { backgroundColor: COLORS.orange },
  faceTheirs: { backgroundColor: COLORS.blue },
  faceArt: { width: '100%', height: '100%', borderRadius: 999, backgroundColor: '#24424f' },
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
  buttonsTight: { marginTop: 9 },
  button: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.96 }] },
  solid: { backgroundColor: COLORS.beige },
  solidText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 18, color: COLORS.deepNavy },
  outline: { borderWidth: 1.5, borderColor: 'rgba(245,235,220,0.5)' },
  outlineText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 18, color: INK_TEXT.primary },
  links: { flexDirection: 'row', gap: 22, justifyContent: 'flex-start' },
  linksCentred: { justifyContent: 'center' },
  link: { minHeight: 44, justifyContent: 'center', flexShrink: 1 },
  linkText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    color: INK_TEXT.primary,
    textDecorationLine: 'underline',
  },
  next: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 20, color: INK_TEXT.muted },
});
