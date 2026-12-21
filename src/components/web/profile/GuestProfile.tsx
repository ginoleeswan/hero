import { View, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import { Text } from '../../ui/Text';
import { PageEndCap } from '../PageEndCap';
import { loginHref } from '../../../lib/loginRedirect';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { MobileKofiRow, MobileDisclaimer } from './AccountCards';
import { MobileGuestCover, DesktopGuestCover } from './ProfileCover';
import { pageStyles } from './pageStyles';

// The signed-out profile, in both layouts.
export function GuestProfile({ isMobile }: { isMobile: boolean }) {
  const router = useRouter();
  const pathname = usePathname();

  const inner = (
    <View style={styles.content}>
      <LinearGradient colors={[COLORS.orange, '#c04a10']} style={styles.avatar}>
        <Ionicons name="person-outline" size={isMobile ? 32 : 40} color="white" />
      </LinearGradient>
      <Text style={styles.title}>Join the Mythique community</Text>
      <Text style={styles.body}>
        Sign in to save your favourite heroes, customise your profile, and sync across devices.
      </Text>
      <Pressable
        onPress={() => router.push(loginHref(pathname))}
        style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
          [styles.signInBtn, hovered && (styles.signInBtnHover as object)] as object
        }
      >
        <Text style={styles.signInText}>Sign In</Text>
      </Pressable>
      <Pressable
        onPress={() => router.push('/(auth)/signup')}
        style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
          [styles.signUpBtn, hovered && (styles.signUpBtnHover as object)] as object
        }
      >
        <Text style={styles.signUpText}>Create Account</Text>
      </Pressable>

      <View style={styles.kofiCard}>
        <MobileKofiRow />
      </View>

      <MobileDisclaimer />
    </View>
  );

  if (isMobile) {
    return (
      <View style={pageStyles.root}>
        <View style={pageStyles.scroll}>
          <MobileGuestCover />
          {inner}
        </View>
        {/* Close the paper sheet onto the ink floor (constant-ink chrome). */}
        <PageEndCap />
      </View>
    );
  }

  return (
    <View style={pageStyles.root}>
      <DesktopGuestCover />
      <View style={pageStyles.contentOuter as object}>{inner}</View>
      {/* Close the paper sheet onto the ink floor (constant-ink chrome). */}
      <PageEndCap />
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingTop: 48,
    paddingBottom: 40,
    maxWidth: 480,
    alignSelf: 'center',
    width: '100%',
  } as object,
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: COLORS.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 24,
    color: COLORS.navy,
    marginBottom: 12,
    textAlign: 'center',
  } as object,
  body: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 15,
    color: PAPER_TEXT.faint,
    textAlign: 'center',
    lineHeight: 23,
    marginBottom: 32,
  } as object,
  signInBtn: {
    backgroundColor: COLORS.orange,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    width: '100%',
    marginBottom: 12,
    boxShadow: '0 4px 18px rgba(231,115,51,0.32)',
    cursor: 'pointer',
    transition: 'opacity 150ms ease',
  } as object,
  signInBtnHover: { opacity: 0.88 } as object,
  signInText: {
    fontFamily: 'Nunito_700Bold',
    color: 'white',
    fontSize: 16,
    letterSpacing: 0.3,
  },
  signUpBtn: {
    backgroundColor: 'transparent',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    width: '100%',
    marginBottom: 32,
    borderWidth: 1.5,
    borderColor: COLORS.navy,
    cursor: 'pointer',
    transition: 'opacity 150ms ease',
  } as object,
  signUpBtnHover: { opacity: 0.7 } as object,
  signUpText: {
    fontFamily: 'Nunito_700Bold',
    color: COLORS.navy,
    fontSize: 16,
    letterSpacing: 0.3,
  },
  kofiCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    overflow: 'hidden',
    width: '100%',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
});
