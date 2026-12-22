import { useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Pressable,
  Modal,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

// Lazy require — avoids a hard crash when the module is not linked.
let WebView: React.ComponentType<{
  source: { uri: string };
  style?: object;
  allowsInlineMediaPlayback?: boolean;
  mediaPlaybackRequiresUserAction?: boolean;
}> | null = null;
if (Platform.OS !== 'web') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- native-only, lazily loaded behind a platform guard
    WebView = require('react-native-webview').WebView;
  } catch {
    // not linked — will fall back to Linking.openURL
  }
}

/** Plays inside the page where it can, and otherwise wherever YouTube plays. */
export const playTrailer = (trailerKey: string, open: () => void) => {
  if (Platform.OS === 'web' || WebView) open();
  else Linking.openURL(`https://www.youtube.com/watch?v=${trailerKey}`);
};

export function TrailerPlayer({
  trailerKey,
  open,
  onClose: close,
}: {
  trailerKey: string;
  open: boolean;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  // `playsinline=1` keeps playback inside the embed on iOS Safari (otherwise it
  // hands off to the fullscreen YouTube player); autoplay since the tap is the
  // user gesture; rel/modestbranding trim the YouTube chrome so it feels in-app.
  const embedUrl = `https://www.youtube.com/embed/${trailerKey}?autoplay=1&playsinline=1&rel=0&modestbranding=1`;

  // Web: close on Escape while the player is up.
  useEffect(() => {
    if (Platform.OS !== 'web' || !open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  // The embed only mounts while `open` — closing (or navigating away, which
  // unmounts this component) tears down the iframe/WebView so audio stops.
  const player =
    Platform.OS === 'web' ? (
      // @ts-ignore — iframe is a web-only element
      <iframe
        src={embedUrl}
        width="100%"
        height="100%"
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        style={{ border: 'none', borderRadius: 16, display: 'block' }}
      />
    ) : WebView ? (
      <WebView
        source={{ uri: embedUrl }}
        style={styles.webView}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
      />
    ) : null;

  // Modal portals to the document root on web, out of the app's transformed
  // ancestors, so the player is in the middle of the whole screen.
  return (
    <Modal
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={close}
      statusBarTranslucent
    >
      <View style={styles.modalRoot}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityLabel="Close trailer"
        />
        <View style={styles.player}>{player}</View>
        <TouchableOpacity
          style={[styles.closeBtn, { top: insets.top + 16 }]}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Close trailer"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={24} color="#fff" />
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // ── Lightbox ──
  modalRoot: {
    flex: 1,
    backgroundColor: 'rgba(7,14,19,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  player: {
    width: '100%',
    maxWidth: 1040,
    aspectRatio: 16 / 9,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
    ...Platform.select({
      web: { boxShadow: '0 40px 90px -30px rgba(0,0,0,0.9)' } as object,
      default: {},
    }),
  } as object,
  closeBtn: {
    position: 'absolute',
    right: 20,
    width: 42,
    height: 42,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webView: { flex: 1, backgroundColor: '#000' },
});
