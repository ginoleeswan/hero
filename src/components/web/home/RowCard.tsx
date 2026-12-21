import { View, StyleSheet, Pressable } from 'react-native';
import { Text } from '../../ui/Text';
import { COLORS, ELEVATION, INK_TEXT, HOVER_TRANSITION } from '../../../constants/colors';
import { useHeroMorph } from '../../../hooks/useHeroMorph';
import { HeroImage } from '../../HeroImage';
import type { Hero } from '../../../lib/db/heroes';
// Alignment wording is shared — five surfaces render this chip.
import { alignmentLabel } from '../../../lib/characterTaxonomy';
import type { FavouriteHero } from '../../../types';
import { pressTransform } from '../pressStyles';

export const ROW_CARD_HEIGHT = 310;
const ROW_CARD_WIDTH = 220;

// ── Row card (home carousel rows) ────────────────────────────────────────────
export function RowCard({ hero, onPress }: { hero: Hero | FavouriteHero; onPress: () => void }) {
  // Fact line — the card answers "who is this?" on hover. FavouriteHero rows
  // don't carry these fields; the line simply stays absent there.
  const full = hero as Partial<Hero>;
  const fact = [full.publisher, alignmentLabel(full.alignment)].filter(Boolean).join(' · ');
  const { morphName, run } = useHeroMorph({
    id: String(hero.id),
    name: hero.name,
    image_url: hero.image_url,
    portrait_url: hero.portrait_url,
    blurhash: 'portrait_blurhash' in hero ? hero.portrait_blurhash : null,
    publisher: full.publisher ?? null,
    image_md_url: 'image_md_url' in hero ? (hero.image_md_url ?? null) : null,
    grid: true,
  });
  return (
    <Pressable
      onPress={() => run(onPress)}
      style={({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) =>
        [
          rc.wrap,
          hovered && !pressed && (rc.wrapHover as object),
          pressTransform({ hovered, pressed }),
        ] as object
      }
    >
      {({ hovered }: { pressed: boolean; hovered?: boolean }) => (
        <>
          <View
            style={
              [
                rc.imageWrap,
                morphName ? ({ viewTransitionName: morphName } as object) : null,
              ] as object
            }
          >
            <HeroImage
              id={String(hero.id)}
              name={hero.name}
              imageUrl={hero.image_url}
              portraitUrl={hero.portrait_url}
              imageMdUrl={'image_md_url' in hero ? (hero.image_md_url ?? null) : null}
              grid
              contentFit="cover"
              contentPosition="top"
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as object}
              recyclingKey={String(hero.id)}
            />
          </View>
          <View style={rc.overlay as object} />
          <View style={rc.bottom}>
            <Text style={rc.name as object} numberOfLines={2}>
              {hero.name}
            </Text>
            {!!fact && (
              <Text style={[rc.fact, hovered && (rc.factOn as object)] as object} numberOfLines={1}>
                {fact}
              </Text>
            )}
          </View>
          {/* Signature seam — the house orange hairline surfaces on hover. */}
          <View style={[rc.seam, hovered && (rc.seamOn as object)] as object} />
        </>
      )}
    </Pressable>
  );
}

const rc = StyleSheet.create({
  wrap: {
    width: ROW_CARD_WIDTH,
    height: ROW_CARD_HEIGHT,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: COLORS.navy,
    flexShrink: 0,
    cursor: 'pointer',
    transition: HOVER_TRANSITION,
  } as object,
  wrapHover: {
    transform: [{ translateY: -6 }],
    boxShadow: ELEVATION.hover,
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
  seam: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundImage: `linear-gradient(90deg, transparent 0%, ${COLORS.orange} 30%, ${COLORS.orange} 70%, transparent 100%)`,
    opacity: 0,
    transition: 'opacity 200ms ease',
  } as object,
  seamOn: { opacity: 1 } as object,
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage:
      'linear-gradient(to top, rgba(29,45,51,0.97) 0%, rgba(29,45,51,0.08) 55%, transparent 100%)',
  } as object,
  bottom: { position: 'absolute', bottom: 10, left: 10, right: 10 },
  name: {
    fontFamily: 'Flame-Regular',
    fontSize: 14,
    color: COLORS.beige,
    lineHeight: 18,
    textShadow: '0 1px 6px rgba(0,0,0,0.9)',
  } as object,
  // Hover fact line — collapsed to zero height at rest so the name doesn't
  // shift; unfolds under it on hover.
  fact: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: INK_TEXT.faint,
    maxHeight: 0,
    opacity: 0,
    overflow: 'hidden',
    transition: 'opacity 200ms ease, max-height 200ms ease, margin-top 200ms ease',
  } as object,
  factOn: { maxHeight: 16, opacity: 1, marginTop: 4 } as object,
});
