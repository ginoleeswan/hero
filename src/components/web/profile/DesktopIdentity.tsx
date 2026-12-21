import { View, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { StatStrip } from '../../profile/StatStrip';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { TierPill, TierProgress } from './FanTier';
import type { ProfilePageModel } from './types';

// The top of the desktop sidebar: avatar and the profile card it overlaps.
export function DesktopIdentity({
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
      {/* Avatar floating over cover */}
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

      {/* Profile card */}
      <View style={styles.profileCard as object}>
        {uploadError && (
          <View style={styles.uploadErrorBox}>
            <Ionicons name="alert-circle-outline" size={14} color={COLORS.red} />
            <Text style={styles.uploadErrorText}>{uploadError}</Text>
          </View>
        )}

        <Pressable onPress={() => setShowEditName(true)} style={styles.nameRow as object}>
          <Text style={styles.username}>{name}</Text>
          <Ionicons name="pencil-outline" size={14} color={COLORS.grey} style={styles.pencilIcon} />
        </Pressable>

        <TierPill tier={tier} />

        <Text style={styles.email as object}>{email}</Text>
        {joinedDate && <Text style={styles.memberSince as object}>Member since {joinedDate}</Text>}

        <StatStrip stats={profileStats} onPressStat={handleStatPress} />

        <TierProgress tierProg={tierProg} />

        <Pressable
          onPress={handleShareUniverse}
          disabled={sharingUniverse}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
            [styles.shareUniverseBtn, hovered && (styles.shareUniverseBtnHover as object)] as object
          }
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
  avatarZone: {
    alignItems: 'center',
    zIndex: 2,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: COLORS.beige,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  avatarInitials: { fontFamily: 'Flame-Regular', fontSize: 34, color: '#fff' },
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
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.orange,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.beige,
  },
  // Profile card (name / email / stat pill)
  profileCard: {
    backgroundColor: 'white',
    borderRadius: 18,
    marginTop: -50,
    paddingTop: 62,
    paddingHorizontal: 16,
    paddingBottom: 20,
    alignItems: 'center',
    zIndex: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 12,
  } as object,
  uploadErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(181,48,43,0.08)',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.red,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
    alignSelf: 'stretch',
  },
  uploadErrorText: {
    flex: 1,
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    color: COLORS.red,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    cursor: 'pointer',
  } as object,
  username: { fontFamily: 'Flame-Regular', fontSize: 20, color: COLORS.navy },
  pencilIcon: { marginLeft: 6, marginTop: 2 },
  email: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    color: PAPER_TEXT.faint,
    marginBottom: 2,
    textAlign: 'center',
  } as object,
  memberSince: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 11,
    color: PAPER_TEXT.faint,
    marginBottom: 14,
    textAlign: 'center',
  } as object,
  shareUniverseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
    gap: 7,
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: COLORS.orange,
    boxShadow: '0 6px 16px rgba(231,115,51,0.32)',
    cursor: 'pointer',
    transition: 'transform 150ms ease, box-shadow 150ms ease',
  } as object,
  shareUniverseBtnHover: {
    transform: [{ translateY: -1 }],
    boxShadow: '0 9px 22px rgba(231,115,51,0.42)',
  } as object,
  shareUniverseText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
    color: '#fff',
    letterSpacing: 0.3,
  },
});
