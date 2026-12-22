// app/category/[slug].web.tsx — Full grid view for a hero category (web)
import { memo, useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  StyleSheet,
  Animated,
  useWindowDimensions,
} from 'react-native';
import { Text, TextInput } from '../../src/components/ui/Text';
import { useSkeletonGlow } from '../../src/components/web/Skeleton';
import { useLocalSearchParams, useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  getUniverseMontage,
  getCategoryMontage,
  getFranchiseMontage,
  getCategoryFacetCounts,
  CATEGORY_LABELS,
  CATEGORY_DESCRIPTIONS,
  type CategorySlug,
  type Hero,
} from '../../src/lib/db/heroes';
import {
  useCategoryHeroes,
  useUniverseHeroes,
  useFranchiseHeroes,
} from '../../src/lib/query/heroQueries';
import { flattenCategoryPages } from '../../src/lib/query/heroCache';
import { publisherBySlug, brandForPublisher } from '../../src/constants/publishers';
import { SeoHead } from '../../src/components/web/SeoHead';
import {
  activeFilterList,
  type CategoryFilters,
  type FacetCounts,
} from '../../src/lib/db/categoryFilters';
import { useCategoryFilters } from '../../src/hooks/useCategoryFilters';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { FilterRail } from '../../src/components/web/category/FilterRail';
import { FilterSheet } from '../../src/components/web/category/FilterSheet';
import { ActiveFilterChips } from '../../src/components/web/category/ActiveFilterChips';
import { HeroImage } from '../../src/components/HeroImage';
import {
  COLORS,
  SURFACE,
  SURFACE_GRADIENT,
  SEAM_COLOR,
  CONTENT_MAX_WIDTH,
  INK_TEXT,
  PAPER_TEXT,
} from '../../src/constants/colors';
import { HouseCard } from '../../src/components/family/HouseIndex';
import { useUniverseHouses } from '../../src/hooks/useHouseList';
import { TOPBAR_HEIGHT } from '../../src/components/web/TopBar';
import { SEARCH_CHIP } from '../../src/components/web/searchChip';
import { HeroPeek, type PeekHero } from '../../src/components/compare/HeroPeek';
import { BrowseBanner } from '../../src/components/web/category/BrowseBanner';
import { pressTransform } from '../../src/components/web/pressStyles';
import { useHeroMorph } from '../../src/hooks/useHeroMorph';
import { cardNameSize } from '../../src/lib/game/fit';

// Publishers (marvel/dc/image/dark-horse) are NOT here — they're universes now,
// served by /universe/[slug] (this same screen, resolved via the registry).
/** House-band card geometry. Shared by the row-capacity arithmetic and the cards. */
const HOUSE_CARD_W = 186;
const HOUSE_CARD_GAP = 14;

const VALID_SLUGS = new Set<CategorySlug>([
  'popular',
  'villain',
  'xmen',
  'anti-heroes',
  'strongest',
  'most-intelligent',
  'most-iconic',
  'franchise-icons',
  'anime',
  'video-games',
  'horror',
  'magic',
  'aliens',
  'mythology',
]);

// ── Skeleton card (mirrors HeroCard: same shape + a faint name-bar hint) ───────
// Surface-navy fill with a calm unison breath (see useSkeletonGlow); the card
// silhouette + name line make it read as a deliberate placeholder for the real
// card, so the swap to content is seamless.
function SkeletonCard() {
  const ref = useSkeletonGlow(true);
  return (
    <View ref={ref} style={sk.wrap as object}>
      <View style={sk.nameBar as object} />
    </View>
  );
}

const sk = StyleSheet.create({
  wrap: {
    width: '100%', // WebKit won't stretch an aspect-ratio grid item to the track — force the inline size
    borderRadius: 10,
    aspectRatio: '3 / 4',
    overflow: 'hidden',
    justifyContent: 'flex-end',
    padding: 12,
  } as object,
  // Hints the hero name that sits bottom-left on the real card.
  nameBar: {
    width: '64%',
    height: 11,
    borderRadius: 4,
    backgroundColor: 'rgba(245,235,220,0.12)',
  } as object,
});

// ── Card ──────────────────────────────────────────────────────────────────────
// Memoized with a stable handler contract (the hero is passed back to the
// handlers) so late-arriving state (facet counts, peek) doesn't re-reconcile
// all 30 cards — the search grid's pattern.
const HeroCard = memo(function HeroCard({
  hero,
  priority,
  gridWidth,
  onPress,
  onPeek,
}: {
  hero: Hero;
  priority?: 'high';
  /** Image derivative width — mobile 3-col cells need ~360px, not 600. */
  gridWidth?: number;
  onPress: (id: string) => void;
  onPeek?: (hero: Hero) => void;
}) {
  const onInfo = onPeek ? () => onPeek(hero) : undefined;
  const { morphName, run } = useHeroMorph({
    id: String(hero.id),
    name: hero.name,
    image_url: hero.image_url,
    portrait_url: hero.portrait_url,
    blurhash: hero.portrait_blurhash,
    publisher: hero.publisher,
    image_md_url: hero.image_md_url,
    grid: true,
    gridWidth,
  });
  return (
    <Pressable
      onPress={() => run(() => onPress(String(hero.id)))}
      onLongPress={onInfo}
      delayLongPress={300}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) =>
        [
          card.wrap,
          hovered && !pressed && (card.wrapHover as object),
          pressTransform({ hovered, pressed }),
        ] as object
      }
    >
      {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
        <>
          <View
            style={
              [
                card.imageWrap,
                morphName ? ({ viewTransitionName: morphName } as object) : null,
              ] as object
            }
          >
            <HeroImage
              id={String(hero.id)}
              name={hero.name}
              imageUrl={hero.image_url}
              portraitUrl={hero.portrait_url}
              imageMdUrl={hero.image_md_url}
              blurhash={hero.portrait_blurhash}
              grid
              gridWidth={gridWidth}
              contentFit="cover"
              contentPosition={{ top: 0, left: '50%' }}
              style={StyleSheet.absoluteFill}
              recyclingKey={String(hero.id)}
              transition={150}
              priority={priority}
            />
          </View>
          <View style={card.overlay as object} />
          <View style={card.bottom}>
            <Text
              style={[card.name as object, { fontSize: cardNameSize(hero.name) }]}
              numberOfLines={2}
            >
              {hero.name}
            </Text>
          </View>
          {onInfo && (
            <Pressable
              onPress={onInfo}
              accessibilityLabel={`About ${hero.name}`}
              pointerEvents={hovered ? 'auto' : 'none'}
              style={({ hovered: chipHovered }: { pressed: boolean; hovered?: boolean }) =>
                [
                  card.infoChip,
                  { opacity: hovered ? 1 : 0 },
                  chipHovered && (card.infoChipHover as object),
                ] as object
              }
            >
              <Ionicons name="information" size={15} color={COLORS.beige} />
            </Pressable>
          )}
        </>
      )}
    </Pressable>
  );
});

const card = StyleSheet.create({
  wrap: {
    width: '100%', // WebKit won't stretch an aspect-ratio grid item to the track — force the inline size
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: COLORS.navy,
    cursor: 'pointer',
    transition: 'transform 200ms ease, box-shadow 200ms ease',
    aspectRatio: '3 / 4',
  } as object,
  wrapHover: {
    boxShadow: '0 20px 56px rgba(0,0,0,0.32)',
    zIndex: 2,
  } as object,
  // Portrait-only morph target (see WebHeroCard.imageWrap).
  imageWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  } as object,
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    // Scrim in canvas ink (not navy): every card's lower third melts toward the
    // gallery floor, giving the grid a shared footer that quiets the per-card art
    // colours (the "patchwork") and keeps the white name legible over any art.
    backgroundImage:
      'linear-gradient(to top, rgba(11,24,32,0.98) 0%, rgba(11,24,32,0.6) 26%, rgba(11,24,32,0.12) 48%, transparent 70%)',
  } as object,
  bottom: { position: 'absolute', bottom: 12, left: 12, right: 12 },
  name: {
    fontFamily: 'Flame-Regular',
    fontSize: 15,
    color: COLORS.beige,
    lineHeight: 18,
    textShadow: '0 1px 8px rgba(0,0,0,0.9)',
  } as object,
  infoChip: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(18,14,10,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(245,235,220,0.4)',
    cursor: 'pointer',
    transition: 'opacity 150ms ease, background-color 150ms ease',
  } as object,
  infoChipHover: { backgroundColor: 'rgba(18,14,10,0.82)' } as object,
});

// ── Screen ────────────────────────────────────────────────────────────────────
export default function WebCategoryScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const isWide = width >= 1100; // show description inline

  const [counts, setCounts] = useState<FacetCounts | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Reveal the grid by fading it up OVER an opaque skeleton (which then unmounts)
  // — no double-transparency dip, no hard "pop".
  const [gridFade] = useState(() => new Animated.Value(0));
  const [skelMounted, setSkelMounted] = useState(true);

  const pathname = usePathname();
  // /franchise/[slug] carries the franchise display name (URL-encoded) and
  // matches heroes.franchise exactly; /category and /universe behave as before.
  const isFranchise = pathname?.startsWith('/franchise') ?? false;
  const franchiseTerm = isFranchise && slug ? decodeURIComponent(slug) : null;
  const categorySlug =
    !isFranchise && VALID_SLUGS.has(slug as CategorySlug) ? (slug as CategorySlug) : null;
  // Non-category, non-franchise slugs are universes (publisher/studio): a
  // registered brand routes by its ILIKE query, otherwise the raw name.
  const isUniverse = !isFranchise && !categorySlug;
  // A registered brand drives the logo stage — universes resolve by slug,
  // franchises (God of War, Halo) by their display name.
  const brand = isUniverse
    ? publisherBySlug(slug)
    : isFranchise
      ? brandForPublisher(franchiseTerm)
      : undefined;
  const universeTerm = isUniverse && slug ? (brand?.query ?? decodeURIComponent(slug)) : null;
  const title = categorySlug
    ? CATEGORY_LABELS[categorySlug]
    : (franchiseTerm ?? brand?.name ?? slug ?? 'Characters');
  const description = categorySlug ? CATEGORY_DESCRIPTIONS[categorySlug] : null;
  // Every browse page leads with a masthead banner — the consistent pattern:
  // a registered brand gets the logo stage; everything else (categories,
  // unregistered universes, franchises) gets the editorial stage (headline +
  // roster montage). The banner is always the identity, so the slim header
  // below is controls-only.
  const hasBanner = !!categorySlug || !!universeTerm || !!franchiseTerm;
  // Charted houses for this world — empty for almost every universe.
  const houses = useUniverseHouses(universeTerm ?? franchiseTerm);
  const [allHouses, setAllHouses] = useState(false);

  const { filters, setFilter, reset } = useCategoryFilters(categorySlug);
  const activeChips = activeFilterList(categorySlug, filters);
  // Category, universe, and franchise pages all get the filter UI.
  const browsable = !!categorySlug || !!universeTerm || !!franchiseTerm;

  // Debounce the search box into the query key so we don't refetch per keystroke;
  // facet selections (no search text) apply immediately. Mirrors the native screen.
  const [debouncedSearch, setDebouncedSearch] = useState(filters.search);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(filters.search.trim()), filters.search ? 300 : 0);
    return () => clearTimeout(t);
  }, [filters.search]);
  const queryFilters: CategoryFilters = useMemo(
    () => ({ ...filters, search: debouncedSearch }),
    [filters, debouncedSearch],
  );

  // One infinite list is active; the other is disabled (null source) and idle.
  // React Query owns pagination + caching, so revisiting (e.g. back from a
  // character) restores the loaded grid + scroll instead of refetching page 0.
  const categoryQuery = useCategoryHeroes(categorySlug, queryFilters);
  const universeQuery = useUniverseHeroes(universeTerm, queryFilters);
  const franchiseQuery = useFranchiseHeroes(franchiseTerm, queryFilters);
  const activeQuery = categorySlug ? categoryQuery : isFranchise ? franchiseQuery : universeQuery;
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = activeQuery;

  const heroes = flattenCategoryPages(activeQuery.data);
  const total = activeQuery.data?.pages[0]?.total ?? 0;
  const loading = activeQuery.isPending;
  // With keepPreviousData, filter/search changes keep the previous grid mounted
  // while the new page loads — dim it slightly (search-grid pattern) instead of
  // flashing 24 skeletons.
  const showingStale = activeQuery.isPlaceholderData && activeQuery.isFetching;
  const loadingMore = isFetchingNextPage;

  // Facet counts come from a category-keyed RPC; universe pages have none.
  useEffect(() => {
    if (!categorySlug) {
      // Universe pages have no facet counts. Effect-based fetch (pre-React-Query).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCounts(null);
      return;
    }
    // Mobile: the counts only feed the filter SHEET — don't let this query
    // contend with the grid query on mount; fetch when the sheet first opens.
    if (!isDesktop && !sheetOpen) return;
    let cancelled = false;
    getCategoryFacetCounts(categorySlug, queryFilters)
      .then((c) => {
        if (!cancelled) setCounts(c);
      })
      .catch(() => {
        if (!cancelled) setCounts(null);
      });
    return () => {
      cancelled = true;
    };
  }, [categorySlug, queryFilters, isDesktop, sheetOpen]);

  const handlePress = useCallback(
    (id: string) => {
      router.push(`/character/${id}`);
    },
    [router],
  );

  // Banner montage: always lead with the universe's most-popular hero, then a
  // random handful from the rest of the top tier — recognizable but varied, and
  // re-rolled each visit. Fetched on its OWN tiny query keyed on the slug, so the
  // portraits start loading immediately — not gated on the full, filterable grid
  // page (and unaffected by filter changes). Each carries a BlurHash for an
  // instant placeholder.
  const [montage, setMontage] = useState<{ uri: string; blurhash?: string | null }[]>([]);
  // Build the shuffled banner montage from a montage-row source (lead hero first,
  // then a varied handful from the top tier — re-rolled each visit).
  const buildMontage = useCallback(
    (
      rows: {
        portrait_url: string | null;
        image_url: string | null;
        portrait_blurhash: string | null;
      }[],
    ) => {
      if (rows.length === 0) return [];
      const pool = rows.slice(1, 24);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      // Supply up to 12 (lead + 11); the banner renders only as many as fit its
      // width (wider screens show more), so unrendered ones never load.
      return [rows[0], ...pool.slice(0, 11)]
        .map((h) => ({ uri: h.portrait_url ?? h.image_url, blurhash: h.portrait_blurhash }))
        .filter((m): m is { uri: string; blurhash: string | null } => !!m.uri);
    },
    [],
  );

  // Editorial (category) montage — same instant-loading pattern as the universe
  // one, but sourced from the category's top heroes (full colour in the banner).
  const [catMontage, setCatMontage] = useState<{ uri: string; blurhash?: string | null }[]>([]);
  useEffect(() => {
    // The montage only renders on desktop (BrowseBanner skips it when compact);
    // on mobile this was a second grid-shaped query racing the real grid.
    if (!categorySlug || !isDesktop) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCatMontage([]);
      return;
    }
    let cancelled = false;
    getCategoryMontage(categorySlug)
      .then((rows) => {
        if (!cancelled) setCatMontage(buildMontage(rows));
      })
      .catch(() => {
        if (!cancelled) setCatMontage([]);
      });
    return () => {
      cancelled = true;
    };
  }, [categorySlug, isDesktop, buildMontage]);

  useEffect(() => {
    if (!universeTerm || !isDesktop) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMontage([]);
      return;
    }
    let cancelled = false;
    getUniverseMontage(universeTerm)
      .then((rows) => {
        if (!cancelled) setMontage(buildMontage(rows));
      })
      .catch(() => {
        if (!cancelled) setMontage([]);
      });
    return () => {
      cancelled = true;
    };
  }, [universeTerm, isDesktop, buildMontage]);

  // Franchise montage — same instant-loading pattern, sourced from the franchise
  // roster. Lets brand-less franchise pages lead with the editorial banner too.
  const [franchiseMontage, setFranchiseMontage] = useState<
    { uri: string; blurhash?: string | null }[]
  >([]);
  useEffect(() => {
    if (!franchiseTerm || !isDesktop) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFranchiseMontage([]);
      return;
    }
    let cancelled = false;
    getFranchiseMontage(franchiseTerm)
      .then((rows) => {
        if (!cancelled) setFranchiseMontage(buildMontage(rows));
      })
      .catch(() => {
        if (!cancelled) setFranchiseMontage([]);
      });
    return () => {
      cancelled = true;
    };
  }, [franchiseTerm, isDesktop, buildMontage]);

  // Drive the reveal. When page-0 data lands, fade the grid up over the opaque
  // skeleton, then unmount the skeleton; on a fresh load (re)arm it.
  const gridReady = !loading && heroes.length > 0;
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (gridReady) {
      gridFade.setValue(0);
      Animated.timing(gridFade, { toValue: 1, duration: 220, useNativeDriver: true }).start(
        ({ finished }) => finished && setSkelMounted(false),
      );
    } else {
      gridFade.setValue(0);
      setSkelMounted(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gridReady]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const [peek, setPeek] = useState<PeekHero | null>(null);

  // Ink-topped over a beige canvas, declared together. The grid bleeds
  // edge-to-edge under the iOS Safari toolbar and reads continuous to the bottom
  // past the 100dvh fold.
  // Browse pages are a dark "gallery": deepNavy canvas so the colourful cards
  // (navy `band`) lift off it — universe + category alike. Other pages stay beige.
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });

  // Infinite load rides the document scroll (the nested ScrollView is gone), so
  // measure against the window rather than a ScrollView's nativeEvent. React
  // Query gates concurrent fetches via hasNextPage/isFetchingNextPage.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => {
      const distanceFromBottom =
        document.documentElement.scrollHeight - window.scrollY - window.innerHeight;
      if (distanceFromBottom < 400 && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  // auto-fill sizes from the track, not the window — but the 160px floor was
  // picked against a desktop-width track. Beside the 250px filter rail an iPad
  // portrait (820) leaves ~475px, which fits exactly two 160px columns, so the
  // cards ballooned to 230px each. Drop the floor in the tablet band so that
  // same strip carries three.
  const gridStyle = {
    display: 'grid',
    gridTemplateColumns: isDesktop
      ? `repeat(auto-fill, minmax(${isWide ? 160 : 132}px, 1fr))`
      : 'repeat(auto-fill, minmax(108px, 1fr))',
    gap: 15,
  };

  const contentPad = isDesktop ? 32 : 16;

  // How many house cards the band's own width fits on ONE line — the same
  // arithmetic flex-wrap would do, run ahead of it so the overflow becomes a
  // disclosure instead of a second and third row. Two is the floor: a "band"
  // of one card is just a card.
  //
  // The padding comes off AFTER the cap, not before it. Yoga sizes a box
  // border-box, so `maxWidth: CONTENT_MAX_WIDTH` bounds the padded box and the
  // track is 1440 − 64, not 1470 − 64. Thirty points of imaginary room is
  // exactly one card's worth of rounding, which is how House Greyjoy ended up
  // alone on a second row.
  const housesTrackWidth = Math.max(0, Math.min(CONTENT_MAX_WIDTH, width) - contentPad * 2);
  const housesPerRow = Math.max(
    2,
    Math.floor((housesTrackWidth + HOUSE_CARD_GAP) / (HOUSE_CARD_W + HOUSE_CARD_GAP)),
  );

  const grid = (
    <View style={[gridStyle, showingStale && { opacity: 0.55 }] as object}>
      {heroes.map((hero, i) => (
        <HeroCard
          key={hero.id}
          hero={hero}
          // First rows fetch ahead of the below-fold cards.
          priority={i < 9 ? 'high' : undefined}
          // Tablet cards render ~150px wide, so they want the same modest
          // source the phone grid uses rather than the full desktop image.
          gridWidth={isWide ? undefined : 360}
          onPress={handlePress}
          onPeek={setPeek}
        />
      ))}
      {loadingMore && Array.from({ length: 12 }).map((_, i) => <SkeletonCard key={`sk-${i}`} />)}
    </View>
  );

  return (
    <View style={styles.root}>
      <SeoHead
        title={`${title} | Mythique`}
        description={description ?? `Browse ${title} on Mythique — every universe, every icon.`}
        path={categorySlug ? `/category/${slug}` : `/universe/${slug}`}
      />
      {/* Masthead banner. Registered universes get a brand-coloured stage with a
          logo + marquee hero; categories get the editorial stage (display
          headline + thesis + full-colour roster). Unregistered universes keep the
          slim header below. Scrolls away; the headline detaches + parks. */}
      {brand ? (
        <BrowseBanner
          title={title}
          color={brand.color}
          colorDark={brand.colorDark}
          total={total}
          leadName={heroes[0]?.name}
          logo={brand.logo}
          badgeSize={brand.badgeSize}
          logoTint={brand.logoTint}
          montage={franchiseTerm ? franchiseMontage : montage}
          compact={!isDesktop}
          sticky={isDesktop}
        />
      ) : hasBanner ? (
        // Consistent fallback: categories, unregistered universes, and franchises
        // all lead with the editorial stage (headline + roster montage).
        <BrowseBanner
          editorial
          title={title}
          description={description}
          total={total}
          unitLabel={categorySlug ? 'RESULT' : 'CHARACTER'}
          montage={categorySlug ? catMontage : franchiseTerm ? franchiseMontage : montage}
          compact={!isDesktop}
          sticky={isDesktop}
        />
      ) : null}
      {/* ── Sticky header ────────────────────────────────────────────────────────
          The faction banner is the identity for universes, so on desktop it
          fully replaces this bar; on mobile we keep it for the search + filter
          controls but drop its (duplicate) title row. */}
      {(!isDesktop || !hasBanner) && (
        <View
          style={
            [
              styles.header,
              { paddingHorizontal: contentPad },
              // Banner pages (mobile): the masthead is the identity, so this bar is
              // just controls — drop the big nav-clearance top padding and stick it
              // right below the nav instead, so it isn't an awkward tall slab.
              hasBanner ? (styles.headerControlsOnly as object) : undefined,
            ] as object
          }
        >
          <View style={styles.headerInner}>
            {/* Row 1 — identity (banner-less pages only; banner pages use the
                masthead, which collapses to a sticky bar on scroll). */}
            {!hasBanner && (
              <View style={styles.identityRow}>
                <View style={styles.accentBar} />
                <Text
                  role="heading"
                  aria-level={1}
                  style={[styles.title, isDesktop && (styles.titleDesktop as object)] as object}
                  numberOfLines={1}
                >
                  {title}
                </Text>
                {isDesktop && isWide && description ? (
                  <Text style={styles.descriptionInline as object} numberOfLines={1}>
                    {description}
                  </Text>
                ) : null}
              </View>
            )}

            {/* Row 2 — mobile only: full-width search + Filters button.
              On desktop the search lives inside the filter rail. */}
            {!isDesktop && (
              <View style={[styles.controlsRow, styles.controlsRowMobile as object] as object}>
                <View
                  style={
                    [
                      styles.searchBar,
                      styles.searchBarMobile as object,
                      searchFocused && (styles.searchBarFocused as object),
                    ] as object
                  }
                >
                  <Ionicons name="search" size={16} color={COLORS.orange} />
                  <TextInput
                    style={styles.searchInput as object}
                    placeholder={`Search ${title}…`}
                    placeholderTextColor={INK_TEXT.placeholder}
                    value={filters.search}
                    onChangeText={(t) => setFilter('search', t)}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => setSearchFocused(false)}
                    autoCorrect={false}
                  />
                </View>

                <Pressable
                  onPress={() => setSheetOpen(true)}
                  style={
                    [
                      styles.filterBtn,
                      activeChips.length > 0 && (styles.filterBtnActive as object),
                    ] as object
                  }
                >
                  <Ionicons
                    name="options-outline"
                    size={16}
                    color={activeChips.length > 0 ? COLORS.orange : COLORS.beige}
                  />
                  <Text
                    style={
                      [
                        styles.filterBtnText,
                        activeChips.length > 0 && (styles.filterBtnTextActive as object),
                      ] as object
                    }
                  >
                    Filters
                  </Text>
                  {activeChips.length > 0 && (
                    <View style={styles.filterBadge as object}>
                      <Text style={styles.filterBadgeText as object}>{activeChips.length}</Text>
                    </View>
                  )}
                </Pressable>
              </View>
            )}
          </View>
        </View>
      )}

      {/* ── Mobile-only active-filters strip ──────────────────────────────────
          On desktop the rail is always visible and already shows active state,
          so chips here would only duplicate it. On mobile the filter UI is
          hidden in a sheet, so this scrollable strip is how active filters and
          one-tap removal stay visible. */}
      {!isDesktop && browsable && activeChips.length > 0 && (
        <View style={[styles.activeStrip, { paddingHorizontal: contentPad }] as object}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            // Bleed past the strip's own padding so chips scroll off the screen edge.
            style={{ marginHorizontal: -contentPad } as object}
            contentContainerStyle={
              [styles.activeStripContent, { paddingHorizontal: contentPad }] as object
            }
          >
            <ActiveFilterChips slug={categorySlug} filters={filters} setFilter={setFilter} />
            <Pressable
              onPress={reset}
              style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
                [styles.stripClear, hovered && (styles.stripClearHover as object)] as object
              }
            >
              <Text style={styles.stripClearText as object}>Clear all</Text>
            </Pressable>
          </ScrollView>
        </View>
      )}

      {/* Houses, where this world has any. Above the grid because a dynasty is a
          way INTO the characters rather than a sibling of them — and it's the
          only route from here to the family trees. Renders nothing for the ~200
          universes with no houses charted.

          ONE ROW, always. Game of Thrones charts fourteen houses, which wrapped
          to three rows and pushed 323 characters — the thing the page is for —
          two screens down. The band is a SELECTION now, not an inventory: the
          houses arrive biggest-first, so the row is the ones that carry the
          world, and the rest are one click away instead of one scroll. The
          inventory reading still exists; it lives on /house, where houses are
          the subject rather than the way in. */}
      {houses.length > 0 && (
        <View style={[styles.housesBand, { paddingHorizontal: contentPad }] as object}>
          <View style={styles.housesHead as object}>
            <Text style={styles.housesLabel as object}>
              {houses.length === 1 ? 'House' : `Houses · ${houses.length} charted`}
            </Text>
            {houses.length > housesPerRow && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setAllHouses((v) => !v)}
                style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
                  [styles.housesToggle, hovered && (styles.housesToggleHover as object)] as object
                }
              >
                <Text style={styles.housesToggleText as object}>
                  {allHouses ? 'Show fewer' : `Show all ${houses.length}`}
                </Text>
                <Ionicons
                  name={allHouses ? 'chevron-up' : 'chevron-down'}
                  size={13}
                  color={COLORS.goldAccent}
                />
              </Pressable>
            )}
          </View>
          <View style={styles.housesTrack as object}>
            {(allHouses ? houses : houses.slice(0, housesPerRow)).map((h) => (
              <HouseCard key={h.slug} house={h} width={HOUSE_CARD_W} tone="ink" />
            ))}
          </View>
        </View>
      )}

      {/* ── Content: desktop = rail + grid; mobile = grid only ── */}
      <View
        style={
          [
            styles.contentRow,
            { paddingHorizontal: contentPad },
            // Mobile: pull the grid up close under the floating deck (the deck's
            // own paddingBottom already gives a little air).
            !isDesktop ? ({ paddingTop: 6 } as object) : undefined,
            // Guarantee enough scroll room for the headline to fully detach +
            // park, even when the grid and filter rail are both short.
            hasBanner && isDesktop ? ({ minHeight: 'calc(100vh - 60px)' } as object) : undefined,
          ] as object
        }
      >
        {isDesktop && browsable && (
          <FilterRail
            slug={categorySlug}
            filters={filters}
            counts={counts}
            setFilter={setFilter}
            onReset={reset}
            hasActive={activeChips.length > 0}
            activeCount={activeChips.length}
            searchPlaceholder={`Search ${title}…`}
          />
        )}
        <View style={styles.contentMain as object}>
          {/* Result count + active filters live with the grid on desktop, where
              they're actionable — not orphaned in the header corner. */}
          {isDesktop && browsable && (
            <View style={styles.resultsBar as object}>
              <Text style={styles.resultsCount as object}>
                {loading
                  ? 'Searching…'
                  : `${total.toLocaleString()} ${total === 1 ? 'result' : 'results'}`}
              </Text>
              {activeChips.length > 0 && (
                <View style={styles.resultsBarFilters as object}>
                  <ActiveFilterChips slug={categorySlug} filters={filters} setFilter={setFilter} />
                  <Pressable
                    onPress={reset}
                    style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
                      [
                        styles.resultsClear,
                        hovered && (styles.resultsClearHover as object),
                      ] as object
                    }
                  >
                    <Text style={styles.resultsClearText as object}>Clear all</Text>
                  </Pressable>
                </View>
              )}
            </View>
          )}
          {!loading && heroes.length === 0 ? (
            <View style={styles.center}>
              <Ionicons
                name={activeQuery.isError ? 'cloud-offline-outline' : 'search-outline'}
                size={34}
                color="rgba(29,45,51,0.25)"
              />
              <Text style={styles.empty}>
                {activeQuery.isError
                  ? "Couldn't load characters — check your connection"
                  : activeChips.length > 0
                    ? 'No characters match these filters'
                    : 'No characters found'}
              </Text>
              {activeQuery.isError ? (
                <Pressable
                  onPress={() => activeQuery.refetch()}
                  style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
                    [styles.emptyClear, hovered && (styles.emptyClearHover as object)] as object
                  }
                >
                  <Ionicons name="refresh" size={15} color={COLORS.beige} />
                  <Text style={styles.emptyClearText as object}>Retry</Text>
                </Pressable>
              ) : null}
              {activeChips.length > 0 && (
                <Pressable
                  onPress={reset}
                  style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
                    [styles.emptyClear, hovered && (styles.emptyClearHover as object)] as object
                  }
                >
                  <Ionicons name="close" size={15} color={COLORS.beige} />
                  <Text style={styles.emptyClearText as object}>Clear filters</Text>
                </Pressable>
              )}
            </View>
          ) : (
            // Plain View (no nested ScrollView) so the grid flows in the document
            // scroll and bleeds under the iOS toolbar, like the skeleton. The
            // skeleton overlay crossfades out over the grid as data lands.
            <View style={[styles.gridWrap, styles.gridStack, { paddingBottom: 0 }] as object}>
              {/* Skeleton sits BEHIND, fully opaque: in-flow while it's the only
                  content (defines height), an absolute backdrop once the grid is
                  mounting on top of it. */}
              {skelMounted && (
                <View
                  pointerEvents="none"
                  style={(heroes.length > 0 ? StyleSheet.absoluteFill : undefined) as object}
                >
                  <View style={gridStyle as object}>
                    {Array.from({ length: 24 }).map((_, i) => (
                      <SkeletonCard key={i} />
                    ))}
                  </View>
                </View>
              )}
              {heroes.length > 0 && (
                <Animated.View style={{ opacity: gridFade }}>{grid}</Animated.View>
              )}
            </View>
          )}
        </View>
      </View>

      {/* Mobile filter sheet */}
      {browsable && (
        <FilterSheet
          open={sheetOpen}
          slug={categorySlug}
          filters={filters}
          counts={counts}
          setFilter={setFilter}
          onReset={reset}
          onClose={() => setSheetOpen(false)}
          total={total}
          hasActive={activeChips.length > 0}
        />
      )}

      {peek && (
        <HeroPeek
          hero={peek}
          onClose={() => setPeek(null)}
          onFight={() => router.push(`/compare/${peek.id}/pick`)}
          onViewProfile={() => {
            setPeek(null);
            router.push(`/character/${peek.id}`);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // A band, not a section: the hairline under it is what ends it, so the
  // results bar below reads as the start of the grid rather than as more of
  // the same list.
  housesBand: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
    paddingTop: 12,
    paddingBottom: 22,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(245,235,220,0.07)',
  },
  housesHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  housesLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: '#a99b84',
  },
  housesToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginRight: -8,
    borderRadius: 999,
    cursor: 'pointer',
    transition: 'background-color 160ms ease',
  } as object,
  housesToggleHover: { backgroundColor: 'rgba(206,155,51,0.12)' } as object,
  housesToggleText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    letterSpacing: 0.3,
    color: COLORS.goldAccent,
  },
  housesTrack: { flexDirection: 'row', flexWrap: 'wrap', gap: HOUSE_CARD_GAP },
  // Grows with content (not `flex: 1`, which clamps to one viewport and breaks
  // the sticky controls bar past the first screen of scroll — the document, not
  // this View, is the scroller).
  root: { minHeight: '100lvh' as unknown as number, backgroundColor: SURFACE.ink },

  // ── Sticky header (ink→navy gradient) ───────────────────────────────────────
  header: {
    // Ink→navy gradient over a navy base: deepNavy under the status bar easing
    // into navy where the title/search sit — depth without a flat slab. The
    // generous top padding keeps the fade well clear of the title.
    backgroundColor: COLORS.navy,
    backgroundImage: SURFACE_GRADIENT.stage,
    // Seam: a warm orange hairline + the soft drop below read as an engineered
    // page edge where the dark band meets the beige grid scrolling under it.
    borderBottomWidth: 1,
    borderBottomColor: SEAM_COLOR,
    paddingTop: TOPBAR_HEIGHT + 18,
    paddingBottom: 18,
    position: 'sticky',
    top: 0,
    zIndex: 40,
    boxShadow: '0 14px 28px -20px rgba(0,0,0,0.7)',
  } as object,
  // Universe mobile: controls-only bar — fully transparent (the chips carry the
  // navy glass). Sticks just below the floating nav so it reads as one surface.
  headerControlsOnly: {
    paddingTop: 6,
    paddingBottom: 4,
    // Pinned position follows the TopBar's published dock offset: tucked right
    // under the nav while it's shown, rising to the top edge in one motion when
    // the bar retires (transient chrome) — never floating where the bar was.
    top: `var(--mob-utility-top, ${TOPBAR_HEIGHT - 8}px)` as unknown as number,
    transition: 'top 300ms ease',
    // Pull the controls up so they straddle the banner's bottom edge (floating
    // control deck) and the grid shifts up with them. Negative margin only sets
    // the resting position — sticky still pins the bar at the nav on scroll.
    marginTop: -34,
    backgroundColor: 'transparent',
    backgroundImage: 'none',
    borderBottomWidth: 0,
    boxShadow: 'none',
  } as object,
  headerInner: {
    maxWidth: 1680,
    width: '100%',
    alignSelf: 'center',
    gap: 14,
  } as object,

  // Row 1 — identity
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  } as object,
  accentBar: {
    width: 3,
    height: 24,
    borderRadius: 2,
    backgroundColor: COLORS.orange,
    flexShrink: 0,
  },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 20,
    color: COLORS.beige,
    lineHeight: 25,
    flexShrink: 0,
  } as object,
  titleDesktop: {
    fontSize: 26,
    lineHeight: 30,
  } as object,
  descriptionInline: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    color: 'rgba(245,235,220,0.58)',
    flexShrink: 1,
    minWidth: 0,
  } as object,
  // Row 2 — controls (mobile only: search + Filters button on one row)
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  } as object,
  controlsRowMobile: {
    gap: 8,
  } as object,

  // Mobile search bar — the shared navy glass chip (see searchChip.ts), so
  // search reads identical here and on /search. Only layout is added locally.
  searchBar: {
    ...SEARCH_CHIP.chip,
    flex: 1,
  } as object,
  searchBarMobile: { flex: 1, minHeight: 46 } as object,
  searchBarFocused: { ...SEARCH_CHIP.chipFocused } as object,
  searchInput: { ...SEARCH_CHIP.input } as object,

  // Mobile "Filters" button (opens the bottom sheet) — matching navy glass.
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 24,
    backgroundColor: 'rgba(41,60,67,0.6)',
    backdropFilter: 'blur(18px) saturate(140%)',
    WebkitBackdropFilter: 'blur(18px) saturate(140%)',
    borderWidth: 1,
    borderColor: 'rgba(245,235,220,0.18)',
    cursor: 'pointer',
    flexShrink: 0,
  } as object,
  filterBtnActive: {
    backgroundColor: 'rgba(231,115,51,0.2)',
    borderColor: 'rgba(231,115,51,0.6)',
  } as object,
  filterBtnText: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, color: COLORS.beige } as object,
  filterBtnTextActive: { color: COLORS.orange } as object,
  filterBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
  } as object,
  filterBadgeText: { fontFamily: 'Nunito_900Black', fontSize: 11, color: '#fff' } as object,

  // ── Mobile active-filters strip ─────────────────────────────────────────────
  activeStrip: {
    paddingTop: 12,
  } as object,
  activeStripContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingRight: 16,
  } as object,
  stripClear: {
    height: 30,
    justifyContent: 'center',
    paddingHorizontal: 6,
    cursor: 'pointer',
    transition: 'opacity 150ms ease',
    flexShrink: 0,
  } as object,
  stripClearHover: { opacity: 0.6 } as object,
  stripClearText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12.5,
    color: COLORS.orange,
    letterSpacing: 0.2,
  } as object,

  // Content layout — desktop rail + grid (centered, max width).
  // flexGrow:1 + flexShrink:0 (not flex:1) so the row grows to the full grid
  // height instead of being capped at one viewport by RNW's min-height:0. The
  // sticky rail's containing block is this row, so it must span the whole
  // scrollable content for the rail to stay stuck past the first fold — while
  // flexGrow still fills the viewport when the grid is short.
  contentRow: {
    flexDirection: 'row',
    gap: 24,
    maxWidth: 1680,
    width: '100%',
    alignSelf: 'center',
    flexGrow: 1,
    flexShrink: 0,
    paddingTop: 16,
  } as object,
  contentMain: { flex: 1, minWidth: 0 } as object,

  // Beige background that grows with the grid: in document-scroll mode the
  // flex:1 ancestors stay bounded to 100dvh (RNW Views set min-height:0), so the
  // grid spills below the fold. gridWrap is a plain View (flexShrink:0), so it
  // grows to the full grid height — its beige fill backs every card, including
  // the ones that scroll under the toolbar, instead of the navy body showing.
  gridWrap: { paddingTop: 4, backgroundColor: SURFACE.ink } as object,
  // Anchor for the absolutely-positioned skeleton overlay during the crossfade.
  gridStack: { position: 'relative' } as object,

  // ── Desktop results bar (count + active filters, above the grid) ─────────────
  resultsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    minHeight: 30,
  } as object,
  resultsCount: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    color: 'rgba(245,235,220,0.55)',
    letterSpacing: 0.2,
  } as object,
  resultsBarFilters: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  } as object,
  resultsClear: {
    height: 30,
    justifyContent: 'center',
    paddingHorizontal: 4,
    cursor: 'pointer',
    transition: 'opacity 150ms ease',
  } as object,
  resultsClearHover: { opacity: 0.6 } as object,
  resultsClearText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12.5,
    color: COLORS.orange,
    letterSpacing: 0.2,
  } as object,

  // ── Empty state ──────────────────────────────────────────────────────────────
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingVertical: 80 },
  empty: { fontFamily: 'Nunito_400Regular', fontSize: 16, color: PAPER_TEXT.faint },
  emptyClear: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: COLORS.orange,
    cursor: 'pointer',
    transition: 'opacity 150ms ease',
  } as object,
  emptyClearHover: { opacity: 0.85 } as object,
  emptyClearText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13.5,
    color: COLORS.beige,
    letterSpacing: 0.2,
  } as object,
});
