// app/(tabs)/explore.web.tsx — Home screen for web (spotlight + horizontal scroll rows).
// Search lives on the dedicated /search route; this screen is home-only.
//
// A composition layer: hooks, state and handlers live here; every section is a
// component in src/components/web/home/ that receives what it needs as props.
// File map: docs/features/explore-feed-and-pulse.md, "Web file map".
import { useEffect, useCallback } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import {
  COLORS,
  SURFACE,
  SURFACE_GRADIENT,
  SEAM_COLOR,
  pageGutter,
} from '../../src/constants/colors';
import { useAuth } from '../../src/hooks/useAuth';
import { Reveal } from '../../src/components/web/Reveal';
import { WebHomeSkeleton } from '../../src/components/web/HomeSkeleton';
import { loginHref } from '../../src/lib/loginRedirect';
import { RightNowBand } from '../../src/components/web/home/RightNowBand';
import { ArrivalLead } from '../../src/components/web/home/ArrivalLead';
import { useArrivalSubject } from '../../src/hooks/useArrivalSubject';
import { useExploreData } from '../../src/lib/query/exploreQueries';
import { HomeFooter } from '../../src/components/web/home/HomeFooter';
import { TOPBAR_HEIGHT } from '../../src/components/web/TopBar';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { idlePrefetchTopUniverses } from '../../src/lib/query/prefetchBrowse';
import { PulseTicker } from '../../src/components/web/home/PulseTicker';
import { SeoHead } from '../../src/components/web/SeoHead';
import { PublisherPods } from '../../src/components/web/home/PublisherPods';
import { HallOfFame } from '../../src/components/web/home/HallOfFame';
import { SponsorSlot } from '../../src/components/SponsorSlot';
import { ArenaSection } from '../../src/components/web/home/ArenaSection';
import { EngageRow } from '../../src/components/web/home/EngageRow';
import { FavouritesInvite } from '../../src/components/web/home/FavouritesInvite';
import { HomeRow } from '../../src/components/web/home/HomeRow';
import { LibrarySection } from '../../src/components/web/home/LibrarySection';
import { PortraitStripSpotlight } from '../../src/components/web/home/PortraitStripSpotlight';
import { MOBILE_STAGE_TOP } from '../../src/components/web/home/SpotlightPlate';

// ── Screen ────────────────────────────────────────────────────────────────────
export default function WebHomeScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const isMobile = width < 640;
  const gutter = pageGutter(width);
  const { user } = useAuth();

  // Explore opens on the hero stage and closes on the deep-navy footer, so the
  // whole screen reads as one immersive ink surface — top chrome and canvas both
  // lock to ink, declared together so the status bar and toolbar can't drift.
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });

  // Warm the flagship universes while the browser is idle — tapping Marvel/DC
  // then opens a fully cached page (no query, images already in HTTP cache).
  useEffect(() => {
    idlePrefetchTopUniverses();
  }, []);

  // One deck at every width. This used to drop to 3 below 900px, which let a
  // display constraint quietly delete five featured characters — the layout is
  // what should adapt, not the content.
  const optimalPoolSize = 8;

  // Shared, platform-neutral data layer (see useExploreData). Web keeps reading
  // rows via `homeData.*`; these aliases preserve the existing render references.
  const homeData = useExploreData();
  const { recentlyViewed, favourites, forYou } = homeData;
  const homeStarted = homeData.started;
  const totalHeroCount = homeData.heroCount;
  // The character named by the post this visitor arrived from, when there is
  // one. See useArrivalSubject — null for direct and organic traffic.
  const arrival = useArrivalSubject();
  const handlePress = useCallback(
    (id: string) => {
      router.push(`/character/${id}`);
    },
    [router],
  );

  const handleTitlePress = useCallback(
    (id: string) => {
      router.push(`/title/${id}` as Parameters<typeof router.push>[0]);
    },
    [router],
  );

  const handleIssuePress = useCallback(
    (issueId: string) => {
      router.push(`/issue/${issueId}` as Parameters<typeof router.push>[0]);
    },
    [router],
  );

  return (
    <View style={styles.root}>
      <SeoHead
        title="Mythique — Every universe. Every icon."
        description="Explore characters, teams, films and universes from across all fiction — Marvel, DC, Disney, anime, games and beyond — and pit any two against each other on Mythique."
        path="/"
      />
      {/* ── Content ──────────────────────────────────────────────────────────── */}
      {!homeStarted ? (
        <WebHomeSkeleton />
      ) : (
        <View style={[styles.scroll, styles.scrollDark, styles.discoverContent] as object}>
          {/* ── Home content — always rendered. On desktop, committed searches
               go to the dedicated /search route; on mobile-web the inline
               results below still appear. ───────────────────────────────────── */}
          {/* ── Dark stage: spotlight + stat pods + matchup ──────────────────
               Renders at all widths; each child handles its own responsive
               layout. The stage clears the floating header via its own
               paddingTop so the screen owns its clearance (bleedBehindNav). */}
          <View
            style={[styles.darkStage, isMobile && (styles.darkStageMobile as object)] as object}
          >
            {/* Above the spotlight, because it is the one card on this page
                chosen for THIS visitor: the character whose post brought them
                here. Null for almost everyone, which is correct — only traffic
                from a tagged social post names a subject. */}
            {!!arrival && <ArrivalLead hero={arrival} onPress={handlePress} />}
            {(homeData.spotlight?.length ?? 0) > 0 && (
              <PortraitStripSpotlight
                heroes={homeData.spotlight!.slice(
                  0,
                  Math.min(optimalPoolSize, homeData.spotlight!.length),
                )}
                onViewProfile={handlePress}
              />
            )}
            {/* Publisher doorways — glass pods on the ink stage, right under
                the spotlight (their original, correct home). */}
            <PublisherPods
              onNavigate={(path) => router.push(path as Parameters<typeof router.push>[0])}
            />
            {/* Engage row — today's matchup beside the daily game. */}
            <EngageRow
              matchup={homeData.matchup}
              gutter={gutter}
              isMobile={isMobile}
              router={router}
            />
          </View>

          {/* ── Orange ticker strip — live pulse, not wallpaper: today's battle
               and the biggest trending name ride alongside the catalogue stats. */}
          <PulseTicker
            heroCount={totalHeroCount ?? 0}
            newlyAddedCount={homeData.newlyAdded?.length ?? 0}
            pulses={[
              homeData.matchup
                ? `Today's Battle — ${homeData.matchup.heroA.name} vs ${homeData.matchup.heroB.name}`
                : null,
              homeData.wikiTrending?.[0] ? `Trending Now: ${homeData.wikiTrending[0].name}` : null,
            ].filter((s): s is string => !!s)}
          />

          {/* ── Right Now — the dynamic editorial zone (campaign + trending +
               personalized), its own dark chapter under the ticker. ───────── */}
          <RightNowBand
            campaign={homeData.campaigns?.[0] ?? null}
            onScreen={homeData.onScreen ?? []}
            comingSoon={homeData.comingSoon ?? []}
            streaming={homeData.streaming ?? []}
            trendingOnScreen={homeData.trendingOnScreen ?? []}
            personalized={homeData.trendingForUser ?? []}
            newComics={homeData.newComics}
            wikiTrending={homeData.wikiTrending ?? []}
            debuts={homeData.debutsThisMonth ?? []}
            pulse={homeData.pulse}
            liveEventName={homeData.liveEventName}
            onHeroPress={handlePress}
            onTitlePress={handleTitlePress}
            onIssuePress={handleIssuePress}
            onEventPress={(slug, edition) =>
              router.push(edition ? `/event/${slug}/${edition}` : `/event/${slug}`)
            }
            onArchivePress={() => router.push('/event')}
          />

          {/* Beige canvas — owns the carousel surface so the dark scroll
              background only shows on the dark stage and on overscroll. */}
          <View style={styles.beigeCanvas}>
            {/* ── Continue (returners) ──────────────────────────────────────── */}
            <Reveal>
              <HomeRow
                label="Personal"
                title="Jump Back In"
                heroes={recentlyViewed}
                onPress={handlePress}
              />
            </Reveal>

            {/* ── Picked For You — DISCOVERY: characters you haven't engaged
                 with yet, from your favourites' relationship graph + taste
                 affinity (get_my_for_you). Hidden when logged out / signal-less
                 (HomeRow nulls on empty). ─────────────────────────────────── */}
            <Reveal>
              <HomeRow
                label="Discover"
                title="Picked For You"
                heroes={forYou}
                onPress={handlePress}
              />
            </Reveal>

            {/* ── Hall of Fame — Most Iconic, authored: a chosen #1 + ranked list
                 instead of a flat rail of equals. ──────────────────────────── */}
            <Reveal>
              <HallOfFame heroes={homeData.iconic ?? []} onPress={handlePress} />
            </Reveal>

            {/* ── Browse the Universe — the category doorways ─────────────────── */}
            <Reveal>
              <LibrarySection
                browseCovers={homeData.browseCovers}
                gutter={gutter}
                isMobile={isMobile}
                router={router}
              />
            </Reveal>

            {/* ── Fresh to the Vault — the one temporal rail (not a category) ── */}
            <Reveal style={styles.afterGrid}>
              <HomeRow
                label="Fresh to the Vault"
                title="Newly Added"
                heroes={homeData.newlyAdded ?? []}
                onPress={handlePress}
              />
            </Reveal>

            {/* ── The sponsor slot — the page's ONE promo unit (house content
                 today; see the tasteful-sponsorship playbook). Supporters see
                 nothing here. ─────────────────────────────────────────────── */}
            <Reveal>
              <View style={{ paddingHorizontal: gutter } as object}>
                <SponsorSlot placement="explore-feed" />
              </View>
            </Reveal>

            {/* ── The Arena — one featured rivalry leads; the rest live in /versus. */}
            <Reveal>
              <ArenaSection
                rivalries={homeData.rivalries}
                gutter={gutter}
                isMobile={isMobile}
                router={router}
              />
            </Reveal>

            {/* ── For You — warm close. Distinct eyebrow from the "Personal /
                 Jump Back In" rail up top so the two don't read as a dupe.
                 Empty state is a conversion moment, never a silent gap. ────── */}
            <Reveal>
              {favourites.length > 0 ? (
                <HomeRow
                  label="For You"
                  title="Your Favourites"
                  heroes={favourites}
                  onPress={handlePress}
                />
              ) : (
                <FavouritesInvite
                  gutter={gutter}
                  isAuthed={!!user}
                  onCta={() => router.push(user ? '/search' : loginHref(pathname))}
                />
              )}
            </Reveal>
          </View>

          <HomeFooter
            heroCount={totalHeroCount}
            onNavigate={(path) => router.push(path as Parameters<typeof router.push>[0])}
          />
        </View>
      )}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.beige },
  scroll: { flex: 1 },
  // Desktop: the scroll surface is the dark stage colour, so overscroll at the
  // top reveals dark (not beige) and the floating header sits on continuous dark.
  scrollDark: { backgroundColor: COLORS.deepNavy } as object,
  // ── Dark stage (top of explore — spotlight + stat pods) ─────────────────────
  // Clears the transparent top bar; its deep-navy bg still bleeds up under the
  // bar's scrim so the seam is invisible.
  darkStage: {
    backgroundColor: COLORS.deepNavy,
    backgroundImage: SURFACE_GRADIENT.stageImmersive,
    paddingTop: TOPBAR_HEIGHT + 10,
    paddingBottom: 28,
  } as object,
  darkStageMobile: { paddingTop: MOBILE_STAGE_TOP, paddingBottom: 16 } as object,
  // Beige canvas owns the carousel section (sits on the dark scroll surface).
  // Comic-paper tactility — a faint halftone ink-dot grid + a whisper of vertical
  // light so the canvas reads as printed stock, not a flat fill.
  // The ink→paper seam signature: a rounded paper lip with the warm orange
  // hairline where the dark Right Now band hands over to the Library (mirrors
  // the native PaperSurface lip).
  beigeCanvas: {
    backgroundColor: COLORS.beige,
    backgroundImage:
      'radial-gradient(rgba(41,60,67,0.09) 1.1px, transparent 1.8px), linear-gradient(to bottom, rgba(255,255,255,0.85), rgba(255,255,255,0) 620px)',
    backgroundSize: '18px 18px, 100% 100%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderTopColor: SEAM_COLOR,
    // Mirror the lip at the bottom edge — the paper lifts off the ink at both
    // ends, so the sheet reads as one object resting on the dark floor.
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    borderBottomWidth: 1,
    borderBottomColor: SEAM_COLOR,
    paddingTop: 40,
    paddingBottom: 24,
  } as object,
  // Breathing room between the browse grid and the "Newly Added" rail.
  afterGrid: { marginTop: 44 },
  // ── Home layout ──────────────────────────────────────────────────────────────
  discoverContent: {
    paddingTop: 0,
    paddingBottom: 0,
    width: '100%',
  } as object,
});
