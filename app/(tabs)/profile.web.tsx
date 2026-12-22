import { useCallback, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { ProfilePage, ProfileToast } from '../../src/components/profile/page/ProfilePage';
import { PageEndCap } from '../../src/components/web/PageEndCap';
import { TOPBAR_HEIGHT } from '../../src/components/web/TopBar';
import { COLORS, SURFACE } from '../../src/constants/colors';
import { useProfilePage } from '../../src/hooks/useProfilePage';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { prefersReducedMotion } from '../../src/lib/motion';
import { SeoHead } from '../../src/components/web/SeoHead';

export default function WebProfileScreen() {
  // Ink above and below: the stage starts at the very top of the phone.
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  const page = useProfilePage();
  const { refresh } = page;

  // Somebody coming back to this tab may have been voting in another one.
  useEffect(() => {
    void refresh();
    const again = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener('visibilitychange', again);
    return () => document.removeEventListener('visibilitychange', again);
  }, [refresh]);

  const scrollTo = useCallback((y: number) => {
    window.scrollTo({ top: y, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, []);

  return (
    <View style={styles.root}>
      <SeoHead
        title="Your profile | Mythique"
        description="Your characters, your fights, your stickers and your badges."
        path="/profile"
        noindex
      />

      <ProfilePage page={page} top={TOPBAR_HEIGHT} scrollTo={scrollTo} />
      <PageEndCap />
      <ProfileToast page={page} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { minHeight: '100lvh', backgroundColor: COLORS.deepNavy } as object,
});
