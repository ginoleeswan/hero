import { useCallback, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ProfilePage, ProfileToast } from '../../src/components/profile/page/ProfilePage';
import { COLORS } from '../../src/constants/colors';
import { TAB_BAR_CLEARANCE } from '../../src/constants/layout';
import { useProfilePage } from '../../src/hooks/useProfilePage';
import { useStableTopInset } from '../../src/hooks/useStableTopInset';
import { DUR } from '../../src/lib/nativeMotion';

export default function ProfileScreen() {
  const topInset = useStableTopInset();
  const insets = useSafeAreaInsets();
  const page = useProfilePage();
  const { refresh } = page;
  const [refreshing, setRefreshing] = useState(false);
  const still = useReducedMotion();
  const scroller = useRef<ScrollView>(null);
  const scrollTo = useCallback(
    (y: number) => scroller.current?.scrollTo({ y, animated: !still }),
    [still],
  );

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return (
    // Arrives as the other tabs do.
    <Animated.View style={styles.screen} entering={FadeIn.duration(DUR.base)}>
      {/* Pulled past the end it is paper, and past the top it is the stage. */}
      <View style={styles.beyond} />
      <ScrollView
        ref={scroller}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + TAB_BAR_CLEARANCE }}
        automaticallyAdjustContentInsets={false}
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void refresh().finally(() => setRefreshing(false));
            }}
            tintColor={COLORS.orange}
            colors={[COLORS.orange]}
            progressViewOffset={topInset}
          />
        }
      >
        <ProfilePage page={page} top={topInset} scrollTo={scrollTo} />
      </ScrollView>
      <ProfileToast page={page} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.deepNavy },
  beyond: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '50%',
    backgroundColor: COLORS.beige,
  },
});
