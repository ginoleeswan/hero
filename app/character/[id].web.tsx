import { useCallback, useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { View, StyleSheet } from 'react-native';
import { useSkeletonAnim } from '../../src/components/web/Skeleton';
import { useLocalSearchParams, useRouter, usePathname } from 'expo-router';
import { NotFoundView, LoadErrorView } from '../../src/components/NotFoundView';
import { getHeroById, heroRowToCharacterData } from '../../src/lib/db/heroes';
import { loginHref } from '../../src/lib/loginRedirect';
import { useHeroHouses } from '../../src/hooks/useHeroHouses';
import { useHeroDetail } from '../../src/hooks/useHeroDetail';
import { useHeroTeams } from '../../src/hooks/useHeroTeams';
import { useTeamFaces } from '../../src/hooks/useTeamFaces';
import { useSkeletonTransition } from '../../src/hooks/useSkeletonTransition';
import { useStageArea } from '../../src/hooks/useStageArea';
import { FadeOutSkeleton } from '../../src/components/ui/FadeOutSkeleton';
import { ContributeSheet } from '../../src/components/contribute/ContributeSheet';
import { ReportSheet } from '../../src/components/report/ReportSheet';
import { heroImageSource, heroGridImageSource } from '../../src/constants/heroImages';
import { COLORS, SURFACE } from '../../src/constants/colors';
import { deriveCharacterTheme } from '../../src/lib/accent';
import { isPresentableFact } from '../../src/lib/characterFacts';
import { statsOf } from '../../src/lib/character/page';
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
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { ImageLightbox } from '../../src/components/ImageLightbox';
import { SeoHead } from '../../src/components/web/SeoHead';
import { SITE_URL } from '../../src/constants/site';
// This file owns the data (useHeroDetail), the derived values and every piece of
// UI state; CharacterPage puts the sections in order, and each one is a view over
// the one CharacterPageModel assembled below. See docs/features/character-page.md.
import { CharacterPage } from '../../src/components/web/character/CharacterPage';
import { CharacterSkeleton } from '../../src/components/web/character/CharacterSkeleton';
import type {
  CharacterPageModel,
  EditTarget,
  LightboxImage,
  ReportTarget,
} from '../../src/components/web/character/types';

export default function WebCharacterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const pathname = usePathname();
  const area = useStageArea();

  // Document scroll so the page bleeds edge-to-edge under the iOS Safari toolbar.
  // Before the skeleton early-return so it applies in both states. Canvas is ink
  // and must stay ink: in a Safari tab ONE canvas colour tints BOTH the status-bar
  // zone and the bottom toolbar (env-inset covers are 0-height there), and the
  // tint is re-sampled across scroll/toolbar states — a paper canvas makes the
  // status zone flash beige over the dark hero depending on scroll history.
  // Bottom seamlessness comes from the page CLOSING on ink instead (PageEndCap),
  // so both bars read ink in every scroll state.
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

  // View-only UI state (what is being edited, and the lightbox).
  const [statsEditing, setStatsEditing] = useState(false);
  const [factsEditing, setFactsEditing] = useState(false);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [lightboxImages, setLightboxImages] = useState<LightboxImage[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [reportCtx, setReportCtx] = useState<ReportTarget | null>(null);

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
  const teamFaces = useTeamFaces(affiliations, resolveTeamId);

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
          <CharacterSkeleton area={area} opacity={skeletonOpacity} />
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

  // Editable field → current value, for the facts' editor.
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

  // Wording now comes from src/lib/characterTaxonomy.ts — this half said
  // "Anti-Hero" where native said "Neutral" for the same 919 characters.
  const alignmentLabel = taxoAlignment(stats.biography.alignment);
  const originLabel = taxoOrigin(details.origin);

  const measures = statsOf(stats.powerstats);
  const rated = (measures ?? []).flatMap((m) => m.value || []);
  const powerScore =
    rated.length > 0 ? Math.round(rated.reduce((a, b) => a + b, 0) / rated.length) : null;
  // Wikidata's year where it has one, or the date on the first comic they were in.
  const firstYear =
    links?.firstAppearanceYear ?? (parseInt(view.firstIssue?.coverDate ?? '', 10) || null);

  // One model for every section — the props each component reads are the
  // same values the inline JSX used to close over.
  const model: CharacterPageModel = {
    id,
    router,
    view,
    stats,
    details,
    heroRow,
    theme,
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
    firstYear,
    measures,
    canFight: measures !== null,
    powerScore,
    percentile,
    portraitVT,
    morphGridUri,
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
    teamFaces,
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
      <CharacterPage page={model} area={area} setReportCtx={setReportCtx} />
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
          <CharacterSkeleton area={area} opacity={skeletonOpacity} />
        </FadeOutSkeleton>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  // Cold-load shell: deepNavy so the anti-flash `pre` window (and web refresh)
  // fuses with the boot LogoLoader and the skeleton's dark stage — no beige flash.
  loadingShell: { flex: 1, backgroundColor: COLORS.deepNavy },
});
