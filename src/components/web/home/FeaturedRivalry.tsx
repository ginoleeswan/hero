// The rivalry that opens the Arena chapter of the home page, big: the two of them
// on the left, and what to do about it on the right. The rail below has the rest.
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import {
  COLORS,
  ELEVATION,
  HOVER_TRANSITION,
  INK_TEXT,
  SURFACE,
  pageGutter,
} from '../../../constants/colors';
import type { Rivalry } from '../../../lib/db/heroes';
import { FaceOff } from '../../debate/FaceOff';
import { Text } from '../../ui/Text';

export function FeaturedRivalry({ rivalry }: { rivalry: Rivalry }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 760;
  const { a, b, crossUniverse } = rivalry;

  return (
    <View style={[s.wrap, { paddingHorizontal: pageGutter(width) }]}>
      <Pressable
        role="link"
        accessibilityLabel={`${a.name} vs ${b.name}`}
        onPress={() => router.push(`/compare/${a.id}/${b.id}` as Parameters<typeof router.push>[0])}
        style={({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) =>
          [s.card, wide && s.cardWide, (hovered || pressed) && s.cardOver] as object
        }
      >
        <View style={wide ? s.pictureWide : s.picture}>
          <FaceOff a={a} b={b} height={wide ? 400 : 268} vs={wide ? 128 : 88} />
        </View>
        <View style={[s.words, wide && s.wordsWide]}>
          <Text style={[s.title, wide && s.titleWide]}>
            {a.name} or {b.name}?
          </Text>
          <Text style={s.blurb}>
            {crossUniverse
              ? 'They have never met. Say who wins.'
              : 'This one never gets settled. Pick a side.'}
          </Text>
          <View style={s.cta}>
            <Text style={s.ctaText}>Settle it</Text>
          </View>
        </View>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { marginBottom: 52 },
  card: {
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: SURFACE.ink,
    cursor: 'pointer',
    transition: HOVER_TRANSITION,
  } as object,
  cardWide: { flexDirection: 'row', alignItems: 'center' },
  cardOver: { transform: [{ translateY: -4 }], boxShadow: ELEVATION.lifted } as object,
  picture: { width: '100%' },
  pictureWide: { width: '52%' },
  words: { alignItems: 'center', gap: 12, padding: 20, paddingBottom: 24 },
  wordsWide: { flex: 1, alignItems: 'flex-start', gap: 16, paddingHorizontal: 48 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: COLORS.beige,
    textAlign: 'center',
  },
  titleWide: { fontSize: 38, lineHeight: 48, textAlign: 'left' },
  blurb: { fontFamily: 'Nunito_400Regular', fontSize: 15, lineHeight: 24, color: INK_TEXT.muted },
  cta: {
    marginTop: 4,
    borderRadius: 24,
    paddingHorizontal: 28,
    paddingVertical: 13,
    backgroundColor: COLORS.orange,
  },
  ctaText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: SURFACE.ink },
});
