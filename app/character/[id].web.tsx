import { useCallback, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { useSkeletonAnim } from '../../src/components/web/Skeleton';
import { useLocalSearchParams, useRouter, usePathname } from 'expo-router';
import { NotFoundView, LoadErrorView } from '../../src/components/NotFoundView';
import { getHeroById, heroRowToCharacterData } from '../../src/lib/db/heroes';
import { loginHref } from '../../src/lib/loginRedirect';
import { FamilyCanvas } from '../../src/components/family/FamilyCanvas.web';
import { useHeroHouses } from '../../src/hooks/useHeroHouses';
import { useHeroDetail } from '../../src/hooks/useHeroDetail';
import { useHeroTeams } from '../../src/hooks/useHeroTeams';
import { useSkeletonTransition } from '../../src/hooks/useSkeletonTransition';
import { FadeOutSkeleton } from '../../src/components/ui/FadeOutSkeleton';
import { ContributeSheet } from '../../src/components/contribute/ContributeSheet';
import { ReportSheet } from '../../src/components/report/ReportSheet';
import { heroImageSource, heroGridImageSource } from '../../src/constants/heroImages';
import { COLORS, SURFACE } from '../../src/constants/colors';
import { deriveCharacterTheme } from '../../src/lib/accent';
import { isPresentableFact } from '../../src/lib/characterFacts';
import {
  alignmentLabel as taxoAlignment,
  originLabel as taxoOrigin,
} from '../../src/lib/characterTaxonomy';
import { MOTION } from '../../src/lib/motion';
import {
  VT_PORTRAIT,
  consumeMorphArrival,
  beginMorphReturn,
  endMorphReturn,
  withViewTransition,
} from '../../src/lib/viewTransition';
import {
  SectionDotRail,
  type RailSection,
} from '../../src/components/web/character/SectionDotRail';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { FirstIssueModal } from '../../src/components/FirstIssueModal';
import { TOPBAR_HEIGHT } from '../../src/components/web/TopBar';
import { ImageLightbox } from '../../src/components/ImageLightbox';
import { SeoHead } from '../../src/components/web/SeoHead';
import { PageEndCap } from '../../src/components/web/PageEndCap';
import { SITE_URL } from '../../src/constants/site';
// The page's sections. This file owns the data (useHeroDetail), the derived
// values and every piece of UI state; each section is a view over the one
// CharacterPageModel assembled below. File map: docs/features/character-page.md.
import { STAT_CONFIG } from '../../src/components/web/character/PowerProfile';
import { CharacterSkeleton } from '../../src/components/web/character/CharacterSkeleton';
import { DesktopStage } from '../../src/components/web/character/DesktopStage';
import { DesktopMainColumn } from '../../src/components/web/character/DesktopMainColumn';
import { DesktopSideColumn } from '../../src/components/web/character/DesktopSideColumn';
import { MobileHero } from '../../src/components/web/character/MobileHero';
import { MobileSheet } from '../../src/components/web/character/MobileSheet';
import { ContributeFooter } from '../../src/components/web/character/ContributeFooter';
import type {
  CharacterPageModel,
  EditTarget,
  LightboxImage,
  ReportTarget,
} from '../../src/components/web/character/types';

// Stable identity — SectionDotRail re-attaches its IntersectionObserver whenever
// this array changes, so it must not be re-created on every render.
const RAIL_SECTIONS: RailSection[] = [
  { id: 'sec-power', label: 'Power', icon: 'flash' },
  { id: 'sec-abilities', label: 'Abilities', icon: 'sparkles' },
  { id: 'sec-relations', label: 'Relations', icon: 'people' },
  { id: 'sec-legend', label: 'Legend', icon: 'ribbon' },
  { id: 'sec-print', label: 'In Print', icon: 'library' },
];

export default function WebCharacterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 700;
  // The stage's identity band puts the title and the meta pills side by side and
  // reserves 324px for the overlapping portrait. That needs real width: on an
  // iPad in portrait (820) the title column was squeezed to ~100px, which broke
  // the name mid-word ("Batma / n" — RNW sets word-wrap:break-word on Text) and
  // forced every trait pill onto its own line. Below this the band stacks.
  const stageWide = width >= 1100;

  // Document scroll so the page bleeds edge-to-edge under the iOS Safari toolbar.
  // Before the skeleton early-return so it applies in both states. Canvas is ink
  // and must stay ink: in a Safari tab ONE canvas colour tints BOTH the status-bar
  // zone and the bottom toolbar (env-inset covers are 0-height there), and the
  // tint is re-sampled across scroll/toolbar states — a paper canvas makes the
  // status zone flash beige over the dark hero depending on scroll history.
  // Bottom seamlessness comes from the page CLOSING on ink instead (PageEndCap
  // after the beige sheet), so both bars read ink in every scroll state.
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });

  const skeletonOpacity = useSkeletonAnim();
  // Houses this character belongs to — the link out of the family section and
  // into the whole dynasty. Jon Snow is in two.
  const {
    data,
    setData,
    heroRow,
    heroPortraitUrl,
    user,
    isAdmin,
    comicVineLoading,
    statsGenerating,
    notFound,
    loadError,
    favourited,
    favLoading,
    galleryImages,
    newIssues,
    family,
    narrative,
    eventMoments,
    titles,
    portrayals,
    links,
    retryLoad,
    toggleFavourite,
    powerTotal,
    percentile,
    relatedHeroMap,
    enemyNames,
    allyNames,
    teammateNames,
  } = useHeroDetail({ id });
  const heroHouses = useHeroHouses(heroRow?.id ?? null);

  // Portrait morph arrival: if we got here by tapping a hero card, the card
  // stashed its art here so we can paint the portrait immediately — even in the
  // skeleton state before stats load — and tag it with the shared name so the
  // card art morphs into it. Read once on mount.
  const [morphArt] = useState(() => consumeMorphArrival(String(id)));

  // Ambient per-character palette — blurhash average color → publisher → teal.
  // On a morph arrival the card's stashed blurhash/publisher seed the SAME
  // derivation before heroRow loads, so the skeleton stage wears the
  // character's own colours and the crossfade doesn't shift the atmosphere.
  const theme = useMemo(
    () =>
      deriveCharacterTheme({
        portrait_blurhash: heroRow?.portrait_blurhash ?? morphArt?.blurhash,
        publisher:
          heroRow?.publisher ?? data?.stats.biography.publisher ?? morphArt?.publisher ?? null,
      }),
    [heroRow, data, morphArt],
  );

  // Cold-load choreography (mirrors the title page): a single `loading` flag drives
  // a four-phase skeleton→content transition so the swap reads as a cross-dissolve.
  //   pre       — within the anti-flash window: show only the deepNavy shell, so an
  //               instant/cached load never flashes a half-frame of skeleton.
  //   skeleton  — load outlasted the window: show the full-page skeleton.
  //   crossfade — data arrived after the skeleton showed: render the real page and
  //               dissolve the skeleton out on top of it (placeholders resolve in
  //               place), so the body never hard-cuts.
  // Morph arrivals never see this skeleton machine — they render the real page
  // immediately (progressive hydration, below); this drives plain cold loads.
  const coldPhase = useSkeletonTransition(!data);

  // View-only UI state (edit affordances, first-issue modal, tabs, lightbox, stage).
  const [statsEditing, setStatsEditing] = useState(false);
  const [factsEditing, setFactsEditing] = useState(false);
  const [contributeMenu, setContributeMenu] = useState(false);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<LightboxImage[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [reportCtx, setReportCtx] = useState<ReportTarget | null>(null);
  // Measured desktop stage height — lets the overlapping portrait anchor to a
  // constant top position regardless of how much identity content the stage has.
  const [stageHeight, setStageHeight] = useState(0);

  // A morph arrival owns the entrance choreography: the portrait morph + the
  // skeleton crossfade ARE the entrance, so per-section Reveal rises would read
  // as content jumping underneath them — render those settled instead.
  const arrivedViaMorph = !!morphArt;
  const [portraitTagged, setPortraitTagged] = useState(arrivedViaMorph);
  useEffect(() => {
    if (!portraitTagged) return undefined;
    const t = setTimeout(() => setPortraitTagged(false), MOTION.entrance);
    return () => clearTimeout(t);
  }, [portraitTagged]);
  const portraitVT = portraitTagged ? ({ viewTransitionName: VT_PORTRAIT } as object) : null;

  // Choreographed back: play the forward morph in reverse. Tag the portrait
  // synchronously (so it lands in the transition's "old" snapshot), mark this
  // hero as the return target (the matching card on the screen below tags
  // itself for the "new" snapshot via useHeroMorph), and navigate inside a view
  // transition — the portrait shrinks back into the exact card it grew from.
  // With no matching card (deep link, different origin) the name is unpaired
  // and it degrades to the soft root cross-fade; in unsupported browsers
  // withViewTransition falls back to a plain navigation.
  const goBack = useCallback(() => {
    flushSync(() => setPortraitTagged(true));
    beginMorphReturn(String(id));
    // Flips the corner-radius keyframes to the return direction (0 → rounded)
    // for the duration of the transition — see +html.tsx.
    document.documentElement.classList.add('vt-returning');
    const t = withViewTransition(() =>
      router.canGoBack() ? router.back() : router.replace('/explore'),
    );
    const done = () => {
      endMorphReturn();
      document.documentElement.classList.remove('vt-returning');
    };

    // Un-tag the card once the morph settles (or immediately on the fallback
    // path); a timer backstops a transition that never resolves.
    if (t?.finished) {
      t.finished.then(done, done);
    } else {
      done();
    }
    setTimeout(done, 800);
  }, [id, router]);
  // The exact (already-cached) image the card was showing — used as the content
  // portrait's placeholder so, on a morph arrival, it paints crisp immediately
  // and upgrades to full-res without flashing through a blur.
  const morphGridUri = morphArt
    ? (morphArt.grid
        ? heroGridImageSource(
            morphArt.id,
            morphArt.image_url,
            morphArt.portrait_url,
            morphArt.image_md_url,
            morphArt.gridWidth,
          )
        : heroImageSource(morphArt.id, morphArt.image_url, morphArt.portrait_url)
      ).uri || undefined
    : undefined;

  // Priority: Supabase portrait → local bundled → API image → CDN
  const heroImage = id
    ? heroImageSource(
        id,
        data?.stats.image.url ?? morphArt?.image_url ?? null,
        data?.stats.image.portraitUrl ?? morphArt?.portrait_url ?? null,
      )
    : null;

  // Once the stage (with the big hero name) has scrolled out of view, fade the
  // name into the sticky portrait so you always know who you're looking at.
  const [nameRevealed, setNameRevealed] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const threshold = (stageHeight || 280) - (TOPBAR_HEIGHT + 56);
    const onScroll = () => setNameRevealed(window.scrollY > threshold);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [stageHeight]);

  // Affiliations + their team-id resolution are derived BEFORE any early return
  // so these hooks run on every render (data may be null / errored on first paint).
  // Deduped — team names repeat in the raw data and they key the chip list.
  const affiliations: string[] = Array.from(
    new Set(
      data?.details.teams?.length
        ? data.details.teams
        : (data?.stats.connections['group-affiliation'] ?? '')
            .split(/[,;]/)
            .map((s) => s.trim())
            .filter(isPresentableFact),
    ),
  );
  // Affiliations that match a real team become doorways into /team/[id].
  const resolveTeamId = useHeroTeams(affiliations);

  if (notFound) {
    return (
      <NotFoundView
        stamp="Missing"
        stampColor={COLORS.red}
        icon="person"
        headline="Whereabouts unknown"
        subline="No such character in the archive."
        actions={[
          { label: 'Back to Discover', primary: true, onPress: () => router.replace('/') },
          { label: 'Search characters', onPress: () => router.replace('/search') },
        ]}
      />
    );
  }

  if (loadError) {
    return (
      <LoadErrorView
        actions={[
          { label: 'Retry', primary: true, onPress: retryLoad },
          { label: 'Go back', onPress: () => router.back() },
        ]}
      />
    );
  }

  // Progressive hydration (morph arrivals): render the REAL page from the very
  // first frame using a synthetic CharacterData built from the card's stashed
  // art — name, portrait, publisher and theme are all already known, so the
  // page structure, stage and portrait are pixel-identical from the start and
  // the morph lands directly on the live portrait. Regions whose data hasn't
  // arrived yet render their own inline placeholders (gated on `hydrating`)
  // and resolve in place — there is no page-level skeleton swap at all.
  const view =
    data ??
    (morphArt
      ? heroRowToCharacterData({
          id: morphArt.id,
          name: morphArt.name ?? '',
          image_url: morphArt.image_url ?? null,
          portrait_url: morphArt.portrait_url ?? null,
          image_md_url: morphArt.image_md_url ?? null,
          publisher: morphArt.publisher ?? null,
          portrait_blurhash: morphArt.blurhash ?? null,
        } as unknown as Parameters<typeof heroRowToCharacterData>[0])
      : null);
  const hydrating = !data && !!morphArt;

  if (!view) {
    // Plain cold load (no morph): deepNavy shell so the `pre` window (and a web
    // refresh) fuses with the boot LogoLoader and the skeleton's dark stage —
    // no beige flash in between.
    return (
      <View style={styles.loadingShell}>
        {coldPhase === 'skeleton' ? (
          <CharacterSkeleton
            isDesktop={isDesktop}
            showHeart={!!user}
            // Seed the page-owned stage measurement so the real page (and the
            // crossfade overlay) mount with the portrait already anchored where
            // the skeleton put it — no fallback-frame jump at the handoff.
            stageHeight={stageHeight}
            onStageHeight={setStageHeight}
          />
        ) : null}
      </View>
    );
  }

  const { stats, details } = view;

  // Per-page SEO: title from name + publisher, description from the bio (HTML
  // stripped + truncated), OG image from the hero's portrait.
  const seoPublisher = stats.biography.publisher || 'Character';
  // The biography HTML used to be the second choice here. It is no longer
  // fetched by this screen — it reached 398 KB on Batman and was being pulled
  // to every character page — so a hero with no summary now takes the generic
  // line (543 of them). No SEO cost: crawlers are served by api/bot-page.ts,
  // which does its own query and still reads `description`. This tag is only
  // ever seen by a real browser.
  const seoRaw =
    details.summary || `${stats.name} — powers, stats, first appearance and more on Mythique.`;
  const seoDesc =
    seoRaw
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 155)
      .trim() + (seoRaw.length > 155 ? '…' : '');
  // Branded 1200×630 card from the OG renderer (falls back to the raw portrait
  // for heroes with no art — the renderer handles that itself too).
  const seoImage = `${SITE_URL}/api/og?hero=${encodeURIComponent(String(id))}`;

  // Editable-field → current value, shared by the mobile dossier editor and the
  // desktop contribute card (the screen has both stats + details).
  const editValues: Record<string, string | null | undefined> = {
    // Profile
    full_name: stats.biography['full-name'],
    alter_egos: stats.biography['alter-egos'],
    aliases: (stats.biography.aliases ?? []).filter(isPresentableFact).join('\n'),
    place_of_birth: stats.biography['place-of-birth'],
    first_appearance: stats.biography['first-appearance'],
    origin: details.origin,
    // Appearance
    gender: stats.appearance.gender,
    race: stats.appearance.race,
    height_imperial: stats.appearance.height?.[0],
    weight_imperial: stats.appearance.weight?.[0],
    eye_color: stats.appearance['eye-color'],
    hair_color: stats.appearance['hair-color'],
    // Connections
    occupation: stats.work.occupation,
    base: stats.work.base,
    group_affiliation: stats.connections['group-affiliation'],
  };

  // Re-derive from the freshly-edited DB row so the page reflects the change.
  const reloadHero = () => {
    getHeroById(stats.id)
      .then((hero) => hero && setData(heroRowToCharacterData(hero)))
      .catch(() => {});
  };

  const alias =
    stats.biography['full-name'] &&
    stats.biography['full-name'] !== stats.name &&
    stats.biography['full-name'] !== '-'
      ? stats.biography['full-name']
      : null;

  const alignmentColor = (() => {
    const a = (stats.biography.alignment ?? '').toLowerCase();
    if (a === 'good') return COLORS.blue;
    if (a === 'bad') return COLORS.red;
    return COLORS.orange;
  })();

  // Wording now comes from src/lib/characterTaxonomy.ts — this half said
  // "Anti-Hero" where native said "Neutral" for the same 919 characters.
  const alignmentLabel = taxoAlignment(stats.biography.alignment);
  const originLabel = taxoOrigin(details.origin);

  const statValues = STAT_CONFIG.map(({ key }) =>
    parseInt((stats.powerstats as Record<string, string>)[key] ?? '0', 10),
  ).filter((n) => !isNaN(n) && n > 0);
  const powerScore =
    statValues.length > 0
      ? Math.round(statValues.reduce((a, b) => a + b, 0) / statValues.length)
      : null;

  // How far the side-column portrait overlaps up into the stage. Anchored to a
  // constant top (TOPBAR_HEIGHT + 24) by clamping the overlap to the stage height,
  // so a shorter stage never pushes the portrait under the floating nav. With the
  // controls row gone the portrait can ride higher. Falls back to the design
  // default until the stage has been measured.
  const portraitOverlap = stageHeight
    ? -Math.min(300, Math.max(0, stageHeight - (TOPBAR_HEIGHT + 8)))
    : -300;

  // One model for every section — the props each component reads are the
  // same values the inline JSX used to close over.
  const model: CharacterPageModel = {
    id,
    router,
    view,
    stats,
    details,
    heroRow,
    heroImage,
    theme,
    isDesktop,
    stageWide,
    hydrating,
    arrivedViaMorph,
    skeletonOpacity,
    comicVineLoading,
    statsGenerating,
    isAdmin,
    user,
    favourited,
    favLoading,
    toggleFavourite,
    goBack,
    narrative,
    alias,
    alignmentLabel,
    originLabel,
    alignmentColor,
    powerScore,
    powerTotal,
    percentile,
    portraitVT,
    morphGridUri,
    portraitOverlap,
    nameRevealed,
    setStageHeight,
    statsEditing,
    setStatsEditing,
    factsEditing,
    setFactsEditing,
    setEditTarget,
    editValues,
    enemyNames,
    allyNames,
    teammateNames,
    affiliations,
    resolveTeamId,
    relatedHeroMap,
    titles,
    eventMoments,
    portrayals,
    newIssues,
    galleryImages,
    links,
    family,
    heroHouses,
    setLightboxImages,
    setLightboxIndex,
  };

  return (
    <>
      <SeoHead
        title={`${stats.name} — ${seoPublisher} | Mythique`}
        description={seoDesc}
        path={`/character/${id}`}
        image={seoImage}
      />
      <View style={[styles.scroll, styles.scrollContent] as object}>
        {/* ── Desktop: cinematic identity stage. Mobile uses the native-style
            immersive portrait header inside the body branch below. ── */}
        {isDesktop ? <DesktopStage {...model} /> : null}

        {/* ── Body ── */}
        <View style={styles.bodyWrap}>
          {isDesktop ? (
            <>
              {/* Quiet section dot-rail — only where there's gutter to hold it.
                  The rail is fixed at the far left while the body is centred at
                  1180 max, so at exactly 1180 (iPad landscape) it had no gutter
                  to sit in and crowded the content against the edge. Needs the
                  content max plus room for the rail on both sides. */}
              {width >= 1320 ? (
                <SectionDotRail accent={theme.accent} sections={RAIL_SECTIONS} />
              ) : null}
              <View style={styles.bodyDesktopNew}>
                {/* Main column — continuous editorial sections */}
                <DesktopMainColumn {...model} />

                {/* Side column — overlapping portrait + quick facts */}
                <DesktopSideColumn {...model} />
              </View>
              {family.length > 0 ? (
                <View style={styles.familyBand}>
                  <FamilyCanvas
                    heroName={stats.name}
                    heroImage={stats.image.portraitUrl || stats.image.url || null}
                    heroAvatar={heroRow?.avatar_url ?? null}
                    heroId={heroRow?.id ?? null}
                    members={family}
                    houses={heroHouses}
                  />
                </View>
              ) : null}
            </>
          ) : (
            /* ── Mobile: native-style immersive single scroll ── */
            <View>
              {/* Immersive portrait header */}
              <MobileHero {...model} />

              {/* Beige content sheet rising over the hero */}
              <MobileSheet {...model} />
            </View>
          )}

          {/* Open invitation to contribute — expands into a small menu of the
              contributions not tied to a section (a fact, or a report). */}
          <ContributeFooter
            contributeMenu={contributeMenu}
            setContributeMenu={setContributeMenu}
            setEditTarget={setEditTarget}
            setReportCtx={setReportCtx}
          />
        </View>

        {/* Close the paper sheet onto the ink floor — the page must END on ink
            (canvas colour) so the iOS toolbar frosts dark in every scroll state.
            See PageEndCap for the full why. */}
        <PageEndCap />

        <ContributeSheet
          visible={editTarget !== null}
          onClose={() => setEditTarget(null)}
          heroId={stats.id}
          heroName={stats.name}
          field={editTarget?.field ?? null}
          report={editTarget?.report ?? false}
          currentValue={editTarget?.current ?? null}
          user={user}
          isAdmin={isAdmin}
          priorCount={0}
          onRequestSignIn={() => router.push(loginHref(pathname))}
          onSubmitted={() => {
            if (isAdmin) reloadHero();
          }}
        />
        <ReportSheet
          visible={reportCtx !== null}
          onClose={() => setReportCtx(null)}
          heroId={stats.id}
          heroName={stats.name}
          context={reportCtx?.context ?? 'page'}
          imageUrl={reportCtx?.imageUrl ?? null}
          portraitUrl={heroPortraitUrl}
          user={user}
          onRequestSignIn={() => router.push(loginHref(pathname))}
        />
        {/* end mobile */}
      </View>
      {showIssueModal && data?.firstIssue ? (
        <FirstIssueModal firstIssue={data.firstIssue} onClose={() => setShowIssueModal(false)} />
      ) : null}
      {lightboxImages.length > 0 ? (
        <ImageLightbox
          images={lightboxImages}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxImages([])}
          onReport={(img) => setReportCtx({ context: 'image', imageUrl: img.url })}
        />
      ) : null}
      {/* Crossfade reveal: the real page sits settled underneath while the same
          skeleton dissolves off the top of it — so placeholders resolve in place
          instead of the body hard-cutting in. Only mounts the one transition tick
          after data lands (and only if the skeleton was actually shown). */}
      {/* Plain cold loads only — morph arrivals hydrate in place, no overlay. */}
      {coldPhase === 'crossfade' && !morphArt ? (
        <FadeOutSkeleton>
          <CharacterSkeleton isDesktop={isDesktop} showHeart={!!user} stageHeight={stageHeight} />
        </FadeOutSkeleton>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  scroll: { minHeight: '100lvh', backgroundColor: COLORS.beige } as object,
  // Cold-load shell: deepNavy so the anti-flash `pre` window (and web refresh)
  // fuses with the boot LogoLoader and the skeleton's dark stage — no beige flash.
  loadingShell: { flex: 1, backgroundColor: COLORS.deepNavy },
  // Scroll content is full-width so the dark stage can bleed edge-to-edge;
  // the body re-constrains itself to a centred reading column.
  scrollContent: { width: '100%' },
  bodyWrap: { maxWidth: 1180, alignSelf: 'center', width: '100%', paddingBottom: 0 },
  familyBand: { paddingHorizontal: 24, paddingBottom: 24, marginTop: -8 },
  // ── Desktop body — main editorial column + overlapping side rail ─────────────
  bodyDesktopNew: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
    padding: 24,
  },
});
