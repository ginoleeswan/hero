import { View, StyleSheet, Pressable } from 'react-native';
import { Text } from '../../ui/Text';
import { COLORS } from '../../../constants/colors';
import type { SpotlightLayout } from '../../../constants/spotlightLayout';
import type { Hero } from '../../../lib/db/heroes';
import { HeroImage } from '../../HeroImage';

// Depth taper for the deck: the active card is fully lit and each sliver behind
// it sits a step further back. Widths come from spotlightLayout; this is only
// the light falling on them.
const SLIVER_OPACITY = [1, 0.82, 0.66, 0.54, 0.44, 0.36, 0.28, 0.2];

// Gap between deck cards. Shared by the strip's style and its pinned width, so
// the two can't disagree.
const CARD_GAP = 12;

// The deck. Widths are assigned by distance from the active card and
// animate between turns — that width morph IS the carousel's motion, so
// the cards keep their own DOM slots and the transition does the work.
//
// The trade this makes: because a card holds its slot, activating one
// further down the deck wraps the slivers behind it around to the left,
// so the front card doesn't always sit at the gutter. Anchoring it would
// mean fixing the slots and rotating the artwork through them — which
// holds the composition still but replaces the morph with a dissolve,
// and the morph is the better feel.
export function SpotlightStrip({
  heroes,
  activeIndex,
  state,
  cardWidth,
  tail,
  setActiveIndex,
}: {
  heroes: Hero[];
  activeIndex: number;
  setActiveIndex: (index: number) => void;
} & Pick<SpotlightLayout, 'state' | 'cardWidth' | 'tail'>) {
  const stripCards = state === 'caption' ? [cardWidth] : [cardWidth, ...tail];
  // The strip is pinned to its own total rather than sized by its children.
  // While the cards morph — and especially now that the ripple staggers them —
  // the sum of their animating widths isn't constant frame to frame, and a
  // flex:1 panel next to it absorbed every one of those wobbles. That was the
  // jank: not the panel changing, the panel REACTING. A fixed strip means the
  // cards can move all they like and nothing to their right ever hears about
  // it. The gap term counts every child, including the zero-width cards that
  // are animating in and out of the deck.
  const stripWidth =
    stripCards.reduce((sum, w) => sum + w, 0) + CARD_GAP * Math.max(0, heroes.length - 1);

  return (
    <View style={[pss.strip, { width: stripWidth }] as object}>
      {heroes.map((h, index) => {
        const offset = (index - activeIndex + heroes.length) % heroes.length;
        const isActive = offset === 0;
        const isNext = offset === 1;

        const isVisible = offset < stripCards.length;
        const slotWidth = isVisible ? stripCards[offset] : 0;

        return (
          <Pressable
            key={h.id}
            onPress={() => setActiveIndex(index)}
            accessibilityRole="button"
            accessibilityLabel={`Show ${h.name}`}
            style={[
              pss.card,
              {
                width: slotWidth,
                opacity: isVisible ? (SLIVER_OPACITY[offset] ?? 0.2) : 0,
                borderWidth: slotWidth === 0 ? 0 : undefined,
              } as object,
              isActive && (pss.cardActive as object),
            ]}
          >
            {/* The opacity fade + its transition live on THIS wrapper, not the
                  image — a composited layer (opacity/transition) escapes the
                  card's rounded overflow clip in WebKit, poking square corners
                  past the radius. The wrapper carries its own border-radius +
                  overflow so the composited layer is itself rounded. */}
            <View style={[pss.imgLayer, { opacity: isActive ? 1 : 0.4 }] as object}>
              <HeroImage
                id={String(h.id)}
                name={h.name}
                imageUrl={h.image_url}
                portraitUrl={h.portrait_url}
                contentFit="cover"
                contentPosition={{ top: 0, left: '50%' }}
                style={StyleSheet.absoluteFill}
                recyclingKey={String(h.id)}
              />
            </View>
            <View style={pss.cardOverlay as object} />
            <Text
              style={[
                pss.cardName as object,
                isNext && (pss.cardNameNext as object),
                {
                  opacity: isActive ? 1 : isNext ? 0.7 : 0,
                  transition: 'opacity 250ms ease',
                } as object,
              ]}
              numberOfLines={2}
            >
              {h.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const pss = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: CARD_GAP,
    contain: 'layout style',
    height: '100%',
    // Clip the rightmost accordion slivers so they don't shear the glass panel,
    // but NOT vertically — a plain overflow:hidden also clipped the active card's
    // drop shadow flat at the bottom. clip-path insets the right edge (slivers)
    // while extending top/bottom/left so the shadow renders in full.
    clipPath: 'inset(-90px 0px -90px -60px)',
    flexGrow: 0,
    flexShrink: 0,
  } as object,
  card: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#2c4a56',
    position: 'relative',
    cursor: 'pointer',
    transition:
      'width 400ms cubic-bezier(0.16, 1, 0.3, 1), opacity 400ms cubic-bezier(0.16, 1, 0.3, 1), margin 400ms cubic-bezier(0.16, 1, 0.3, 1)',
    willChange: 'width, opacity',
  } as object,
  cardActive: {
    boxShadow: '0 20px 40px rgba(0,0,0,0.3), 0 8px 16px rgba(0,0,0,0.2)',
  } as object,
  // Rounded, overflow-clipped layer that carries the image + its opacity fade so
  // the composited layer stays inside the card's radius (WebKit corner fix).
  imgLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 14,
    overflow: 'hidden',
    transition: 'opacity 400ms cubic-bezier(0.16, 1, 0.3, 1)',
  } as object,
  cardOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage:
      'linear-gradient(to top, rgba(15,20,24,0.95) 0%, rgba(15,20,24,0.15) 50%, transparent 100%)',
  } as object,
  // Character names set in Flame everywhere — the display face is the brand.
  cardName: {
    position: 'absolute',
    bottom: 14,
    left: 14,
    right: 14,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    color: COLORS.beige,
    lineHeight: 23,
    textShadow: '0 2px 8px rgba(0,0,0,0.9)',
    zIndex: 2,
  } as object,
  cardNameNext: {
    fontSize: 12,
    lineHeight: 16,
    bottom: 10,
    left: 10,
  } as object,
});
