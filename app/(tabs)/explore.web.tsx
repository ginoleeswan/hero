// app/(tabs)/explore.web.tsx: Explore on the web. It opens on today's cover, somebody new
// every day in front of the date, and goes on in beige: what there is to play, what has
// happened, what is out. Then today's fight on a dark stage of its own, and after it every way
// into the rest of the site.
// Everything on it is in src/components/web/explore/. Native is explore.tsx, with the same data
// (useExploreData). See docs/features/explore-feed-and-pulse.md.
import { useCallback, useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePathname, useRouter, type Href } from 'expo-router';
import { SponsorSlot } from '../../src/components/SponsorSlot';
import { TodayStrip } from '../../src/components/debate/TodayStrip';
import { PAPER_SHEET_RADIUS, PaperSheet } from '../../src/components/ui/PaperSheet';
import { Reveal } from '../../src/components/web/Reveal';
import { SeoHead } from '../../src/components/web/SeoHead';
import { TOPBAR_HEIGHT } from '../../src/components/web/TopBar';
import { columnOf } from '../../src/components/web/character/parts';
import { Cover } from '../../src/components/web/explore/Cover';
import { CoverWaiting } from '../../src/components/web/explore/CoverWaiting';
import { Famous } from '../../src/components/web/explore/Famous';
import { HERE_FOR, HereFor } from '../../src/components/web/explore/HereFor';
import { History } from '../../src/components/web/explore/History';
import { Join } from '../../src/components/web/explore/Join';
import { Movers } from '../../src/components/web/explore/Movers';
import { News } from '../../src/components/web/explore/News';
import { OutNow } from '../../src/components/web/explore/OutNow';
import { People } from '../../src/components/web/explore/People';
import { TodaysFight } from '../../src/components/web/explore/TodaysFight';
import { Ways } from '../../src/components/web/explore/Ways';
import { Yours } from '../../src/components/web/explore/Yours';
import { HomeFooter } from '../../src/components/web/home/HomeFooter';
import { SURFACE } from '../../src/constants/colors';
import { useReducedMotion } from 'react-native-reanimated';
import { useArrivalSubject } from '../../src/hooks/useArrivalSubject';
import { useAuth } from '../../src/hooks/useAuth';
import { useDailyStreak } from '../../src/hooks/useDailyStreak';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { useStageArea } from '../../src/hooks/useStageArea';
import { useWeek } from '../../src/hooks/useWeek';
import { stashFighters } from '../../src/lib/compareHandoff';
import { storiesOf, type Story } from '../../src/lib/home/stories';
import { loginHref } from '../../src/lib/loginRedirect';
import { useExploreData } from '../../src/lib/query/exploreQueries';
import { idlePrefetchTopUniverses } from '../../src/lib/query/prefetchBrowse';
import { withViewTransition } from '../../src/lib/viewTransition';

/** How much of the beige there is to be seen under the cover. */
const PEEK = 22;

export default function ExploreWeb() {
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const area = useStageArea();
  const c = useMemo(() => columnOf(area.width), [area.width]);
  const data = useExploreData();
  const arrival = useArrivalSubject();
  const { week, fresh, refresh } = useWeek();
  const streak = useDailyStreak();
  const still = useReducedMotion();

  // The biggest worlds are ready before anybody presses one.
  useEffect(() => {
    idlePrefetchTopUniverses();
  }, []);

  const go = useCallback(
    (path: string | Href) => withViewTransition(() => router.push(path as Href)),
    [router],
  );
  const meet = useCallback((id: string) => go(`/character/${id}`), [go]);

  const { onScreen, comingSoon, streaming, trendingOnScreen, newComics, matchup } = data;
  const films = useMemo(
    () => [onScreen, comingSoon, streaming, trendingOnScreen].flatMap((all) => all ?? []),
    [onScreen, comingSoon, streaming, trendingOnScreen],
  );
  const stories = useMemo(
    () => storiesOf(data.pulse, data.campaigns?.[0] ?? null, films),
    [data.pulse, data.campaigns, films],
  );
  const out = useMemo(
    () => ({
      onScreen: onScreen ?? [],
      comingSoon: comingSoon ?? [],
      streaming: streaming ?? [],
      trending: trendingOnScreen ?? [],
      comics: newComics,
    }),
    [onScreen, comingSoon, streaming, trendingOnScreen, newComics],
  );
  // Whoever has been painted first. Most of the newest have only a frame out of a comic.
  const newest = useMemo(() => {
    const all = data.newlyAdded ?? [];
    return [...all.filter((h) => h.portrait_url), ...all.filter((h) => !h.portrait_url)];
  }, [data.newlyAdded]);
  const { recentlyViewed, favourites, forYou, trendingForUser } = data;
  const yours = useMemo(
    () => [
      { key: 'seen', label: 'Carry on', people: recentlyViewed },
      { key: 'kept', label: 'Your favourites', people: favourites },
      { key: 'picked', label: 'Picked for you', people: forYou },
      { key: 'screen', label: 'On screen now', people: trendingForUser },
    ],
    [recentlyViewed, favourites, forYou, trendingForUser],
  );
  const openStory = ({ kind, id, edition }: Story) =>
    go(kind === 'event' ? `/event/${id}${edition ? `/${edition}` : ''}` : `/title/${id}`);
  const openFight = () => {
    if (!matchup) return go('/versus');
    stashFighters(matchup.heroA, matchup.heroB);
    go(`/compare/${matchup.heroA.id}/${matchup.heroB.id}`);
  };

  const top = TOPBAR_HEIGHT + (arrival ? HERE_FOR : 0);
  return (
    <View style={styles.root}>
      <SeoHead
        title="Mythique — Every universe. Every icon."
        description="Explore characters, teams, films and universes from across all fiction — Marvel, DC, Disney, anime, games and beyond — and pit any two against each other on Mythique."
        path="/"
      />
      {area.ready ? (
        <View>
          <Cover
            width={area.width}
            height={area.height - PEEK}
            top={top}
            onMeet={meet}
            onGuess={() => go('/play')}
          />
          {arrival ? (
            <HereFor name={arrival.name} top={TOPBAR_HEIGHT} onPress={() => meet(arrival.id)} />
          ) : null}
        </View>
      ) : (
        <CoverWaiting />
      )}

      <PaperSheet foot style={[styles.sheet, c.wide && styles.sheetWide]}>
        <TodayStrip
          day={week?.find((d) => d.today) ?? null}
          fresh={fresh}
          streak={streak}
          wide={c.wide}
          onDebate={() =>
            document
              .getElementById('todays-fight')
              ?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' })
          }
          style={{ marginHorizontal: c.edge }}
        />
        <Reveal>
          <Yours shelves={yours} c={c} onMeet={meet} />
        </Reveal>
        <Reveal>
          <News
            stories={stories}
            c={c}
            onStory={openStory}
            onMeet={meet}
            onEvents={() => go('/event')}
          />
        </Reveal>
        <Reveal>
          <OutNow
            from={out}
            c={c}
            onOpen={({ id }, comic) => go(`/${comic ? 'issue' : 'title'}/${id}`)}
          />
        </Reveal>
        <Reveal>
          <Movers heroes={data.wikiTrending ?? []} c={c} onMeet={meet} />
        </Reveal>
      </PaperSheet>

      <View nativeID="todays-fight" style={styles.fight}>
        <TodaysFight
          matchup={matchup ?? null}
          width={area.width}
          height={area.height}
          measured={area.ready}
          top={c.wide ? TOPBAR_HEIGHT : 36}
          onOpen={openFight}
          onArena={() => go('/versus')}
          onVoted={refresh}
        />
      </View>

      <PaperSheet foot style={[styles.sheet, c.wide && styles.sheetWide]}>
        <Reveal>
          <Ways c={c} onGo={go} />
        </Reveal>
        <Reveal>
          <Famous
            heroes={data.iconic ?? []}
            c={c}
            onMeet={meet}
            onAll={() => go('/category/most-iconic')}
          />
        </Reveal>
        <Reveal>
          <History debuts={data.debutsThisMonth ?? []} c={c} onIssue={(id) => go(`/issue/${id}`)} />
        </Reveal>
        <Reveal>
          <People title="New here" people={newest} c={c} onMeet={meet} />
        </Reveal>
        {favourites.length > 0 ? null : (
          <Reveal>
            <Join c={c} signedIn={!!user} onGo={() => go(user ? '/search' : loginHref(pathname))} />
          </Reveal>
        )}
        <View style={[styles.sponsor, { paddingHorizontal: c.edge }]}>
          <SponsorSlot placement="explore-feed" />
        </View>
      </PaperSheet>
      <HomeFooter heroCount={data.heroCount} onNavigate={go} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SURFACE.ink },
  sheet: { paddingTop: 26, paddingBottom: 48 },
  sheetWide: { paddingTop: 48, paddingBottom: 88 },
  /** The beige comes up over the end of it. */
  fight: { paddingBottom: PAPER_SHEET_RADIUS, backgroundColor: SURFACE.ink },
  sponsor: { marginTop: 56 },
});
