// The rivalry that opens the Arena chapter of the home feed, big: the two of them,
// then what to do about it. The web one is the same card.
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { COLORS, SURFACE } from '../../constants/colors';
import { CONTENT_MAX_WIDTH, isTabletWidth, sectionGutter } from '../../constants/layout';
import type { Rivalry } from '../../lib/db/heroes';
import { FaceOff } from '../debate/FaceOff';
import { PressScale } from '../ui/PressScale';
import { Text } from '../ui/Text';

export function FeaturedRivalry({
  rivalry,
  onOpen,
}: {
  rivalry: Rivalry;
  onOpen: (path: string) => void;
}) {
  const { a, b } = rivalry;
  const { width } = useWindowDimensions();
  const wide = isTabletWidth(width);
  return (
    <View style={[s.wrap, { paddingHorizontal: sectionGutter(width) }]}>
      <PressScale
        style={[s.card, wide && s.cardWide]}
        scale={0.97}
        onPress={() => onOpen(`/compare/${a.id}/${b.id}`)}
      >
        <View style={wide ? s.pictureWide : s.picture}>
          <FaceOff a={a} b={b} height={wide ? 340 : 268} vs={wide ? 112 : 88} />
        </View>
        <View style={[s.words, wide && s.wordsWide]}>
          <Text style={[s.title, wide && s.titleWide]}>
            {a.name} or {b.name}?
          </Text>
          <View style={s.cta}>
            <Text style={s.ctaText}>Settle it</Text>
          </View>
        </View>
      </PressScale>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { paddingTop: 4, paddingBottom: 8 },
  card: {
    overflow: 'hidden',
    borderRadius: 24,
    borderCurve: 'continuous',
    backgroundColor: SURFACE.ink,
  },
  // Capped, and on the same left edge as the rest of the feed.
  cardWide: { maxWidth: CONTENT_MAX_WIDTH, flexDirection: 'row', alignItems: 'center' },
  picture: { width: '100%' },
  pictureWide: { width: '54%' },
  words: { alignItems: 'center', gap: 14, padding: 20, paddingBottom: 24 },
  wordsWide: { flex: 1, alignItems: 'flex-start', paddingHorizontal: 32 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: COLORS.beige,
    textAlign: 'center',
  },
  titleWide: { textAlign: 'left' },
  cta: {
    borderRadius: 24,
    paddingHorizontal: 28,
    paddingVertical: 13,
    backgroundColor: COLORS.orange,
  },
  ctaText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: SURFACE.ink },
});
