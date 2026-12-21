import { View, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { Text } from '../../ui/Text';
import { LOGO_MASK_PATH as HERO_LOGO_PATH } from '../../../constants/logo';
import { SEAM_COLOR } from '../../../constants/colors';
import type { ProfilePageModel } from './types';

export function MobileCover({
  profile,
  pickAndUploadCover,
  handleCoverRightClick,
  coverUploading,
}: Pick<
  ProfilePageModel,
  'profile' | 'pickAndUploadCover' | 'handleCoverRightClick' | 'coverUploading'
>) {
  return (
    <Pressable
      onPress={pickAndUploadCover}
      // @ts-expect-error onContextMenu is a web-only DOM event
      onContextMenu={handleCoverRightClick}
      style={mob.cover as object}
    >
      {profile?.cover_url ? (
        <Image
          source={{ uri: profile.cover_url }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
      ) : (
        <LinearGradient
          colors={['#293C43', '#3d5a66']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        >
          <View style={mob.coverDots as object} />
          <View style={mob.coverLogo}>
            <Svg width={72} height={72} viewBox="0 0 1024 1024">
              <Path fill="#ECECDE" d={HERO_LOGO_PATH} />
            </Svg>
          </View>
        </LinearGradient>
      )}
      {coverUploading && (
        <View style={mob.coverOverlay}>
          <ActivityIndicator color="white" />
        </View>
      )}
      <View style={mob.editCoverPill}>
        <Ionicons name="camera-outline" size={13} color="white" />
        <Text style={mob.editCoverText}>{profile?.cover_url ? 'Edit cover' : 'Add cover'}</Text>
      </View>
    </Pressable>
  );
}

// Cover — full browser width
export function DesktopCover({
  profile,
  pickAndUploadCover,
  handleCoverRightClick,
  coverUploading,
}: Pick<
  ProfilePageModel,
  'profile' | 'pickAndUploadCover' | 'handleCoverRightClick' | 'coverUploading'
>) {
  return (
    <Pressable
      onPress={pickAndUploadCover}
      // @ts-expect-error onContextMenu is a web-only DOM event
      onContextMenu={handleCoverRightClick}
      style={desk.cover as object}
    >
      {profile?.cover_url ? (
        <Image
          source={{ uri: profile.cover_url }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
      ) : (
        <LinearGradient
          colors={['#293C43', '#3d5a66']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        >
          <View style={desk.coverDots as object} />
          <View style={desk.coverLogo}>
            <Svg width={96} height={96} viewBox="0 0 1024 1024">
              <Path fill="#ECECDE" d={HERO_LOGO_PATH} />
            </Svg>
          </View>
        </LinearGradient>
      )}
      {coverUploading && (
        <View style={desk.coverOverlay}>
          <ActivityIndicator color="white" />
        </View>
      )}
      <View style={desk.editCoverPill}>
        <Ionicons name="camera-outline" size={13} color="white" />
        <Text style={desk.editCoverText}>{profile?.cover_url ? 'Edit cover' : 'Add cover'}</Text>
      </View>
    </Pressable>
  );
}

// The signed-out page shows the same band, without the upload affordances.
export function MobileGuestCover() {
  return (
    <LinearGradient
      colors={['#293C43', '#3d5a66']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[mob.cover, { height: 160, cursor: 'default' } as object]}
    >
      <View style={mob.coverDots as object} />
      <View style={mob.coverLogo}>
        <Svg width={72} height={72} viewBox="0 0 1024 1024">
          <Path fill="#ECECDE" d={HERO_LOGO_PATH} />
        </Svg>
      </View>
    </LinearGradient>
  );
}

export function DesktopGuestCover() {
  return (
    <LinearGradient
      colors={['#293C43', '#3d5a66']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[desk.cover, { cursor: 'default' } as object]}
    >
      <View style={desk.coverDots as object} />
      <View style={desk.coverLogo}>
        <Svg width={96} height={96} viewBox="0 0 1024 1024">
          <Path fill="#ECECDE" d={HERO_LOGO_PATH} />
        </Svg>
      </View>
    </LinearGradient>
  );
}

const mob = StyleSheet.create({
  // Cover
  cover: {
    height: 160,
    overflow: 'hidden',
    cursor: 'pointer',
    borderBottomWidth: 2,
    borderBottomColor: SEAM_COLOR,
  } as object,
  coverDots: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage:
      'radial-gradient(circle, rgba(231,115,51,0.16) 1.5px, transparent 1.5px), radial-gradient(120% 90% at 50% -8%, transparent 42%, rgba(11,24,32,0.55) 100%)',
    backgroundSize: '15px 15px, 100% 100%',
  } as object,
  coverOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverLogo: {
    position: 'absolute',
    bottom: -4,
    right: 8,
    opacity: 0.18,
  },
  editCoverPill: {
    position: 'absolute',
    bottom: 44,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  editCoverText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    color: 'white',
    letterSpacing: 0.2,
  },
});

const desk = StyleSheet.create({
  // Cover
  cover: {
    height: 220,
    overflow: 'hidden',
    cursor: 'pointer',
    // Warm ink→paper seam where the dark band meets beige — the app's signature transition.
    borderBottomWidth: 2,
    borderBottomColor: SEAM_COLOR,
  } as object,
  coverDots: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    // Finer dot texture + a depth vignette (edges/floor recede) so the band reads
    // as dimensional rather than flat.
    backgroundImage:
      'radial-gradient(circle, rgba(231,115,51,0.16) 1.5px, transparent 1.5px), radial-gradient(120% 90% at 50% -8%, transparent 42%, rgba(11,24,32,0.55) 100%)',
    backgroundSize: '15px 15px, 100% 100%',
  } as object,
  coverLogo: {
    position: 'absolute',
    bottom: -4,
    right: 16,
    opacity: 0.18,
  },
  coverOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editCoverPill: {
    position: 'absolute',
    bottom: 16,
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  editCoverText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    color: 'white',
    letterSpacing: 0.2,
  },
});
