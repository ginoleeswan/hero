import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TOPBAR_HEIGHT } from '../TopBar';
import { StickerCover } from '../../profile/StickerCover';
import { Text } from '../../ui/Text';
import { INK_TEXT, SEAM_COLOR } from '../../../constants/colors';
import type { ProfilePageModel } from './types';

type CoverProps = Pick<
  ProfilePageModel,
  'profile' | 'pickAndUploadCover' | 'handleCoverRightClick' | 'coverUploading'
>;

/** How far the avatar and the sidebar climb over the cover's lower edge. */
const OVERLAP = { mobile: 45, desktop: 60 };

function Cover({
  profile,
  pickAndUploadCover,
  handleCoverRightClick,
  coverUploading,
  height,
  overlap,
}: CoverProps & { height: number; overlap: number }) {
  return (
    <View
      // @ts-expect-error onContextMenu is a web-only DOM event
      onContextMenu={handleCoverRightClick}
    >
      <StickerCover
        height={height}
        top={TOPBAR_HEIGHT}
        bottom={overlap}
        photo={profile?.cover_url}
        style={styles.seam}
      >
        <Pressable
          onPress={pickAndUploadCover}
          disabled={coverUploading}
          role="button"
          style={styles.edit}
        >
          {coverUploading ? (
            <ActivityIndicator size="small" color={INK_TEXT.primary} />
          ) : (
            <Ionicons name="camera-outline" size={14} color={INK_TEXT.primary} />
          )}
          <Text style={styles.editText}>Cover photo</Text>
        </Pressable>
      </StickerCover>
    </View>
  );
}

export const MobileCover = (props: CoverProps) => (
  <Cover {...props} height={330} overlap={OVERLAP.mobile} />
);

// Full browser width, whatever the columns below it do.
export const DesktopCover = (props: CoverProps) => (
  <Cover {...props} height={380} overlap={OVERLAP.desktop} />
);

// The signed-out page: the same stickers, with nothing overlapping them.
export function GuestCover({ isMobile }: { isMobile: boolean }) {
  return <StickerCover height={isMobile ? 350 : 400} top={TOPBAR_HEIGHT} style={styles.seam} />;
}

const styles = StyleSheet.create({
  // The warm line where ink meets paper, on every page that has the join.
  seam: { borderBottomWidth: 2, borderBottomColor: SEAM_COLOR },
  edit: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    zIndex: 10000,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(11,24,32,0.6)',
  },
  editText: { fontFamily: 'Nunito_700Bold', fontSize: 13, color: INK_TEXT.primary },
});
