// app/compare/[hero]/[opponent].web.tsx: any two people, settled. The fight
// fills the first screen on ink; the numbers, the takes and another fight are on
// the paper under it. Native is [opponent].tsx. Both use useFight and FightStage.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { DealtFight } from '../../../src/components/debate/DealtFight';
import { DebateWaiting } from '../../../src/components/debate/DebateWaiting';
import { FightStage, StageButton } from '../../../src/components/debate/FightStage';
import { OnPaper } from '../../../src/components/debate/OnPaper';
import { TakesSection } from '../../../src/components/takes/TakesSection';
import { PAPER_SHEET_RADIUS, PaperSheet } from '../../../src/components/ui/PaperSheet';
import { Text } from '../../../src/components/ui/Text';
import { PageEndCap } from '../../../src/components/web/PageEndCap';
import { Reveal } from '../../../src/components/web/Reveal';
import { SeoHead } from '../../../src/components/web/SeoHead';
import { TOPBAR_HEIGHT } from '../../../src/components/web/TopBar';
import { COLORS, SURFACE } from '../../../src/constants/colors';
import { SITE_URL } from '../../../src/constants/site';
import { useFight } from '../../../src/hooks/useFight';
import { useScreenChrome } from '../../../src/hooks/useScreenChrome';
import { useStageArea } from '../../../src/hooks/useStageArea';
import { stashFighters } from '../../../src/lib/compareHandoff';
import type { MatchupSide } from '../../../src/lib/home/matchupVote';
import { vsShareLine } from '../../../src/lib/share';
import { withViewTransition } from '../../../src/lib/viewTransition';

/** How long "Link copied" stays on the button. */
const NOTICE_MS = 2200;

export default function FightWeb() {
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  const { hero, opponent } = useLocalSearchParams<{ hero: string; opponent: string }>();
  const router = useRouter();
  const area = useStageArea();
  const wide = area.width >= 900;
  const pad = area.width < 640 ? 16 : 32;
  const fight = useFight(hero, opponent);
  const { pair, names, vote, next } = fight;
  const [notice, setNotice] = useState('');

  const go = (path: string) =>
    withViewTransition(() => router.push(path as Parameters<typeof router.push>[0]));
  // In place of this one, so Back leaves the fights and not the last of twenty.
  const fightNext = (a: { id: string; name: string }, b: { id: string; name: string }) => {
    stashFighters(a, b);
    router.replace(`/compare/${a.id}/${b.id}`);
    window.scrollTo({ top: 0 });
  };
  const openHero = (side: MatchupSide) => go(`/character/${side === 'a' ? hero : opponent}`);
  /** Somebody else against whoever stays. */
  const swap = (side: MatchupSide) => {
    const [id, name, stays] =
      side === 'a' ? [opponent, names.b, pair?.b] : [hero, names.a, pair?.a];
    stashFighters(stays);
    go(`/compare/${id}/pick?name=${encodeURIComponent(name)}`);
  };

  const line = vsShareLine(names.a, names.b, vote.tally?.votesA ?? 0, vote.tally?.votesB ?? 0);
  const say = (what: string) => {
    setNotice(what);
    setTimeout(() => setNotice(''), NOTICE_MS);
  };
  const share = async () => {
    // The poster first: it is the thing worth posting. The link where it cannot go.
    const outcome = await fight.sharePoster();
    if (outcome === 'shared') return;
    if (outcome === 'downloaded') return say('Saved');
    const url = window.location.href;
    try {
      if (navigator.share && navigator.canShare?.({ url })) {
        await navigator.share({ title: `${names.a} vs ${names.b}`, text: line, url });
      } else {
        await navigator.clipboard.writeText(`${line} ${url}`);
        say('Link copied');
      }
    } catch {
      // Changed their mind, or the browser will not allow it.
    }
  };

  if (fight.error) {
    return (
      <View style={s.lost}>
        <Text role="heading" aria-level={1} style={s.lostTitle}>
          That fight didn’t turn up
        </Text>
        <Pressable
          onPress={() => go('/versus')}
          role="link"
          style={({ pressed }) => [s.lostButton, pressed && s.pressed]}
        >
          <Text style={s.lostButtonText}>Go to the Arena</Text>
        </Pressable>
      </View>
    );
  }

  const stage = {
    width: area.width,
    height: area.height - PAPER_SHEET_RADIUS,
    top: TOPBAR_HEIGHT,
  };
  return (
    <View style={s.root}>
      {names.a && names.b ? (
        <SeoHead
          title={`${names.a} vs ${names.b}: who wins? · Mythique`}
          description={line}
          path={`/compare/${hero}/${opponent}`}
          image={`${SITE_URL}/api/og?a=${encodeURIComponent(hero)}&b=${encodeURIComponent(opponent)}`}
        />
      ) : null}
      {fight.hiddenCard}
      <View style={s.stage as object}>
        {area.ready && pair ? (
          <FightStage
            key={`${hero}-${opponent}`}
            {...stage}
            heroA={pair.a}
            heroB={pair.b}
            vote={vote}
            ask={fight.ask}
            onOpen={openHero}
            opens="see their page"
            onVoted={fight.onVoted}
            before={
              <StageButton
                label="Another fight"
                role="button"
                quiet
                onPress={() => next && fightNext(...next)}
              />
            }
            foot={
              <>
                <StageButton
                  label="Next fight"
                  role="button"
                  onPress={() => next && fightNext(...next)}
                />
                <StageButton label={notice || 'Share'} role="button" quiet onPress={share} />
              </>
            }
          />
        ) : (
          <DebateWaiting {...stage} measured={area.ready} failed={false} />
        )}
      </View>

      <PaperSheet style={[s.sheet, { paddingHorizontal: pad, paddingTop: wide ? 56 : 28 }]}>
        {pair ? (
          <View style={[s.column, { gap: wide ? 64 : 44 }]}>
            {pair.rounds.length > 0 ? (
              <View style={s.reading}>
                <OnPaper
                  fighters={pair.fighters}
                  rounds={pair.rounds}
                  open={fight.open}
                  says={fight.says}
                  wide={wide}
                  onHero={openHero}
                  onSwap={swap}
                />
              </View>
            ) : null}
            <View style={s.reading}>
              <TakesSection
                key={`${hero}-${opponent}`}
                heroA={pair.a}
                heroB={pair.b}
                votedFor={vote.pickedId}
                wide={wide}
              />
            </View>
            <Reveal>
              <DealtFight
                wide={wide}
                onFight={fightNext}
                onKeep={(who) => go(`/compare/${who.id}/pick?name=${encodeURIComponent(who.name)}`)}
                onChoose={() => go('/compare/pick')}
                onTeams={() => go('/compare/pick?mode=team')}
              />
            </Reveal>
          </View>
        ) : (
          <View style={s.waiting} />
        )}
      </PaperSheet>
      <PageEndCap />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: SURFACE.ink },
  stage: {
    overflow: 'hidden',
    paddingBottom: PAPER_SHEET_RADIUS,
    backgroundColor: SURFACE.ink,
  } as object,
  sheet: { paddingBottom: 40 },
  column: { width: '100%', maxWidth: 1180, alignSelf: 'center' },
  reading: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  waiting: { minHeight: 600 },
  lost: {
    minHeight: '100lvh',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    padding: 24,
    backgroundColor: SURFACE.ink,
  } as object,
  lostTitle: {
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: COLORS.beige,
    textAlign: 'center',
  },
  lostButton: {
    height: 52,
    paddingHorizontal: 30,
    borderRadius: 999,
    justifyContent: 'center',
    backgroundColor: COLORS.orange,
  },
  lostButtonText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: SURFACE.ink },
  pressed: { transform: [{ scale: 0.97 }] },
});
