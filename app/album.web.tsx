import { StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { StickerAlbum } from '../src/components/game/StickerAlbum';
import { PageEndCap } from '../src/components/web/PageEndCap';
import { SeoHead } from '../src/components/web/SeoHead';
import { SURFACE } from '../src/constants/colors';
import { useScreenChrome } from '../src/hooks/useScreenChrome';

export default function AlbumScreen() {
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  return (
    <View style={styles.page}>
      <SeoHead
        title="Sticker Album | Guess the Hero | Mythique"
        description="Every hero you have named in the daily packet, as a sticker, and every packet you have still to open."
        path="/album"
        noindex
      />
      <Stack.Screen options={{ headerShown: false }} />
      <StickerAlbum />
      <PageEndCap sheetFoot={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  // The first 64px sit under the floating site header.
  page: { minHeight: '100lvh', paddingTop: 96, backgroundColor: SURFACE.ink } as object,
});
