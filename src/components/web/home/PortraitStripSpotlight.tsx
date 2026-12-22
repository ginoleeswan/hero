import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { Text } from '../../ui/Text';
import { brandForPublisher } from '../../../constants/publishers';
import { spotlightLayout } from '../../../constants/spotlightLayout';
import type { Hero } from '../../../lib/db/heroes';
// Alignment wording is shared — five surfaces render this chip.
import { alignmentLabel } from '../../../lib/characterTaxonomy';
import { prefersReducedMotion } from '../../../lib/motion';
import { SpotlightPanel } from './SpotlightPanel';
import { SpotlightPlate, ensurePlateKeyframes } from './SpotlightPlate';
import { SpotlightStrip } from './SpotlightStrip';

// Brand hex → rgba at the ambient-glow alpha (stage orbs).
function glowColor(hex: string | undefined, alpha: number): string {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return `rgba(231,115,51,${alpha})`;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// ── Portrait strip spotlight ──────────────────────────────────────────────────
// Four states, one rule: the portrait's aspect ratio is the invariant and the
// stage height follows the card width, so the art never gets sliced into a
// ribbon to make a fixed-height billboard fit. `spotlightLayout` owns the
// arithmetic; this component owns what's shown at each of its states, which is
// mostly a question of what to take away.
export const PortraitStripSpotlight = React.memo(function PortraitStripSpotlight({
  heroes,
  onViewProfile,
}: {
  heroes: Hero[];
  onViewProfile: (heroId: string) => void;
}) {
  const { width } = useWindowDimensions();
  const layout = spotlightLayout(width);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(ensurePlateKeyframes, []);

  // Auto-advance lives here — only re-renders this component, not the whole
  // page. Paused while the pointer rests on the stage (never yank the hero away
  // mid-read) and disabled entirely under prefers-reduced-motion.
  useEffect(() => {
    if (heroes.length <= 1 || paused) return;
    if (prefersReducedMotion()) return;
    const timer = setInterval(() => setActiveIndex((i) => (i + 1) % heroes.length), 6000);
    return () => clearInterval(timer);
  }, [heroes.length, paused]);

  const hero = heroes[activeIndex];
  const heroName = hero?.name ?? '';

  // Type-as-scenery backdrop — the featured name set enormous behind the
  // strip, ink-on-ink. Two-phase swap: fade the old name out, then swap and
  // fade the new one in (skipped under prefers-reduced-motion).
  const [backdrop, setBackdrop] = useState({ name: heroName, on: true });
  useEffect(() => {
    if (!heroName || heroName === backdrop.name) return;
    const reduce = prefersReducedMotion();
    const fadeOut = reduce ? null : setTimeout(() => setBackdrop((b) => ({ ...b, on: false })), 0);
    const swapIn = setTimeout(() => setBackdrop({ name: heroName, on: true }), reduce ? 0 : 320);
    return () => {
      if (fadeOut) clearTimeout(fadeOut);
      clearTimeout(swapIn);
    };
  }, [heroName, backdrop.name]);

  // Touch: a deck you flip. Dots alone read as a slideshow someone else is
  // driving, which is the wrong feeling for a stack of cards.
  const swipeStart = useRef<number | null>(null);
  const step = useCallback(
    (dir: number) => setActiveIndex((i) => (i + dir + heroes.length) % heroes.length),
    // setActiveIndex included because the compiler infers it and cannot know a
    // useState setter is stable. Listing it costs nothing and lets the
    // component be optimised instead of skipped.
    [heroes.length, setActiveIndex],
  );
  const swipeHandlers = {
    onTouchStart: (e: { touches: { clientX: number }[] }) => {
      swipeStart.current = e.touches[0]?.clientX ?? null;
    },
    onTouchEnd: (e: { changedTouches: { clientX: number }[] }) => {
      const from = swipeStart.current;
      swipeStart.current = null;
      const to = e.changedTouches[0]?.clientX;
      if (from == null || to == null) return;
      if (Math.abs(to - from) > 44) step(to < from ? 1 : -1);
    },
  } as object;

  if (!hero) return null;

  const { state, stageHeight, cardWidth, tail, detail, showGhostName, panelMaxWidth, gutter } =
    layout;
  // Publisher-tinted ambience: the primary orb warms toward the featured
  // hero's brand colour (Marvel red, DC blue…), easing over 800ms per turn.
  const brand = brandForPublisher(hero.publisher);
  const brandGlow = glowColor(brand?.color, 0.16);
  const backdropSize = Math.min(260, Math.max(140, Math.round(width * 0.15)));
  const align = alignmentLabel(hero.alignment);

  if (state === 'stacked') {
    return (
      <SpotlightPlate
        hero={hero}
        heroes={heroes}
        activeIndex={activeIndex}
        paused={paused}
        stageHeight={stageHeight}
        gutter={gutter}
        brandGlow={brandGlow}
        align={align}
        swipeHandlers={swipeHandlers}
        setActiveIndex={setActiveIndex}
        onViewProfile={onViewProfile}
      />
    );
  }

  // ── Caption / duo / gallery: portrait (plus deck) beside the panel ──────────
  return (
    <View
      style={
        [
          pss.wrap,
          { paddingHorizontal: gutter, height: stageHeight },
          // When the panel is capped the pair centres, so a wide window reads as
          // a composed spread rather than a portrait pinned to the left margin.
          panelMaxWidth ? { justifyContent: 'center' } : null,
        ] as object
      }
      {...({
        onMouseEnter: () => setPaused(true),
        onMouseLeave: () => setPaused(false),
      } as object)}
      {...swipeHandlers}
    >
      {/* Atmospheric orbs — decorative, no interaction. Orb A carries the
          featured hero's publisher tint. These bloom freely: the wrap no
          longer clips (it used to shear the blurred glow flat at the stage's
          top edge — a hard line on a soft bloom). The two things that DO need
          clipping keep their own: the giant ghost name (ambientClip) and the
          accordion card slivers (the strip's own overflow). */}
      <View style={[pss.orbA, { backgroundColor: brandGlow }] as object} />
      <View style={pss.orbB as object} />

      {/* Type as scenery — only where there's negative space for it to BE
          scenery. Below the deck states it sits behind the glass panel and
          reads as a smudge, so it goes. */}
      {showGhostName ? (
        <View style={pss.ambientClip as object} pointerEvents="none">
          <Text
            style={
              [
                pss.backdropName,
                {
                  fontSize: backdropSize,
                  lineHeight: Math.round(backdropSize * 1.05),
                  opacity: backdrop.on ? 1 : 0,
                },
              ] as object
            }
            numberOfLines={1}
            aria-hidden
          >
            {backdrop.name.toUpperCase()}
          </Text>
        </View>
      ) : null}

      <SpotlightStrip
        heroes={heroes}
        activeIndex={activeIndex}
        state={state}
        cardWidth={cardWidth}
        tail={tail}
        setActiveIndex={setActiveIndex}
      />

      <SpotlightPanel
        hero={hero}
        heroes={heroes}
        activeIndex={activeIndex}
        detail={detail}
        panelMaxWidth={panelMaxWidth}
        align={align}
        setActiveIndex={setActiveIndex}
        onViewProfile={onViewProfile}
      />
    </View>
  );
});

const pss = StyleSheet.create({
  // Desktop
  wrap: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 16,
    position: 'relative',
    // No overflow clip here — it sheared the orb glow flat at the top edge.
    // The ghost name and the card slivers clip themselves (ambientClip / strip).
    marginBottom: 24,
  } as object,
  // Clips only the giant ghost name to the stage bounds; sits behind the strip
  // and the glass panel, never intercepts pointer events.
  ambientClip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  } as object,
  // Atmospheric orbs (decorative, absolutely positioned). Orb A gets its
  // backgroundColor inline (publisher tint) and blurs it into a soft bloom so
  // the colour can transition smoothly (gradients can't animate).
  orbA: {
    position: 'absolute',
    width: 320,
    height: 320,
    top: -60,
    left: 140,
    borderRadius: 160,
    filter: 'blur(80px)',
    transition: 'background-color 800ms ease',
    pointerEvents: 'none',
  } as object,
  orbB: {
    position: 'absolute',
    width: 220,
    height: 220,
    top: 80,
    right: 180,
    borderRadius: 110,
    backgroundImage: 'radial-gradient(circle, rgba(21,161,171,0.07), transparent 70%)',
    pointerEvents: 'none',
  } as object,
  // Type-as-scenery splash title: ink-on-ink, cropped by the stage edges,
  // sitting under the portrait strip and glass panel.
  backdropName: {
    position: 'absolute',
    bottom: -14,
    left: -6,
    fontFamily: 'Flame-Regular',
    color: 'rgba(245,235,220,0.07)',
    whiteSpace: 'nowrap',
    letterSpacing: 2,
    transition: 'opacity 320ms ease',
    pointerEvents: 'none',
  } as object,
});
