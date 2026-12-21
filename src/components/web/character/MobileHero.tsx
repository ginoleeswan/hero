import { useEffect, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { SkeletonBlock } from '../Skeleton';
import { TOPBAR_HEIGHT } from '../TopBar';
import { COLORS } from '../../../constants/colors';
import { prefersReducedMotion } from '../../../lib/motion';
import { HeroImage } from '../../HeroImage';
import { UniverseEyebrow } from '../../PublisherBadge';
import { TraitBand } from '../../character/TraitBand';
import { statDisplayValue } from './PowerStatCell';
import type { CharacterPageModel } from './types';

// Mobile immersive portrait header height as a fraction of the viewport. Shared by
// the live page AND the loading skeleton so the two stay pixel-aligned — the
// skeleton crossfades out OVER the settled content, so any drift here shows up as a
// vertical jump of the body as the skeleton dissolves.
// Expressed in `svh`, not measured pixels. `svh` is the SMALL viewport height —
// the viewport with the iOS toolbar expanded — so it never changes as the bar
// collapses, which is the jitter a frozen JS measurement was there to avoid.
// The measurement was the bug: it was captured once at mount, and any reading
// taken before layout settles (hydration, a bfcache restore, a link opened
// while the toolbar animates) was then permanent. Because the identity block is
// bottom-anchored inside this box, a short box drives the name, chips and
// vitals up the portrait and over the face. CSS has nothing to measure.
export const M_HERO_VH = '90svh';

// 38pt glass control + 3pt of slop each side = the 44pt target floor.
const GLASS_SLOP = 3;

// The hero vitals count up on arrival — the page's opening beat. Reduced
// motion (and SSR) renders the final value immediately.
function VitalCount({ value, style }: { value: number; style?: object }) {
  const reduced = typeof window === 'undefined' || prefersReducedMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);
  useEffect(() => {
    if (reduced) {
      // Derived UI state resetting when its input changes. The render-time
      // alternative is a `key` on the parent, which would remount the whole
      // subtree and throw away exactly the thing being animated.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDisplay(value);
      return;
    }
    let raf = 0;
    // Start rolling immediately — the old 250ms "beat" held the display at a
    // flat 0 long enough to read as broken data ("0 POWER") in the entrance,
    // especially when values mount mid-morph. The count-up IS the beat.
    const start = performance.now();
    const DUR = 900;
    const tick = (now: number) => {
      const t = Math.min(Math.max(now - start, 0) / DUR, 1);
      setDisplay(statDisplayValue(t, value));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <Text style={style}>{display.toLocaleString()}</Text>;
}

// Mobile: native-style immersive portrait header — the curtain the beige
// sheet (MobileSheet) rises over.
export function MobileHero({
  portraitVT,
  id,
  stats,
  morphGridUri,
  heroRow,
  theme,
  goBack,
  user,
  toggleFavourite,
  favLoading,
  favourited,
  arrivedViaMorph,
  hydrating,
  skeletonOpacity,
  alias,
  narrative,
  powerTotal,
  details,
  alignmentLabel,
  originLabel,
  alignmentColor,
}: Pick<
  CharacterPageModel,
  | 'portraitVT'
  | 'id'
  | 'stats'
  | 'morphGridUri'
  | 'heroRow'
  | 'theme'
  | 'goBack'
  | 'user'
  | 'toggleFavourite'
  | 'favLoading'
  | 'favourited'
  | 'arrivedViaMorph'
  | 'hydrating'
  | 'skeletonOpacity'
  | 'alias'
  | 'narrative'
  | 'powerTotal'
  | 'details'
  | 'alignmentLabel'
  | 'originLabel'
  | 'alignmentColor'
>) {
  return (
    <View style={styles.mHero}>
      {/* The morph tag lives on an IMAGE-ONLY layer, not the header:
          tagging the whole header baked the identity overlay (name,
          chips, vitals) into the transition snapshot, so a wall of
          tiny text flew inside the growing box and the two snapshots
          ghosted. Image→image keeps the flight clean; the identity
          fades in place via the root cross-fade. */}
      <View style={[StyleSheet.absoluteFill as object, portraitVT] as object}>
        <HeroImage
          id={id}
          name={stats.name}
          imageUrl={stats.image.url ?? null}
          portraitUrl={stats.image.portraitUrl ?? null}
          contentFit="cover"
          contentPosition="top"
          style={StyleSheet.absoluteFill}
          recyclingKey={id}
          // On a morph arrival, show the card's cached grid image (crisp)
          // while the full-res loads; blurhash covers a cold load.
          placeholderUri={morphGridUri}
          blurhash={heroRow?.portrait_blurhash}
          priority="high"
        />
      </View>
      <View style={[styles.mScrimTop, { pointerEvents: 'none' }] as object} />
      <View style={[styles.mScrimBottom, { pointerEvents: 'none' }] as object} />
      {/* Character accent bloom rising from the sheet edge */}
      <View
        style={
          [
            StyleSheet.absoluteFill,
            {
              backgroundImage: `radial-gradient(90% 55% at 50% 100%, ${theme.accentDeep}66, transparent 72%)`,
              pointerEvents: 'none',
            },
          ] as object
        }
      />

      <View style={styles.mControls}>
        <Pressable
          onPress={goBack}
          hitSlop={GLASS_SLOP}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
            [styles.glassIconBtn, hovered && (styles.glassBtnHover as object)] as object
          }
        >
          <Ionicons name="arrow-back" size={18} color={COLORS.beige} />
        </Pressable>
        {user ? (
          <Pressable
            onPress={toggleFavourite}
            disabled={favLoading}
            hitSlop={GLASS_SLOP}
            accessibilityRole="button"
            accessibilityLabel={favourited ? 'Remove from favourites' : 'Add to favourites'}
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
              [styles.glassIconBtn, hovered && (styles.glassBtnHover as object)] as object
            }
          >
            <Ionicons
              name={favourited ? 'heart' : 'heart-outline'}
              size={18}
              color={favourited ? COLORS.red : 'rgba(245,235,220,0.85)'}
            />
          </Pressable>
        ) : null}
      </View>

      <View
        style={
          [
            styles.mIdentity,
            // Morph arrivals: the identity holds while the portrait
            // flies, then fades up just as it lands — text lands ON
            // its backdrop instead of floating over the flight.
            arrivedViaMorph && !prefersReducedMotion()
              ? ({
                  animation: 'char-sheet-in 220ms cubic-bezier(0.2, 0, 0, 1) 140ms both',
                } as object)
              : null,
          ] as object
        }
      >
        <UniverseEyebrow
          publisher={stats.biography.publisher}
          franchise={heroRow?.franchise}
          textStyle={styles.mEyebrow}
        />
        <Text style={styles.mName}>{stats.name}</Text>
        {hydrating ? (
          <SkeletonBlock
            opacity={skeletonOpacity}
            width={150}
            height={14}
            borderRadius={4}
            dark
            style={{ marginTop: 4 }}
          />
        ) : alias ? (
          <Text style={styles.mAlias}>{alias}</Text>
        ) : null}

        {/* Theme trait chips — identity, so they live with the name.
            While hydrating, reserve one compact pill row so the
            header doesn't grow when the tags land. */}
        {hydrating ? (
          <View style={[styles.mStageTraits, { flexDirection: 'row', gap: 8 }] as object}>
            {[72, 94, 64].map((w, i) => (
              <SkeletonBlock
                key={i}
                opacity={skeletonOpacity}
                width={w}
                height={23}
                borderRadius={12}
                dark
              />
            ))}
          </View>
        ) : narrative && narrative.tags.length > 0 ? (
          <View style={styles.mStageTraits}>
            <TraitBand tags={narrative.tags} onInk compact />
          </View>
        ) : null}

        <View style={styles.mVitals}>
          {hydrating ? (
            // Reserve the vitals row footprint (numbers count up when
            // the real values land).
            <>
              {[64, 88, 60].map((w, i) => (
                <SkeletonBlock
                  key={i}
                  opacity={skeletonOpacity}
                  width={w}
                  height={34}
                  borderRadius={6}
                  dark
                />
              ))}
            </>
          ) : null}
          {!hydrating && powerTotal > 0 ? (
            <View style={styles.mVitalItem}>
              <VitalCount value={powerTotal} style={styles.mVitalVal as object} />
              <Text style={styles.mVitalLabel}>Power</Text>
            </View>
          ) : null}
          {(details.issueCount ?? 0) > 0 ? (
            <>
              <View style={styles.mVitalDiv} />
              <View style={styles.mVitalItem}>
                <VitalCount value={details.issueCount!} style={styles.mVitalVal as object} />
                <Text style={styles.mVitalLabel}>Appearances</Text>
              </View>
            </>
          ) : null}
          {(details.movieCount ?? details.movies?.length ?? 0) > 0 ? (
            <>
              <View style={styles.mVitalDiv} />
              <View style={styles.mVitalItem}>
                <VitalCount
                  value={details.movieCount ?? details.movies!.length}
                  style={styles.mVitalVal as object}
                />
                <Text style={styles.mVitalLabel}>Movies</Text>
              </View>
            </>
          ) : null}
        </View>

        <View style={styles.mBottomRow}>
          {details.creators?.length ? (
            <Text style={styles.mCreatedBy} numberOfLines={2}>
              Created by {details.creators.join(' & ')}
            </Text>
          ) : null}
          {alignmentLabel || originLabel ? (
            <View style={styles.mBadgeRow}>
              {alignmentLabel ? (
                <View style={[styles.mBadge, { borderColor: alignmentColor + '99' }]}>
                  <Text style={[styles.mBadgeText, { color: alignmentColor }]}>
                    {alignmentLabel}
                  </Text>
                </View>
              ) : null}
              {originLabel ? (
                <View style={styles.mBadge}>
                  <Text style={styles.mBadgeText}>{originLabel}</Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mStageTraits: { marginTop: 10 },
  // Glass controls — echo the floating nav and Explore panels. (Mobile only.)
  glassBtnHover: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderColor: 'rgba(255,255,255,0.28)',
  } as object,
  glassIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    cursor: 'pointer',
    transition: 'background-color 150ms ease, border-color 150ms ease',
  } as object,
  // ── Mobile native-style immersive layout ──
  mHero: {
    width: '100%',
    height: M_HERO_VH,
    // The curtain: the portrait pins to the viewport while the beige sheet
    // (zIndex above) slides up OVER it on scroll.
    position: 'sticky' as unknown as 'relative',
    top: 0,
    zIndex: 0,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    backgroundColor: COLORS.deepNavy,
  } as object,
  // Deep-navy vignette over the top of the full-bleed portrait: opaque navy
  // through the status bar + back-button zone, easing to transparent below. It
  // fuses the navy status bar into the portrait (no hard cut), gives the head
  // breathing room as it emerges from the gradient, and reads as one seamless
  // surface from the system bar down into the art.
  // Short, soft deep-navy cap: just enough to fuse the navy status-bar cover and
  // the floating bar into the top of the portrait, then clear quickly so the
  // hero's head/crown stays fully visible (the taller hero gives the headroom).
  mScrimTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 'calc(env(safe-area-inset-top) + 96px)',
    backgroundImage:
      'linear-gradient(to bottom, #0b1820 0%, rgba(11,24,32,0.55) 46%, rgba(11,24,32,0.18) 76%, transparent 100%)',
  } as object,
  mScrimBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '64%',
    backgroundImage:
      'linear-gradient(to top, rgba(18,26,30,0.97), rgba(18,26,30,0.55) 44%, transparent)',
  },
  mControls: {
    position: 'absolute',
    top: TOPBAR_HEIGHT + 8,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  mIdentity: { paddingHorizontal: 20, paddingBottom: 46, zIndex: 1 },
  mEyebrow: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    color: COLORS.orange,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 8,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  mName: {
    fontFamily: 'Flame-Regular',
    fontSize: 34,
    lineHeight: 38,
    color: COLORS.beige,
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 12,
  },
  mAlias: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    color: 'rgba(245,235,220,0.82)',
    marginTop: 8,
  },
  mVitals: { flexDirection: 'row', alignItems: 'center', marginTop: 18 },
  mVitalItem: { alignItems: 'flex-start' },
  mVitalVal: { fontFamily: 'Flame-Regular', fontSize: 22, lineHeight: 26, color: COLORS.beige },
  mVitalLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 9,
    color: 'rgba(245,235,220,0.6)',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  mVitalDiv: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(245,235,220,0.22)',
    marginHorizontal: 18,
  },
  mBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 16,
  },
  mCreatedBy: {
    flexShrink: 1,
    fontFamily: 'FlameSans-Regular',
    fontSize: 11,
    color: 'rgba(245,235,220,0.6)',
  },
  mBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 },
  mBadge: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(245,235,220,0.3)',
    backgroundColor: 'rgba(20,28,32,0.4)',
  },
  mBadgeText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    color: COLORS.beige,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
