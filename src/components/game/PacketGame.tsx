// "Who's inside?", the daily packet. A foil packet with five stickers on it and
// a hero inside: peel one for a clue, or lose one to a wrong guess, and name
// them while there are still stickers left.
//
// Two layers over one set of numbers. The scene (packet/PacketScene) draws the
// packet and every sticker; this draws the words and the controls over it. Both
// are told where things go by lib/game/packetLayout, and neither measures the
// other. Shared by app/play.tsx and app/play.web.tsx.
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { INK_TEXT, SURFACE } from '../../constants/colors';
import { useDailyPacket } from '../../hooks/useDailyPacket';
import { useNotificationOptIn, useStreakReminderSync } from '../../hooks/useNotificationOptIn';
import { useReviewPrompt } from '../../hooks/useReviewPrompt';
import { useScreenChrome } from '../../hooks/useScreenChrome';
import { useVisibleArea } from '../../hooks/useVisibleArea';
import { track } from '../../lib/analytics';
import { packetLayout, spotBox } from '../../lib/game/packetLayout';
import { endingLine, knownLine, leftLine } from '../../lib/game/packetRules';
import {
  CLUE_KINDS,
  clueTextureUrl,
  heroStickerUrl,
  packetToday,
  paintingUrl,
  type ClueKind,
} from '../../lib/game/packets';
import { weekDates } from '../../lib/week/week';
import { NotificationOptIn } from '../notifications/NotificationOptIn';
import { InkEdges } from '../ui/InkEdges';
import { RadialBloom } from '../ui/RadialBloom';
import { Text } from '../ui/Text';
import { FlatPacket, PACKET_STILL } from './packet/FlatPacket';
import { boxStyle, GuessField } from './packet/GuessField';
import { PacketEnding, type ChartData } from './packet/PacketEnding';
import { BALANCED, Rise } from './packet/Rise';

// Lazy, through `three/scenes`, so three.js stays in its one shared chunk.
const PacketScene = lazy(() => import('../three/scenes').then((m) => ({ default: m.PacketScene })));

/** The floating site header. Native has none, and the page starts at the notch. */
const WEB_NAV = 64;
const isWeb = Platform.OS === 'web';
const QUESTION = 'Who’s inside?';
/** How long a sticker takes to come off before its clue is read out. */
const PEEL_MS = 620;
/** How long "Not Batman…" stays before the clue it cost replaces it. */
const WRONG_MS = 2400;
/** Below this many games, "how everyone did" is noise, so show the player's own. */
const ENOUGH_PLAYERS = 20;
const ENOUGH_GAMES = 3;

const WEBVIEW = {
  scrollEnabled: false,
  matchContents: false,
  style: { width: '100%', height: '100%', borderWidth: 0, backgroundColor: 'transparent' },
} as const;

const buzz = (kind: 'peel' | 'wrong' | 'won') => {
  if (isWeb) return;
  if (kind === 'peel') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  else if (kind === 'wrong') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  else void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
};

export function PacketGame({ date }: { date?: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const area = useVisibleArea();
  const reduced = useReducedMotion();
  const game = useDailyPacket(date);
  const { hero, state, left, turn, finished, won, restored, streak, stats, distribution } = game;

  /** The live packet is up, so the still that stood in for it can go. */
  const [shown, setShown] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [flat, setFlat] = useState(false);
  const [opened, setOpened] = useState(false);
  /** The turn whose clue is up. Until it catches up, the last one stays. */
  const [settled, setSettled] = useState(0);
  const [reread, setReread] = useState<{ turn: number; kind: ClueKind } | null>(null);
  const [copied, setCopied] = useState(false);
  /** Names are showing over the words, so the words step aside. */
  const [listing, setListing] = useState(false);
  const [screenReader, setScreenReader] = useState(false);

  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });

  useEffect(() => {
    if (isWeb) return;
    void AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader);
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => sub.remove();
  }, []);

  // ── asks, at the one moment that earns them: a win, today ─────────────────
  const optIn = useNotificationOptIn();
  const review = useReviewPrompt();
  const days = streak.current;
  const wonToday = won && game.isToday && opened;
  const charted = weekDates(packetToday()).includes(game.date);
  useStreakReminderSync({ streak: days, playedToday: finished && game.isToday });
  useEffect(() => {
    if (wonToday) void optIn.considerAfterWin(days);
  }, [wonToday, days, optIn]);
  useEffect(() => {
    if (wonToday) void review.considerAfterStreak(days, optIn.offering);
  }, [wonToday, days, optIn.offering, review]);

  // ── what the ending can chart ─────────────────────────────────────────────
  const chart = useMemo<ChartData | null>(() => {
    const scores = [1, 2, 3, 4, 5, 6];
    if (distribution && distribution.wins >= ENOUGH_PLAYERS) {
      return {
        counts: scores.map((s) => distribution.dist.find((d) => d.g === s)?.c ?? 0),
        caption: 'Stickers left when people got it',
      };
    }
    const own = scores.map((s) => stats.dist[s] ?? 0);
    const games = own.reduce((a, b) => a + b, 0);
    return games >= ENOUGH_GAMES
      ? { counts: own, caption: 'Stickers left, all your packets' }
      : null;
  }, [distribution, stats.dist]);

  // ── where everything goes ─────────────────────────────────────────────────
  const { width, height } = area;
  const top = insets.top + (isWeb ? WEB_NAV : 4);
  const gone = state.off.length;
  const hasChart = chart !== null;
  const layout = useMemo(
    () =>
      packetLayout({
        width,
        height,
        top,
        bottom: insets.bottom,
        gone,
        typing: area.keyboard,
        chart: hasChart,
      }),
    [width, height, top, insets.bottom, gone, area.keyboard, hasChart],
  );
  const slots = useMemo(() => layout.slots.map((s) => s.sticker), [layout]);
  const { wide } = layout;

  // ── the words ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (turn.id === 0 || !turn.kind) return;
    const wait = reduced ? 0 : turn.wrong ? WRONG_MS : PEEL_MS;
    const id = setTimeout(() => setSettled(turn.id), wait);
    return () => clearTimeout(id);
  }, [turn, reduced]);
  const { clueText } = game;
  const headline = useMemo(() => {
    if (reread && reread.turn === turn.id) {
      return { key: `r${reread.kind}`, text: clueText(reread.kind), clue: true };
    }
    if (turn.wrong && settled !== turn.id) {
      const { name, compare } = turn.wrong;
      return { key: `w${turn.id}`, text: `Not ${name}. ${compare}`, clue: true };
    }
    const waiting = turn.id > 0 && settled !== turn.id;
    const shown = state.off[state.off.length - (waiting ? 2 : 1)];
    return shown
      ? { key: `c${shown}`, text: clueText(shown), clue: true }
      : { key: 'ask', text: QUESTION, clue: false };
  }, [reread, turn, settled, state.off, clueText]);
  const known = knownLine(game.facts);
  const hint =
    gone === 0 && !turn.wrong
      ? 'Stuck? Peel a sticker for a clue.'
      : turn.wrong && left > 0
        ? `Not ${turn.wrong.name}. ${turn.wrong.compare}`
        : leftLine(left);

  // ── moves ─────────────────────────────────────────────────────────────────
  const { peel, guess } = game;
  const takeOff = useCallback(
    async (kind: ClueKind) => {
      buzz('peel');
      peel(kind);
    },
    [peel],
  );
  const misses = state.tried.length;
  useEffect(() => {
    if (turn.wrong) buzz('wrong');
  }, [turn]);
  const onOpened = useCallback(async () => {
    setOpened(true);
    if (won && !restored) buzz('won');
  }, [won, restored]);

  const { shareText } = game;
  const share = async () => {
    track('daily_shared');
    if (!isWeb) {
      await Share.share({ message: shareText }).catch(() => {});
      return;
    }
    // A phone's own share sheet beats a clipboard; a laptop's does not.
    const touch = window.matchMedia('(pointer: coarse)').matches;
    if (touch && typeof navigator.share === 'function') {
      await navigator.share({ text: shareText }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // the browser refused the clipboard; there is nothing to recover
    }
  };

  const frame = { width, height, top: area.top };
  const bloom = Math.max(width, height) * 1.5;
  const glowAt = opened ? layout.end.prize : layout.packet;
  const glow = {
    left: glowAt.x + glowAt.w / 2 - bloom / 2,
    top: glowAt.y + glowAt.h / 2 - bloom / 2,
  };

  const sceneProps = hero
    ? {
        off: state.off,
        live: (sceneReady || flat) && !finished,
        open: finished,
        finished: restored,
        prize: heroStickerUrl(hero.id, layout.end.prize.w),
        packetBox: layout.packet,
        slots,
        prizeBox: layout.end.prize,
        onPeel: takeOff,
        onOpened,
      }
    : null;

  if (!area.ready) {
    return (
      <View style={[styles.page, isWeb && styles.unmeasured]}>
        <Text role="heading" aria-level={1} style={styles.unseen}>
          {QUESTION}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.page, isWeb && styles.pageWeb, frame]}>
      <View style={[styles.glow, glow]} pointerEvents="none">
        <RadialBloom color="#2c6173" size={bloom} opacity={0.75} />
      </View>
      {opened && hero ? (
        <Animated.View
          entering={reduced ? undefined : FadeIn.duration(600)}
          style={[styles.glow, glow]}
          pointerEvents="none"
        >
          <RadialBloom color={hero.tint} size={bloom} opacity={1} />
        </Animated.View>
      ) : null}
      <InkEdges height={height} />

      {layout.words && !opened ? (
        <Words layout={layout.words} gone={gone > 0 || misses > 0 || finished} still={reduced} />
      ) : null}

      {shown || flat || finished || game.status === 'error' ? null : (
        <Image
          source={PACKET_STILL}
          style={[styles.at, boxStyle(layout.packet)]}
          contentFit="fill"
          accessible={false}
          priority="high"
        />
      )}
      {hero && sceneProps ? (
        flat ? (
          <FlatPacket
            {...sceneProps}
            painting={paintingUrl(hero)}
            stickers={CLUE_KINDS.map((id, i) => ({ id, url: clueTextureUrl(hero.clues[i][0]) }))}
          />
        ) : (
          <View style={StyleSheet.absoluteFill}>
            <Suspense fallback={null}>
              <PacketScene
                {...sceneProps}
                dom={WEBVIEW}
                date={game.date}
                painting={paintingUrl(hero)}
                face={hero.face}
                trim={hero.trim}
                stickers={CLUE_KINDS.map((id, i) => ({
                  id,
                  url: clueTextureUrl(hero.clues[i][0]),
                }))}
                finish={game.finish}
                sound={game.sound}
                width={width}
                height={height}
                onShown={async () => setShown(true)}
                onReady={async () => setSceneReady(true)}
                onFail={async () => {
                  setFlat(true);
                }}
              />
            </Suspense>
          </View>
        )
      ) : null}

      <View style={[StyleSheet.absoluteFill, styles.over]}>
        {!wide && (area.keyboard || (opened && isWeb)) ? null : (
          <View style={[styles.tools, boxStyle(layout.tools)]}>
            {isWeb ? (
              <Pressable
                onPress={game.toggleSound}
                role="switch"
                aria-checked={game.sound}
                accessibilityLabel="Sound"
                style={styles.tool}
              >
                {game.sound ? (
                  <Ionicons name="volume-high" size={22} color={INK_TEXT.primary} />
                ) : (
                  <Ionicons name="volume-mute" size={22} color={INK_TEXT.primary} />
                )}
              </Pressable>
            ) : (
              <Pressable
                onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
                role="button"
                accessibilityLabel="Back"
                style={styles.tool}
              >
                <Ionicons name="chevron-back" size={24} color={INK_TEXT.primary} />
              </Pressable>
            )}
            {wide || opened ? null : (
              <Text style={styles.number}>No. {game.number.toLocaleString('en-US')}</Text>
            )}
            <Pressable
              onPress={() => router.push('/album')}
              role="link"
              accessibilityLabel={`My album, ${game.stickerCount} stickers`}
              style={styles.tool}
            >
              <Ionicons name="albums" size={22} color={INK_TEXT.primary} />
            </Pressable>
          </View>
        )}

        {game.status === 'error' ? (
          <View style={styles.middle}>
            <Text style={styles.errorText}>This packet would not load.</Text>
            <Pressable onPress={game.retry} role="button" style={styles.retry}>
              <Text style={styles.giveUp}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        {!finished && game.status !== 'error' ? (
          <>
            {/* The stickers, for a keyboard or a screen reader. Touch goes to the scene. */}
            {CLUE_KINDS.map((kind, i) =>
              state.off.includes(kind) || !sceneProps?.live ? null : (
                <Pressable
                  key={kind}
                  onPress={() => void takeOff(kind)}
                  role="button"
                  accessibilityLabel={`Peel sticker ${i + 1} for a clue`}
                  pointerEvents={screenReader ? 'auto' : 'none'}
                  style={[styles.at, styles.spot, boxStyle(spotBox(layout.packet, kind))]}
                />
              ),
            )}

            {wide ? (
              <Text role="heading" aria-level={1} style={styles.unseen}>
                {QUESTION}
              </Text>
            ) : area.keyboard || listing ? null : (
              <View
                style={[styles.at, styles.headline, boxStyle(layout.headline)]}
                aria-live="polite"
              >
                <Rise key={headline.key} still={headline.key === 'ask' && restored}>
                  <Text
                    role="heading"
                    aria-level={1}
                    style={[
                      styles.say,
                      headline.clue
                        ? {
                            fontSize: layout.headline.clueSize,
                            lineHeight: layout.headline.clueSize * 1.24,
                          }
                        : {
                            fontSize: layout.headline.size,
                            lineHeight: layout.headline.size * 1.24,
                          },
                    ]}
                  >
                    {headline.text}
                  </Text>
                </Rise>
              </View>
            )}

            {wide || (gone === 0 && !area.keyboard) ? (
              <View style={[styles.at, styles.status, boxStyle(layout.status)]} aria-live="polite">
                <Text style={[styles.hint, wide && styles.hintWide]}>{hint}</Text>
                {wide && left === 0 ? (
                  <Pressable onPress={game.giveUp} role="button" hitSlop={12}>
                    <Text style={styles.giveUp}>Give up</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {wide
              ? layout.slots.map((slot, i) => {
                  const kind = state.off[i];
                  if (!slot.text || !kind) return null;
                  return (
                    <View key={kind} style={[styles.at, styles.clue, boxStyle(slot.text)]}>
                      <Rise still={turn.kind !== kind} delay={820}>
                        <Text
                          style={[
                            styles.clueText,
                            {
                              fontSize: layout.clueSize,
                              lineHeight: layout.clueSize * 1.2,
                              textAlign: slot.text.align,
                            },
                          ]}
                        >
                          {clueText(kind)}
                        </Text>
                      </Rise>
                    </View>
                  );
                })
              : area.keyboard
                ? null
                : layout.slots.map((slot, i) => {
                    const kind = state.off[i];
                    return kind ? (
                      <Pressable
                        key={kind}
                        onPress={() => setReread({ turn: turn.id, kind })}
                        role="button"
                        accessibilityLabel={`Clue ${i + 1}: ${clueText(kind)}`}
                        style={[styles.at, boxStyle(slot.sticker)]}
                      />
                    ) : null;
                  })}
            {!wide && left === 0 && !area.keyboard ? (
              <Pressable
                onPress={game.giveUp}
                role="button"
                style={[
                  styles.at,
                  styles.giveUpBox,
                  {
                    left: slots[4].x + slots[4].w + 8,
                    top: slots[4].y + slots[4].h / 2 - 22,
                  },
                ]}
              >
                <Text style={styles.giveUp}>Give up</Text>
              </Pressable>
            ) : null}

            <GuessField
              box={layout.field}
              cast={game.cast}
              facts={game.facts}
              tried={state.tried}
              placeholder={left === 0 && !wide ? 'Last guess' : (known ?? 'Name the hero')}
              disabled={!sceneProps?.live}
              misses={turn.id === 0 ? 0 : misses}
              onGuess={guess}
              onList={setListing}
            />
          </>
        ) : null}

        {hero && opened ? (
          <PacketEnding
            layout={layout}
            name={hero.name}
            world={hero.world}
            line={endingLine(state)}
            chart={chart}
            mine={won ? left : null}
            still={restored}
            copied={copied}
            missed={game.missed !== null}
            onShare={() => void share()}
            onAlbum={() => router.push('/album')}
            onWeek={charted ? () => router.push('/notifications') : undefined}
            onHero={() => router.push({ pathname: '/character/[id]', params: { id: hero.id } })}
            onMissed={() => game.missed && router.push(`/play?date=${game.missed}`)}
          />
        ) : null}
      </View>

      <NotificationOptIn
        visible={optIn.offering}
        streak={days}
        onAllow={() => void optIn.allow()}
        onDismiss={() => void optIn.dismiss()}
      />
    </View>
  );
}

/** The question in letters the height of a hand, either side of the packet. */
function Words({
  layout,
  gone,
  still,
}: {
  layout: {
    left: Parameters<typeof boxStyle>[0];
    right: Parameters<typeof boxStyle>[0];
    size: number;
  };
  gone: boolean;
  still: boolean;
}) {
  const type = { fontSize: layout.size, lineHeight: layout.size * 1.24 };
  const away = (side: -1 | 1) => ({
    opacity: gone ? 0 : 1,
    transform: [{ translateX: gone ? side * 60 : 0 }],
    transitionProperty: ['opacity', 'transform'] as ('opacity' | 'transform')[],
    transitionDuration: still ? 0 : 600,
  });
  return (
    <>
      <Animated.View
        style={[styles.at, styles.word, boxStyle(layout.left), away(-1)]}
        aria-hidden
        pointerEvents="none"
      >
        <Text style={[styles.wordText, type]}>Who’s</Text>
      </Animated.View>
      <Animated.View
        style={[styles.at, styles.word, boxStyle(layout.right), away(1)]}
        aria-hidden
        pointerEvents="none"
      >
        <Text style={[styles.wordText, type]}>inside?</Text>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: SURFACE.ink, overflow: 'hidden' },
  // Fixed, so the packet fills the window and the document has nothing to scroll.
  pageWeb: { position: 'fixed', left: 0 } as object,
  unmeasured: { minHeight: '100dvh' } as object,
  at: { position: 'absolute' },
  glow: { position: 'absolute' },
  over: { pointerEvents: 'box-none' },
  tools: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    pointerEvents: 'box-none',
  },
  tool: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  number: { fontFamily: 'Nunito_700Bold', fontSize: 15, color: INK_TEXT.muted },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: {
    fontFamily: 'Flame-Regular',
    fontSize: 24,
    lineHeight: 30,
    color: INK_TEXT.primary,
    textAlign: 'center',
  },
  retry: { minHeight: 44, justifyContent: 'center' },
  spot: { borderRadius: 999 },
  unseen: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
  headline: { alignItems: 'center', justifyContent: 'center' },
  say: {
    fontFamily: 'Flame-Regular',
    color: INK_TEXT.primary,
    textAlign: 'center',
    ...BALANCED,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  hint: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 16,
    lineHeight: 22,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
  hintWide: { fontSize: 17, lineHeight: 24, whiteSpace: 'nowrap' } as object,
  clue: { justifyContent: 'center' },
  clueText: { fontFamily: 'Flame-Regular', color: INK_TEXT.primary, ...BALANCED },
  giveUpBox: { height: 44, justifyContent: 'center' },
  giveUp: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 16,
    color: INK_TEXT.primary,
    textDecorationLine: 'underline',
  },
  word: { alignItems: 'center', justifyContent: 'center' },
  wordText: { fontFamily: 'Flame-Regular', color: INK_TEXT.primary },
});
