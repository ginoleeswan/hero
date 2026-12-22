// The Activity page: your week on a sticker chart, and anything that happened
// to you while you were away. Shared by app/notifications.tsx and
// app/notifications.web.tsx.
//
// It lives outside app/ on purpose, and neither route file may re-export the
// other: on web './notifications' resolves to notifications.web.tsx, so the
// module's `default` getter returned itself and static rendering of the whole
// app recursed until the stack died.
import { useEffect } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, INK_TEXT, SURFACE } from '../../constants/colors';
import { useNotificationInbox } from '../../hooks/useNotificationInbox';
import { useScreenChrome } from '../../hooks/useScreenChrome';
import { useWeek } from '../../hooks/useWeek';
import type { InboxItem, InboxKind } from '../../lib/notifications/inbox';
import { weekLine } from '../../lib/week/week';
import { BALANCED, Rise } from '../game/packet/Rise';
import { Text } from '../ui/Text';
import { PageEndCap } from '../web/PageEndCap';
import { WeekChart } from '../week/WeekChart';

const isWeb = Platform.OS === 'web';
/** The site header floats over the page. Native has its own above it. */
const TOP = isWeb ? 64 : 0;
/** Seven columns need this much. Below it the days run down the page. */
const WIDE_FROM = 900;
const MAX_NEWS = 4;

const ICON: Record<InboxKind, keyof typeof Ionicons.glyphMap> = {
  'take-agreed': 'chatbubble-ellipses',
  'take-crowned': 'trophy',
  'debate-resolved': 'stats-chart',
  'streak-broken': 'flame-outline',
  'favourite-appearance': 'film-outline',
};

function News({ item, onPress }: { item: InboxItem; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      role="link"
      accessibilityLabel={`${item.title}. ${item.body}`}
      style={({ pressed }) => [styles.news, pressed && styles.pressed]}
    >
      <Ionicons name={ICON[item.kind]} size={20} color={COLORS.orange} />
      <View style={styles.newsWords}>
        <Text style={styles.newsTitle}>{item.title}</Text>
        <Text style={styles.newsBody}>{item.body}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={INK_TEXT.faint} />
    </Pressable>
  );
}

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { items, loading, acknowledge } = useNotificationInbox();
  const { week, fresh } = useWeek();
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });

  // Acknowledged on VIEW, not on fetch: a badge that clears because something
  // prefetched in the background is a badge nobody trusts.
  useEffect(() => {
    if (!loading) void acknowledge();
  }, [loading, acknowledge]);

  const wide = width >= WIDE_FROM;
  // On a wide screen the whole chart fits under its title, down to a laptop.
  const slotHeight = wide
    ? Math.round(Math.min(132, Math.max(92, (height - TOP - 372) / 3)))
    : Math.round(Math.min(118, Math.max(82, (width - 100) / 3.35)));
  const news = items.slice(0, MAX_NEWS);

  const page = (
    <View style={[styles.page, isWeb && styles.pageWeb]}>
      <View style={styles.head}>
        <Text role="heading" aria-level={1} style={[styles.title, wide && styles.titleWide]}>
          Your week
        </Text>
        <Text style={[styles.line, wide && styles.lineWide]}>{week ? weekLine(week) : ' '}</Text>
      </View>
      {news.length > 0 ? (
        <Rise style={styles.newsList}>
          {news.map((item) => (
            <News
              key={item.id}
              item={item}
              onPress={() => router.push(item.url as Parameters<typeof router.push>[0])}
            />
          ))}
        </Rise>
      ) : null}
      {week ? (
        <Rise style={styles.chart}>
          <WeekChart week={week} fresh={fresh} wide={wide} slotHeight={slotHeight} />
        </Rise>
      ) : null}
      {week ? (
        <Pressable onPress={() => router.push('/album')} role="link" style={styles.album}>
          <Text style={styles.albumText}>Open your sticker album</Text>
        </Pressable>
      ) : null}
    </View>
  );

  if (isWeb) {
    return (
      <View style={styles.root}>
        <Stack.Screen options={{ headerShown: false }} />
        {page}
        <PageEndCap sheetFoot={false} />
      </View>
    );
  }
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
      <ScrollView
        style={styles.scroller}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        {page}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: SURFACE.ink },
  header: { backgroundColor: SURFACE.ink },
  scroller: { flex: 1, backgroundColor: SURFACE.ink },
  page: {
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingBottom: 28,
    alignItems: 'center',
  },
  pageWeb: { paddingTop: TOP + 26, minHeight: '100lvh' } as object,
  head: { alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingBottom: 22 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 38,
    lineHeight: 48,
    color: INK_TEXT.primary,
    textAlign: 'center',
  },
  titleWide: { fontSize: 46, lineHeight: 58 },
  line: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 22,
    color: INK_TEXT.muted,
    textAlign: 'center',
    ...BALANCED,
  },
  lineWide: { fontSize: 18, lineHeight: 26 },
  chart: { width: '100%' },
  newsList: { width: '100%', maxWidth: 560, paddingBottom: 20 },
  news: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 60,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pressed: { opacity: 0.7 },
  newsWords: { flex: 1 },
  newsTitle: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 21,
    color: INK_TEXT.primary,
  },
  newsBody: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 19, color: INK_TEXT.muted },
  album: { marginTop: 18, height: 44, justifyContent: 'center', paddingHorizontal: 16 },
  albumText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    color: INK_TEXT.primary,
    textDecorationLine: 'underline',
    textUnderlineOffset: 3,
  } as object,
});
