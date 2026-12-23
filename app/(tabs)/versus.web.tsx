// app/(tabs)/versus.web.tsx: the web Arena. The two fights you have a say in, today's debate
// and any two you like, are each on a dark stage. Everything there is to look through is on
// the beige in between: what else there is today and everybody's fights, and then teams of
// five and the villains the most people are against.
// Native is versus.tsx. Both use DebateStage, TodayStrip, PickAFight and useVersusHub.
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DealtFight } from '../../src/components/debate/DealtFight';
import { DebateStage } from '../../src/components/debate/DebateStage';
import { DebateWaiting } from '../../src/components/debate/DebateWaiting';
import { TodayStrip } from '../../src/components/debate/TodayStrip';
import { PAPER_SHEET_RADIUS, PaperSheet } from '../../src/components/ui/PaperSheet';
import { Text } from '../../src/components/ui/Text';
import { PickAFight } from '../../src/components/versus/PickAFight';
import { SectionTitle } from '../../src/components/versus/SectionTitle';
import { PageEndCap } from '../../src/components/web/PageEndCap';
import { Reveal } from '../../src/components/web/Reveal';
import { SeoHead } from '../../src/components/web/SeoHead';
import { TOPBAR_HEIGHT } from '../../src/components/web/TopBar';
import { TeamCard } from '../../src/components/web/versus/TeamCard';
import { Villains } from '../../src/components/web/versus/Villains';
import { PAPER_TEXT, SURFACE } from '../../src/constants/colors';
import { useDailyStreak } from '../../src/hooks/useDailyStreak';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { useStageArea } from '../../src/hooks/useStageArea';
import { useVersusHub } from '../../src/hooks/useVersusHub';
import { useWeek } from '../../src/hooks/useWeek';
import { clashDay, clashesAfter, clashSlug } from '../../src/lib/clash/clash';
import { stashFighters, type FighterArt } from '../../src/lib/compareHandoff';
import { withViewTransition } from '../../src/lib/viewTransition';

const COLUMN = 1180;
/** How much of what is next there is to be seen under today's debate. */
const PEEK = 96;
const TEAMS = { gap: 24, rail: 300, most: 6 };

export default function ArenaWeb() {
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  const router = useRouter();
  const area = useStageArea();
  const wide = area.width >= 900;
  const edge = Math.max(area.width < 640 ? 16 : 32, (area.width - COLUMN) / 2);
  const { matchup, hookText, takesCount, loading, mostFeared } = useVersusHub();
  const { week, fresh, refresh } = useWeek();
  const streak = useDailyStreak();

  const go = (path: string) =>
    withViewTransition(() => router.push(path as Parameters<typeof router.push>[0]));
  const openArena = (a: FighterArt, b: FighterArt) => {
    stashFighters(a, b);
    go(`/compare/${a.id}/${b.id}`);
  };
  const against = (who: { id: string; name: string }) =>
    go(`/compare/${who.id}/pick?name=${encodeURIComponent(who.name)}`);

  const teams = useMemo(() => clashesAfter(clashDay(), TEAMS.most), []);
  const grid = area.width >= 760;
  const across = area.width >= 1000 ? 3 : 2;
  const teamW = grid
    ? Math.floor((area.width - edge * 2 - TEAMS.gap * (across - 1)) / across)
    : TEAMS.rail;
  const cards = teams.map(([a, b]) => (
    <TeamCard
      key={`${a.id}-${b.id}`}
      a={a}
      b={b}
      width={teamW}
      onOpen={() => go(`/versus/team/${clashSlug([a, b])}`)}
    />
  ));

  return (
    <View style={s.root}>
      <SeoHead
        title="The Arena: who wins? · Mythique"
        description="A new hero debate every day. Pick a side, see who the numbers favour, then set up any fight you like."
        path="/versus"
      />
      <View style={s.stage}>
        {area.ready && matchup ? (
          <DebateStage
            key={`${matchup.heroA.id}-${matchup.heroB.id}`}
            matchup={matchup}
            hook={hookText}
            takes={takesCount}
            width={area.width}
            height={area.height - PEEK}
            top={TOPBAR_HEIGHT}
            onOpen={() => openArena(matchup.heroA, matchup.heroB)}
            onVoted={refresh}
          />
        ) : (
          <DebateWaiting
            width={area.width}
            height={area.height - PEEK}
            top={TOPBAR_HEIGHT}
            measured={area.ready}
            failed={!loading}
          />
        )}
      </View>

      <PaperSheet foot style={[s.sheet, wide && s.sheetWide]}>
        <TodayStrip
          day={week?.find((d) => d.today) ?? null}
          fresh={fresh}
          streak={streak}
          wide={wide}
          onDebate={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          style={{ marginHorizontal: edge }}
        />
        <PickAFight width={area.width} edge={edge} onFight={openArena} onAgainst={against} />
      </PaperSheet>

      <Reveal style={[s.any, wide && [s.anyWide, { paddingHorizontal: edge }]]}>
        <DealtFight
          wide={wide}
          bare
          onFight={openArena}
          onKeep={against}
          onChoose={() => go('/compare/pick')}
        />
      </Reveal>

      <PaperSheet style={[s.sheet, wide && s.sheetWide]}>
        <Reveal style={s.section}>
          <SectionTitle
            title="Five against five"
            blurb="Pick a side and send them in, one at a time."
            wide={grid}
            edge={edge}
          >
            {grid ? <BuildTeams onPress={() => go('/compare/pick?mode=team')} /> : null}
          </SectionTitle>
          {grid ? (
            <View style={[s.grid, { paddingHorizontal: edge }]}>{cards}</View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: edge, gap: 14 }}
            >
              {cards}
            </ScrollView>
          )}
          {grid ? null : (
            <View style={{ paddingHorizontal: edge }}>
              <BuildTeams onPress={() => go('/compare/pick?mode=team')} />
            </View>
          )}
        </Reveal>
        {mostFeared.length > 0 ? (
          <Reveal style={s.section}>
            <SectionTitle
              title="Fight a villain"
              blurb="You choose who faces them."
              wide={grid}
              edge={edge}
            />
            <Villains villains={mostFeared} wide={wide} edge={edge} onPick={against} />
          </Reveal>
        ) : null}
      </PaperSheet>
      <PageEndCap />
    </View>
  );
}

function BuildTeams({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      role="link"
      onPress={onPress}
      style={(p: { pressed: boolean; hovered?: boolean }) => [
        s.build,
        p.hovered && s.buildOver,
        p.pressed && s.pressed,
      ]}
    >
      <Text style={s.buildText}>Build two teams</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: SURFACE.ink },
  /** The beige comes up over the end of both of them. */
  stage: { overflow: 'hidden', paddingBottom: PAPER_SHEET_RADIUS, backgroundColor: SURFACE.ink },
  any: { paddingTop: 56, paddingBottom: 48 + PAPER_SHEET_RADIUS },
  anyWide: { paddingTop: 88, paddingBottom: 88 + PAPER_SHEET_RADIUS },
  sheet: { paddingTop: 26, paddingBottom: 48, gap: 56 },
  sheetWide: { paddingTop: 48, paddingBottom: 88, gap: 88 },
  section: { gap: 26 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: TEAMS.gap, rowGap: 36 },
  build: {
    height: 48,
    paddingHorizontal: 24,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(41,60,67,0.1)',
    cursor: 'pointer',
    transition: 'background-color 200ms ease',
  } as object,
  buildOver: { backgroundColor: 'rgba(41,60,67,0.17)' },
  pressed: { transform: [{ scale: 0.97 }] },
  buildText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: PAPER_TEXT.primary },
});
