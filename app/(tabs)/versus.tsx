// app/(tabs)/versus.tsx: the native Arena, in three acts.
//
//   1. Today: the debate, then today's three games as stickers to collect.
//   2. Make a fight: everything that starts one, ordered by how much say you
//      want. Build it, let the app choose, or pick one that is ready.
//   3. Fight a villain: the ones with the most enemies.
//
// The web's is versus.web.tsx. Both use DebateStage, TodayStrip and useVersusHub.
import { useCallback, useEffect, useRef, useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { DebateStage } from '../../src/components/debate/DebateStage';
import { DebateWaiting } from '../../src/components/debate/DebateWaiting';
import { TodayStrip } from '../../src/components/debate/TodayStrip';
import { HallOfInfamy } from '../../src/components/home/HallOfInfamy';
import { PageColumn, READING_MAX_WIDTH } from '../../src/components/ui/PageColumn';
import { MakeAFight } from '../../src/components/versus/MakeAFight';
import { PickAFight } from '../../src/components/versus/PickAFight';
import { COLORS, SURFACE } from '../../src/constants/colors';
import { tabTopClearance, TAB_BAR_CLEARANCE } from '../../src/constants/layout';
import { useDailyStreak } from '../../src/hooks/useDailyStreak';
import { useStableTopInset } from '../../src/hooks/useStableTopInset';
import { useStageArea } from '../../src/hooks/useStageArea';
import { useVersusHub } from '../../src/hooks/useVersusHub';
import { useWeek } from '../../src/hooks/useWeek';
import { stashFighters, type FighterArt } from '../../src/lib/compareHandoff';
import { pickRandomPair } from '../../src/lib/versus';

export default function VersusScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = useStableTopInset();
  const area = useStageArea();
  const page = useRef<ScrollView>(null);
  const { matchup, hookText, takesCount, iconicPool, loading, mostFeared } = useVersusHub();
  const { week, fresh, refresh } = useWeek();
  const streak = useDailyStreak();

  const openArena = (a: FighterArt, b: FighterArt) => {
    stashFighters(a, b);
    router.push(`/compare/${a.id}/${b.id}`);
  };

  // The clash currently dealt into "Make a fight". Held here rather than in the
  // component so it survives the one-v-one / team toggle, and so the screen can
  // deal the first one the moment the iconic pool lands.
  const [dealt, setDealt] = useState<[FighterArt, FighterArt] | null>(null);
  useEffect(() => {
    if (dealt || iconicPool.length < 2) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDealt(pickRandomPair(iconicPool));
  }, [iconicPool, dealt]);

  const shuffle = useCallback(() => {
    const next = pickRandomPair(iconicPool);
    if (!next) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDealt(next);
  }, [iconicPool]);

  // Swapping one side keeps the other: the opponent picker takes a fixed
  // fighter and returns a full matchup, which is exactly "change this one".
  const chooseSide = (side: 'a' | 'b') => {
    const keep = dealt?.[side === 'a' ? 1 : 0];
    if (!keep) {
      router.push('/compare/pick');
      return;
    }
    router.push(`/compare/${keep.id}/pick?name=${encodeURIComponent(keep.name ?? '')}`);
  };

  return (
    // NO collapsable={false} here, deliberately. Adding it let iOS pair this
    // screen's scroll view with the tab bar, and pairing hands content insets
    // to RNScreens — which insets the list below the status bar and exposes a
    // band of the root's colour above this full-bleed billboard. The tab bar
    // no longer needs the pairing: both its appearances are pinned explicitly
    // in _layout.tsx (disableTransparentOnScrollEdge + blurEffect).
    <View style={styles.root}>
      <StatusBar style="light" />
      <ScrollView
        ref={page}
        style={styles.scroll}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + TAB_BAR_CLEARANCE }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.stage}>
          {matchup ? (
            <DebateStage
              key={`${matchup.heroA.id}-${matchup.heroB.id}`}
              matchup={matchup}
              hook={hookText}
              takes={takesCount}
              width={area.width}
              height={area.height - insets.bottom - TAB_BAR_CLEARANCE}
              top={tabTopClearance(area.width, topInset)}
              onOpen={() => openArena(matchup.heroA, matchup.heroB)}
              onVoted={refresh}
            />
          ) : (
            <DebateWaiting
              width={area.width}
              height={area.height - insets.bottom - TAB_BAR_CLEARANCE}
              top={tabTopClearance(area.width, topInset)}
              measured
              failed={!loading}
            />
          )}
          <PageColumn maxWidth={READING_MAX_WIDTH} style={styles.today}>
            <TodayStrip
              day={week?.find((d) => d.today) ?? null}
              fresh={fresh}
              streak={streak}
              wide={false}
              onDebate={() => page.current?.scrollTo({ y: 0, animated: true })}
            />
          </PageColumn>
        </View>

        {/* ── Act 2 — everything that starts a fight, in one place ── */}
        <MakeAFight
          pair={dealt}
          onFight={() => dealt && openArena(dealt[0], dealt[1])}
          onShuffle={shuffle}
          onChoose={chooseSide}
          // Team battle opens the same builder — /versus/team/draft is the
          // RESULT screen for a drafted clash and needs two rosters in its
          // query string. The builder routes: one-a-side goes to
          // /compare/[a]/[b], anything larger to the team draft.
          onDraft={() => router.push('/compare/pick?mode=team')}
        />
        <View style={styles.pick}>
          <PickAFight
            width={area.width}
            edge={area.width >= 760 ? 32 : 20}
            onFight={openArena}
            onAgainst={(who) =>
              router.push(`/compare/${who.id}/pick?name=${encodeURIComponent(who.name)}`)
            }
          />
        </View>

        {/* ── Act 3 — a third way to start a fight, not a browse rail ──
              These cards opened the character page, which is what the same
              component does on Explore and exactly wrong here: a tab that
              spends two acts starting fights ended on a row that quietly
              stopped. Tapping a villain now opens the opponent picker with
              them held on one side — "who fights Darkseid?" — which is the
              question the board was already asking. */}
        <HallOfInfamy
          villains={mostFeared}
          onPress={(id, name) =>
            router.push(`/compare/${id}/pick?name=${encodeURIComponent(name)}`)
          }
          tone="ink"
          eyebrow="Fight a villain"
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  /** What the fight ends in. */
  stage: { backgroundColor: SURFACE.ink },
  root: { flex: 1, backgroundColor: COLORS.deepNavy },
  scroll: { flex: 1, backgroundColor: COLORS.deepNavy },

  pick: { paddingBottom: 40 },
  today: { paddingHorizontal: 16, paddingBottom: 18 },
});
