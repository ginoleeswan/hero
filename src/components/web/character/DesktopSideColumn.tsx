import { View, Pressable, StyleSheet } from 'react-native';
import { Text } from '../../ui/Text';
import { TOPBAR_HEIGHT } from '../TopBar';
import { HeartPop } from '../HeartPop';
import { PRESS_TRANSITION, pressTransform } from '../pressStyles';
import { COLORS } from '../../../constants/colors';
import { HeroImage } from '../../HeroImage';
import { QuickFactsCard } from './QuickFactsCard';
import { sectionStyles } from './sectionStyles';
import type { CharacterPageModel } from './types';

// Side column — overlapping portrait + quick facts + debut.
export function DesktopSideColumn(props: CharacterPageModel) {
  const {
    portraitOverlap,
    theme,
    portraitVT,
    id,
    stats,
    morphGridUri,
    heroRow,
    nameRevealed,
    user,
    toggleFavourite,
    favLoading,
    favourited,
    narrative,
  } = props;
  return (
    <View style={[styles.sideCol, { marginTop: portraitOverlap }] as object}>
      <View
        style={
          [
            styles.portraitCard,
            {
              // Depth shadow + the character's accent halo.
              boxShadow: `0 24px 52px rgba(11,24,32,0.30), 0 0 0 1px ${theme.accent}33, 0 18px 60px -18px ${theme.accentDeep}bb`,
            },
            portraitVT,
          ] as object
        }
      >
        <HeroImage
          id={id}
          name={stats.name}
          imageUrl={stats.image.url ?? null}
          portraitUrl={stats.image.portraitUrl ?? null}
          contentFit="cover"
          contentPosition={{ top: 0, left: '50%' }}
          style={StyleSheet.absoluteFill}
          recyclingKey={id}
          // On a morph arrival, show the card's cached grid image
          // (crisp) while the full-res loads; otherwise the blurhash
          // covers a cold load. Either way the portrait never blanks.
          placeholderUri={morphGridUri}
          blurhash={heroRow?.portrait_blurhash}
          // The portrait is the above-the-fold LCP element on the
          // most-trafficked SEO page — fetch it at high priority so
          // it isn't queued behind lazy/below-the-fold requests.
          priority="high"
        />
        <View style={[styles.portraitOverlay, { pointerEvents: 'none' }] as object} />
        <View
          style={
            [
              styles.portraitNameOverlay,
              { opacity: nameRevealed ? 1 : 0, pointerEvents: 'none' },
            ] as object
          }
        >
          <Text style={styles.portraitNameText}>{stats.name}</Text>
          {stats.biography['full-name'] ? (
            <Text style={styles.portraitNameSub}>{stats.biography['full-name']}</Text>
          ) : null}
        </View>
        {user ? (
          <Pressable
            onPress={toggleFavourite}
            disabled={favLoading}
            aria-label={favourited ? 'Remove favourite' : 'Add favourite'}
            style={({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) =>
              [
                styles.portraitFav,
                hovered && !pressed && (styles.portraitFavHover as object),
                pressTransform({ hovered, pressed }),
              ] as object
            }
          >
            <HeartPop favourited={favourited} size={20} />
          </Pressable>
        ) : null}
      </View>
      <QuickFactsCard {...props} />

      {/* Debut — era summary folded into the sidebar */}
      {narrative?.eraSummary ? (
        <View style={sectionStyles.card}>
          <Text style={sectionStyles.cardTitle}>Debut</Text>
          <View style={sectionStyles.cardDivider} />
          <Text style={styles.eraText}>{narrative.eraSummary}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sideCol: {
    width: 300,
    flexShrink: 0,
    gap: 16,
    position: 'sticky',
    top: TOPBAR_HEIGHT + 24,
    alignSelf: 'flex-start',
  } as object,
  // Portrait card — tall enough to display a full portrait image properly
  portraitCard: {
    width: '100%',
    height: 420,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.navy,
    boxShadow: '0 24px 52px rgba(11,24,32,0.30)',
  } as object,
  // Subtle bottom gradient gives the portrait the same depth as Explore cards.
  portraitOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '45%',
    backgroundImage: 'linear-gradient(to top, rgba(11,24,32,0.42), transparent)',
  } as object,
  // Hero name — fades into the sticky portrait once the stage scrolls away.
  portraitNameOverlay: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    paddingHorizontal: 26,
    paddingTop: 40,
    paddingBottom: 22,
    alignItems: 'flex-end',
    transition: 'opacity 260ms ease',
  } as object,
  portraitNameText: {
    fontFamily: 'Flame-Regular',
    fontSize: 20,
    color: COLORS.beige,
    lineHeight: 24,
    textAlign: 'right',
    textShadowColor: 'rgba(0,0,0,0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 11,
  },
  portraitNameSub: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 12,
    color: 'rgba(245,235,220,0.95)',
    marginTop: 1,
    textAlign: 'right',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  // Favourite — lives on the portrait it bookmarks.
  portraitFav: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11,24,32,0.35)',
    borderWidth: 1,
    borderColor: 'rgba(245,235,220,0.25)',
    backdropFilter: 'blur(8px)',
    WebkitBackdropFilter: 'blur(8px)',
    cursor: 'pointer',
    transition: `${PRESS_TRANSITION}, background-color 150ms ease, border-color 150ms ease`,
  } as object,
  portraitFavHover: {
    backgroundColor: 'rgba(11,24,32,0.55)',
    borderColor: 'rgba(245,235,220,0.45)',
  } as object,
  eraText: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 14.5,
    lineHeight: 22,
    color: COLORS.navy,
  },
});
