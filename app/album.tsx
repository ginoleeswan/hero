import { ScrollView, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StickerAlbum } from '../src/components/game/StickerAlbum';
import { INK_TEXT, SURFACE } from '../src/constants/colors';

export default function AlbumScreen() {
  const insets = useSafeAreaInsets();
  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          headerShown: true,
          headerTransparent: false,
          headerShadowVisible: false,
          headerStyle: styles.header,
          headerTintColor: INK_TEXT.primary,
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: insets.bottom }}>
        <StickerAlbum />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: SURFACE.ink },
  header: { backgroundColor: SURFACE.ink },
});
