import { View, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { StatStrip } from '../../profile/StatStrip';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { TierPill, TierProgress } from './FanTier';
import type { ProfilePageModel } from './types';

// The mobile header under the cover: avatar, upload error, name, tier and share.
export function MobileIdentity({
  profile,
  name,
  email,
  joinedDate,
  avatarUploading,
  uploadError,
  pickAndUploadAvatar,
  handleAvatarRightClick,
  setShowEditName,
  tier,
  tierProg,
  profileStats,
  handleStatPress,
  handleShareUniverse,
  sharingUniverse,
}: Pick<
  ProfilePageModel,
  | 'profile'
  | 'name'
  | 'email'
  | 'joinedDate'
  | 'avatarUploading'
  | 'uploadError'
  | 'pickAndUploadAvatar'
  | 'handleAvatarRightClick'
  | 'setShowEditName'
  | 'tier'
  | 'tierProg'
  | 'profileStats'
  | 'handleStatPress'
  | 'handleShareUniverse'
  | 'sharingUniverse'
>) {
  return (
    <>
      {/* ── Avatar overlap ── */}
      <View style={styles.avatarZone}>
        <Pressable
          onPress={pickAndUploadAvatar}
          // @ts-expect-error onContextMenu is a web-only DOM event
          onContextMenu={handleAvatarRightClick}
        >
          {profile?.avatar_url ? (
            <View style={styles.avatar}>
              <Image
                source={{ uri: profile.avatar_url }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />
              {avatarUploading && (
                <View style={styles.avatarOverlay}>
                  <ActivityIndicator color="white" />
                </View>
              )}
            </View>
          ) : (
            <LinearGradient colors={[COLORS.orange, '#c04a10']} style={styles.avatar}>
              {avatarUploading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.avatarInitials}>{name.slice(0, 2).toUpperCase()}</Text>
              )}
            </LinearGradient>
          )}
          <View style={styles.cameraBadge}>
            <Ionicons name="camera" size={13} color="white" />
          </View>
        </Pressable>
      </View>

      {/* Upload error */}
      {uploadError && (
        <View style={styles.uploadErrorBox}>
          <Ionicons name="alert-circle-outline" size={14} color={COLORS.red} />
          <Text style={styles.uploadErrorText}>{uploadError}</Text>
        </View>
      )}

      {/* ── Identity ── */}
      <View style={styles.identityBlock}>
        <Pressable onPress={() => setShowEditName(true)} style={styles.nameRow}>
          <Text style={styles.username}>{name}</Text>
          <Ionicons name="pencil-outline" size={14} color={COLORS.grey} style={styles.pencilIcon} />
        </Pressable>
        <TierPill tier={tier} />
        <Text style={styles.email}>{email}</Text>
        {joinedDate && <Text style={styles.memberSince}>Member since {joinedDate}</Text>}

        <StatStrip stats={profileStats} onPressStat={handleStatPress} />

        <TierProgress tierProg={tierProg} />

        <Pressable
          onPress={handleShareUniverse}
          disabled={sharingUniverse}
          style={styles.shareUniverseBtn as object}
        >
          {sharingUniverse ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="share-outline" size={15} color="#fff" />
              <Text style={styles.shareUniverseText}>Share my universe</Text>
            </>
          )}
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  // Avatar
  avatarZone: {
    alignItems: 'center',
    marginTop: -45,
    marginBottom: 12,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: COLORS.beige,
    overflow: 'hidden',
    shadowColor: COLORS.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  avatarInitials: { fontFamily: 'Flame-Regular', fontSize: 28, color: '#fff' },
  avatarOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.beige,
  },
  uploadErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(181,48,43,0.08)',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.red,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginHorizontal: 16,
    marginBottom: 8,
  },
  uploadErrorText: {
    flex: 1,
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    color: COLORS.red,
  },
  // Identity
  identityBlock: {
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    cursor: 'pointer',
  } as object,
  username: { fontFamily: 'Flame-Regular', fontSize: 22, color: COLORS.navy },
  pencilIcon: { marginLeft: 6, marginTop: 2 },
  email: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    color: PAPER_TEXT.faint,
    marginBottom: 2,
  },
  memberSince: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    color: PAPER_TEXT.faint,
    marginBottom: 16,
  },
  shareUniverseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    gap: 7,
    marginTop: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.orange,
    boxShadow: '0 6px 16px rgba(231,115,51,0.32)',
    cursor: 'pointer',
  } as object,
  shareUniverseText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
    color: '#fff',
    letterSpacing: 0.2,
  },
});
