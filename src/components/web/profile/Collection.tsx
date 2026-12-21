import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { SectionShell } from '../../profile/SectionShell';
import { WebHeroCard } from '../WebHeroCard';
import { useSkeletonAnim, SkeletonBlock } from '../Skeleton';
import { COLORS, ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import { pageStyles } from './pageStyles';
import type { ProfilePageModel } from './types';

/** Favourites skeleton grids while the user's saved heroes load. */
function MobileFavSkeleton({ thumbSize }: { thumbSize: number }) {
  const opacity = useSkeletonAnim();
  return (
    <View style={mob.grid}>
      {Array.from({ length: 6 }).map((_, i) => (
        <SkeletonBlock
          key={i}
          opacity={opacity}
          width={thumbSize}
          height={thumbSize * 1.25}
          borderRadius={12}
        />
      ))}
    </View>
  );
}

function DeskFavSkeleton() {
  const opacity = useSkeletonAnim();
  return (
    <View style={deskGrid as object}>
      {Array.from({ length: 8 }).map((_, i) => (
        <SkeletonBlock key={i} opacity={opacity} height={240} borderRadius={12} />
      ))}
    </View>
  );
}

// The empty collection's way out — identical in both layouts.
function BrowseButton({ router }: Pick<ProfilePageModel, 'router'>) {
  return (
    <Pressable
      onPress={() => router.push('/explore')}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
        [mob.browseBtn, hovered && (mob.browseBtnHover as object)] as object
      }
    >
      <Text style={mob.browseBtnText}>Browse characters</Text>
    </Pressable>
  );
}

export function MobileCollection({
  router,
  loading,
  favourites,
  handleUnfavourite,
  thumbSize,
}: Pick<
  ProfilePageModel,
  'router' | 'loading' | 'favourites' | 'handleUnfavourite' | 'thumbSize'
>) {
  return (
    <SectionShell
      title="Collection"
      count={!loading && favourites.length > 0 ? String(favourites.length) : undefined}
      style={pageStyles.shellGutter}
    >
      {loading ? (
        <MobileFavSkeleton thumbSize={thumbSize} />
      ) : favourites.length === 0 ? (
        <View style={mob.emptyState}>
          <View style={mob.emptyIconWrap}>
            <Ionicons name="heart-outline" size={32} color={COLORS.orange} />
          </View>
          <Text style={mob.emptyTitle}>Nothing saved yet</Text>
          <Text style={mob.emptyBody}>
            Open any hero and tap the heart to build your collection
          </Text>
          <BrowseButton router={router} />
        </View>
      ) : (
        <View style={mob.grid}>
          {favourites.map((hero) => (
            <Pressable
              key={hero.id}
              onPress={() => router.push(`/character/${hero.id}`)}
              style={[mob.thumb, { width: thumbSize, height: thumbSize * 1.25 }]}
            >
              <WebHeroCard
                id={hero.id}
                name={hero.name}
                imageUrl={hero.image_url}
                portraitUrl={hero.portrait_url}
                onPress={() => router.push(`/character/${hero.id}`)}
                onLongPress={() => handleUnfavourite(hero)}
              />
            </Pressable>
          ))}
          <Pressable
            onPress={() => router.push('/explore')}
            style={[mob.ghostTile, { width: thumbSize, height: thumbSize * 1.25 }]}
          >
            <Ionicons name="add" size={24} color={COLORS.orange} />
            <Text style={mob.ghostText}>Add</Text>
          </Pressable>
        </View>
      )}
    </SectionShell>
  );
}

// Collection — the anchor: the fan's saved heroes, filling the width.
export function DesktopCollection({
  router,
  loading,
  favourites,
  handleUnfavourite,
}: Pick<ProfilePageModel, 'router' | 'loading' | 'favourites' | 'handleUnfavourite'>) {
  return (
    <SectionShell
      title="Collection"
      count={!loading && favourites.length > 0 ? String(favourites.length) : undefined}
    >
      {loading ? (
        <DeskFavSkeleton />
      ) : favourites.length === 0 ? (
        <View style={desk.emptyState}>
          <View style={desk.emptyIconWrap}>
            <Ionicons name="heart-outline" size={32} color={COLORS.orange} />
          </View>
          <Text style={desk.emptyTitle}>Nothing saved yet</Text>
          <Text style={desk.emptyBody}>
            Open any hero and tap the heart to build your collection
          </Text>
          <BrowseButton router={router} />
        </View>
      ) : (
        <View style={deskGrid as object}>
          {favourites.map((hero) => (
            <Pressable
              key={hero.id}
              onPress={() => router.push(`/character/${hero.id}`)}
              style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
                [desk.cardWrap, hovered && (desk.cardWrapHover as object)] as object
              }
            >
              <WebHeroCard
                id={hero.id}
                name={hero.name}
                imageUrl={hero.image_url}
                portraitUrl={hero.portrait_url}
                onPress={() => router.push(`/character/${hero.id}`)}
                onLongPress={() => handleUnfavourite(hero)}
              />
            </Pressable>
          ))}
          {/* Ghost tile — keeps a small collection from looking empty and
          invites another save. */}
          <Pressable
            onPress={() => router.push('/explore')}
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
              [desk.ghostTile, hovered && (desk.ghostTileHover as object)] as object
            }
          >
            <Ionicons name="add" size={26} color={COLORS.orange} />
            <Text style={desk.ghostText}>Add characters</Text>
          </Pressable>
        </View>
      )}
    </SectionShell>
  );
}

const deskGrid = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
  gap: 16,
};

const mob = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  ghostTile: {
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e3d5c1',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  ghostText: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: ORANGE_INK },
  thumb: { overflow: 'hidden' },
  emptyState: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 24 },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#fff5ee',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontFamily: 'Flame-Regular',
    fontSize: 17,
    color: COLORS.navy,
    marginBottom: 6,
  },
  emptyBody: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    color: PAPER_TEXT.faint,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },
  browseBtn: {
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingHorizontal: 24,
    paddingVertical: 12,
    cursor: 'pointer',
    transition: 'opacity 150ms ease',
  } as object,
  browseBtnHover: { opacity: 0.8 } as object,
  browseBtnText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
    color: COLORS.beige,
  },
});

const desk = StyleSheet.create({
  cardWrap: { borderRadius: 16, transition: 'transform 160ms ease' } as object,
  cardWrapHover: { transform: [{ translateY: -4 }] } as object,
  ghostTile: {
    height: 180, // exact match to WebHeroCard's fixed card height
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e3d5c1',
    borderStyle: 'dashed',
    backgroundColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    cursor: 'pointer',
    transition: 'background-color 160ms ease, border-color 160ms ease',
  } as object,
  ghostTileHover: { backgroundColor: '#fff5ee', borderColor: COLORS.orange } as object,
  ghostText: { fontFamily: 'Nunito_700Bold', fontSize: 13, color: ORANGE_INK },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#fff5ee',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: 'Flame-Regular',
    fontSize: 20,
    color: COLORS.navy,
    marginBottom: 8,
  },
  emptyBody: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 14,
    color: PAPER_TEXT.faint,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
});
