import { useEffect } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import { StyleSheet, View } from 'react-native';
import { ProfilePage, ProfileToast } from '../../src/components/profile/page/ProfilePage';
import { PageEndCap } from '../../src/components/web/PageEndCap';
import { TOPBAR_HEIGHT } from '../../src/components/web/TopBar';
import { COLORS, SURFACE } from '../../src/constants/colors';
import { useProfilePage } from '../../src/hooks/useProfilePage';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { SeoHead } from '../../src/components/web/SeoHead';

export default function WebProfileScreen() {
  // Ink above and below: the cover starts at the very top of the phone.
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  const page = useProfilePage();
  const { refresh } = page;
  const scroll = useSharedValue(0);

  // Somebody coming back to this tab may have been voting in another one.
  useEffect(() => {
    void refresh();
    const again = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener('visibilitychange', again);
    return () => document.removeEventListener('visibilitychange', again);
  }, [refresh]);

  useEffect(() => {
    // Only for a mouse. A phone moves the page itself and tells us afterwards, so anything
    // we moved to match would always be a frame behind it, which looks like a shake.
    const steady = '(prefers-reduced-motion: reduce), (pointer: coarse)';
    if (window.matchMedia(steady).matches) return;
    const moved = () => {
      scroll.value = Math.min(900, Math.max(0, window.scrollY));
    };
    window.addEventListener('scroll', moved, { passive: true });
    return () => window.removeEventListener('scroll', moved);
  }, [scroll]);

  return (
    <View style={styles.root}>
      <SeoHead
        title="Your profile | Mythique"
        description="Your characters, your fights, your stickers and your badges."
        path="/profile"
        noindex
      />

      <ProfilePage page={page} top={TOPBAR_HEIGHT} scroll={scroll} />
      <PageEndCap />
      <ProfileToast page={page} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { minHeight: '100lvh', backgroundColor: COLORS.deepNavy } as object,
});
