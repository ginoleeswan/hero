// app/(tabs)/versus.web.tsx: the web Arena. Today's debate fills the first
// screen on ink; everything that can be done next is on the paper under it.
// Native is versus.tsx. Both use DebateStage, TodayStrip and useVersusHub.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { DealtFight } from '../../src/components/debate/DealtFight';
import { DebateStage } from '../../src/components/debate/DebateStage';
import { DebateWaiting } from '../../src/components/debate/DebateWaiting';
import { TodayStrip } from '../../src/components/debate/TodayStrip';
import { PageEndCap } from '../../src/components/web/PageEndCap';
import { PAPER_SHEET_RADIUS, PaperSheet } from '../../src/components/ui/PaperSheet';
import { HallOfInfamy } from '../../src/components/web/home/HallOfInfamy';
import { Reveal } from '../../src/components/web/Reveal';
import { SeoHead } from '../../src/components/web/SeoHead';
import { TOPBAR_HEIGHT } from '../../src/components/web/TopBar';
import { MatchupCard } from '../../src/components/web/versus/MatchupCard';
import { MATCHUP_GAP, MatchupRow } from '../../src/components/web/versus/MatchupRow';
import { SURFACE, SURFACE_GRADIENT } from '../../src/constants/colors';
import { useDailyStreak } from '../../src/hooks/useDailyStreak';
import { useDiscoveryRows } from '../../src/hooks/useDiscoveryRows';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { useStageArea } from '../../src/hooks/useStageArea';
import { useVersusHub } from '../../src/hooks/useVersusHub';
import { useWeek } from '../../src/hooks/useWeek';
import { clashDay, clashesAfter } from '../../src/lib/clash/clash';
import { stashFighters, type FighterArt } from '../../src/lib/compareHandoff';
import { heroStickerUrl } from '../../src/lib/game/packets';
import type { Matchup } from '../../src/lib/discovery';
import { spreadRivalries } from '../../src/lib/versus';
import { withViewTransition } from '../../src/lib/viewTransition';

const COLUMN = 1180;
/** A card is never drawn narrower than this in the grid. */
const CARD_MIN = 200;
const RAIL_CARD = 196;

const side = (h: { name: string; image_url?: string | null; portrait_url?: string | null }) => ({
  name: h.name,
  art: h.portrait_url ?? h.image_url,
});

export default function ArenaWeb() {
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  const router = useRouter();
  const area = useStageArea();
  const wide = area.width >= 900;
  const pad = area.width < 640 ? 16 : 32;
  const { matchup, hookText, takesCount, loading, mostFeared } = useVersusHub();
  const rows = useDiscoveryRows();
  const { week, fresh, refresh } = useWeek();
  const streak = useDailyStreak();

  const go = (path: string) =>
    withViewTransition(() => router.push(path as Parameters<typeof router.push>[0]));
  const openArena = (a: FighterArt, b: FighterArt) => {
    stashFighters(a, b);
    go(`/compare/${a.id}/${b.id}`);
  };

  const rivalries = useMemo(() => spreadRivalries(rows.rivalries), [rows.rivalries]);
  const clashes = useMemo(() => clashesAfter(clashDay(), 6), []);

  // Whole rows only: a grid that ends on two cards out of five looks unfinished.
  const content = Math.min(area.width - pad * 2, COLUMN);
  const across = Math.floor((content + MATCHUP_GAP.grid) / (CARD_MIN + MATCHUP_GAP.grid));
  const grid = area.width >= 640;
  const cardW = grid ? Math.floor((content - (across - 1) * MATCHUP_GAP.grid) / across) : RAIL_CARD;
  const bleed = grid ? null : pad;
  const fit = <T,>(list: T[], deep = 1): T[] => (grid ? list.slice(0, across * deep) : list);

  const rail = (title: string, blurb: string, list: Matchup[], deep?: number) =>
    list.length > 0 ? (
      <Reveal>
        <MatchupRow title={title} blurb={blurb} bleed={bleed}>
          {fit(list, deep).map((m) => (
            <MatchupCard
              key={`${m.a.id}-${m.b.id}`}
              a={side(m.a)}
              b={side(m.b)}
              width={cardW}
              onOpen={() => openArena(m.a, m.b)}
            />
          ))}
        </MatchupRow>
      </Reveal>
    ) : null;

  return (
    <View style={s.root}>
      <SeoHead
        title="The Arena: who wins? · Mythique"
        description="A new hero debate every day. Pick a side, see who the numbers favour, then set up any fight you like."
        path="/versus"
      />
      <View style={s.stage as object}>
        {area.ready && matchup ? (
          <DebateStage
            key={`${matchup.heroA.id}-${matchup.heroB.id}`}
            matchup={matchup}
            hook={hookText}
            takes={takesCount}
            width={area.width}
            height={area.height - PAPER_SHEET_RADIUS}
            top={TOPBAR_HEIGHT}
            onOpen={() => openArena(matchup.heroA, matchup.heroB)}
            onVoted={refresh}
          />
        ) : (
          <DebateWaiting
            width={area.width}
            height={area.height - PAPER_SHEET_RADIUS}
            top={TOPBAR_HEIGHT}
            measured={area.ready}
            failed={!loading}
          />
        )}
      </View>

      <PaperSheet style={[s.sheet, { paddingHorizontal: pad, paddingTop: wide ? 40 : 20 }]}>
        <View style={[s.column, { gap: wide ? 64 : 40 }]}>
          <TodayStrip
            day={week?.find((d) => d.today) ?? null}
            fresh={fresh}
            streak={streak}
            wide={wide}
            onDebate={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          />
          <DealtFight
            wide={wide}
            onFight={openArena}
            onChoose={() => go('/compare/pick')}
            onTeams={() => go('/compare/pick?mode=team')}
          />
          {rows.settled ? (
            <>
              {rail('Greatest rivalries', 'The ones that never get settled.', rivalries, 2)}
              {rail('Marvel against DC', 'Two universes, one winner.', rows.dream)}
              {rail('David and Goliath', 'An underdog against a heavyweight.', rows.goliath)}
              <Reveal>
                <MatchupRow
                  title="Team battles"
                  blurb="Pick a side and send them in, one at a time."
                  bleed={bleed}
                >
                  {fit(clashes).map(([a, b]) => (
                    <MatchupCard
                      key={`${a.id}-${b.id}`}
                      a={{ name: a.name, art: heroStickerUrl(a.fighters[0].id, 360) }}
                      b={{ name: b.name, art: heroStickerUrl(b.fighters[0].id, 360) }}
                      stickers
                      width={cardW}
                      onOpen={() => go(`/versus/team/${a.id}-vs-${b.id}`)}
                    />
                  ))}
                </MatchupRow>
              </Reveal>
              {mostFeared.length > 0 ? (
                <Reveal>
                  <HallOfInfamy
                    villains={mostFeared}
                    bleed={pad}
                    onPick={(v) => go(`/compare/${v.id}/pick?name=${encodeURIComponent(v.name)}`)}
                  />
                </Reveal>
              ) : null}
            </>
          ) : null}
        </View>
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
    backgroundImage: SURFACE_GRADIENT.stageImmersive,
  } as object,
  sheet: { paddingBottom: 40 },
  column: { width: '100%', maxWidth: COLUMN, alignSelf: 'center' },
});
