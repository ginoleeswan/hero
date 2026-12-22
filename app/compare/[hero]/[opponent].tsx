// app/compare/[hero]/[opponent].tsx: any two people, settled. The fight fills
// the first screen; the numbers and the takes are on the paper under it. The
// web's is [opponent].web.tsx. Both use useFight and FightStage.
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SymbolView } from 'expo-symbols';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DebateWaiting } from '../../../src/components/debate/DebateWaiting';
import { FightStage, StageButton } from '../../../src/components/debate/FightStage';
import { OnPaper } from '../../../src/components/debate/OnPaper';
import { TakesSection } from '../../../src/components/takes/TakesSection';
import { PageColumn, READING_MAX_WIDTH } from '../../../src/components/ui/PageColumn';
import { PAPER_SHEET_RADIUS, PaperSheet } from '../../../src/components/ui/PaperSheet';
import { Text } from '../../../src/components/ui/Text';
import { COLORS, SURFACE } from '../../../src/constants/colors';
import { useFight } from '../../../src/hooks/useFight';
import { useReviewPrompt } from '../../../src/hooks/useReviewPrompt';
import { useStageArea } from '../../../src/hooks/useStageArea';
import { stashFighters } from '../../../src/lib/compareHandoff';
import type { MatchupSide } from '../../../src/lib/home/matchupVote';
import { nativeShare, shareLink, vsShareLine } from '../../../src/lib/share';

const headerBase = {
  headerShown: true,
  headerTitle: '',
  // Transparent, so the stage runs up behind it as one surface.
  headerTransparent: true,
  headerStyle: { backgroundColor: 'transparent' },
  headerShadowVisible: false,
  headerTintColor: COLORS.beige,
  headerBackButtonDisplayMode: 'minimal',
} as const;

export default function FightScreen() {
  const { hero, opponent } = useLocalSearchParams<{ hero: string; opponent: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const area = useStageArea();
  const scroll = useRef<ScrollView>(null);
  const fight = useFight(hero, opponent);
  const { pair, names, vote, next, onVoted: played } = fight;

  // A fight counts as finished once it has been picked and played out. Looking at
  // one is not finishing it.
  const review = useReviewPrompt();
  const [settled, setSettled] = useState(false);
  const onVoted = useCallback(() => {
    played();
    setSettled(true);
  }, [played]);
  useEffect(() => {
    if (settled) void review.considerAfterArena();
  }, [settled, review]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/versus');
  };
  const openHero = (side: MatchupSide) =>
    router.push(`/character/${side === 'a' ? hero : opponent}`);
  /** Somebody else against whoever stays. */
  const swap = (side: MatchupSide) => {
    const [id, name, stays] =
      side === 'a' ? [opponent, names.b, pair?.b] : [hero, names.a, pair?.a];
    stashFighters(stays);
    router.push(`/compare/${id}/pick?name=${encodeURIComponent(name)}`);
  };
  const fightNext = () => {
    if (!next) return;
    stashFighters(...next);
    // In place of this one, so Back leaves the fights and not the last of twenty.
    router.replace(`/compare/${next[0].id}/${next[1].id}`);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const share = async () => {
    const outcome = await fight.sharePoster();
    if (outcome === 'shared' || outcome === 'downloaded') return;
    Share.share(
      nativeShare(
        vsShareLine(names.a, names.b, vote.tally?.votesA ?? 0, vote.tally?.votesB ?? 0),
        shareLink.versus(hero, opponent),
        Platform.OS === 'ios',
      ),
    ).catch(() => {});
  };

  if (fight.error) {
    return (
      <View style={styles.lost}>
        <Stack.Screen options={headerBase} />
        <StatusBar style="light" />
        <Text style={styles.lostTitle}>That fight didn’t turn up</Text>
        <View style={styles.lostButton}>
          <StageButton label="Go back" role="button" onPress={goBack} />
        </View>
      </View>
    );
  }

  const stage = {
    width: area.width,
    height: area.height - insets.bottom - PAPER_SHEET_RADIUS,
    // The header floats, so the stage starts under it.
    top: insets.top + (Platform.OS === 'ios' ? 44 : 56),
  };
  const wide = area.width >= 700;
  return (
    <View style={styles.root}>
      {fight.hiddenCard}
      <Stack.Screen
        options={{
          ...headerBase,
          headerLeft: () => (
            <TouchableOpacity
              onPress={goBack}
              hitSlop={8}
              activeOpacity={0.7}
              style={styles.headerBtn}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <Ionicons name="chevron-back" size={26} color={COLORS.beige} />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity
              onPress={share}
              hitSlop={8}
              activeOpacity={0.7}
              style={styles.headerBtn}
              accessibilityRole="button"
              accessibilityLabel="Share this fight"
            >
              <SymbolView
                name="square.and.arrow.up"
                weight="heavy"
                tintColor={COLORS.beige}
                size={22}
                resizeMode="scaleAspectFit"
                style={styles.headerIcon}
                fallback={<Ionicons name="share" size={23} color={COLORS.beige} />}
              />
            </TouchableOpacity>
          ),
        }}
      />
      <StatusBar style="light" />

      {/* The takes composer is at the bottom of this. Without the avoiding view
          the keyboard covers it, and without persistTaps the first tap on Post
          only puts the keyboard away. */}
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scroll}
          bounces={false}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.stage}>
            {pair ? (
              <FightStage
                key={`${hero}-${opponent}`}
                {...stage}
                heroA={pair.a}
                heroB={pair.b}
                vote={vote}
                ask={fight.ask}
                onOpen={openHero}
                opens="see their page"
                onVoted={onVoted}
                before={
                  <StageButton label="Another fight" role="button" quiet onPress={fightNext} />
                }
                foot={
                  <>
                    <StageButton label="Next fight" role="button" onPress={fightNext} />
                    <StageButton label="Share" role="button" quiet onPress={share} />
                  </>
                }
              />
            ) : (
              <DebateWaiting {...stage} measured failed={false} />
            )}
          </View>

          <PaperSheet style={[styles.sheet, { paddingBottom: insets.bottom + 28 }]}>
            {pair ? (
              <PageColumn maxWidth={READING_MAX_WIDTH} style={styles.column}>
                {pair.rounds.length > 0 ? (
                  <OnPaper
                    fighters={pair.fighters}
                    rounds={pair.rounds}
                    open={fight.open}
                    says={fight.says}
                    wide={wide}
                    onHero={openHero}
                    onSwap={swap}
                  />
                ) : null}
                <TakesSection
                  key={`${hero}-${opponent}`}
                  heroA={pair.a}
                  heroB={pair.b}
                  votedFor={vote.pickedId}
                  wide={wide}
                />
              </PageColumn>
            ) : null}
          </PaperSheet>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SURFACE.ink },
  content: { flexGrow: 1 },
  stage: {
    overflow: 'hidden',
    paddingBottom: PAPER_SHEET_RADIUS,
    backgroundColor: SURFACE.ink,
  },
  sheet: { flexGrow: 1, paddingTop: 28, paddingHorizontal: 16 },
  column: { gap: 44 },
  headerBtn: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  headerIcon: { width: 22, height: 22 },
  lost: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    padding: 24,
    backgroundColor: SURFACE.ink,
  },
  lostTitle: {
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: COLORS.beige,
    textAlign: 'center',
  },
  lostButton: { height: 52 },
});
