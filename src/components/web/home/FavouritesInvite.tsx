import { View, StyleSheet, Pressable } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text } from '../../ui/Text';
import { COLORS, ELEVATION, EYEBROW_ON_PAPER, PAPER_TEXT } from '../../../constants/colors';

// ── Favourites invite ─────────────────────────────────────────────────────────
// Renders where "Your Favourites" would sit when the shelf is empty — the slot
// becomes an invitation (the page's best ad for having an account) instead of
// silently disappearing.
export function FavouritesInvite({
  gutter,
  isAuthed,
  onCta,
}: {
  gutter: number;
  isAuthed: boolean;
  onCta: () => void;
}) {
  return (
    <View style={[fi.section, { paddingHorizontal: gutter }] as object}>
      {/* One contained paper card — copy + CTA beside a fanned hand of
          face-down collection cards, so the slot reads as a designed object
          rather than loose furniture on the canvas. */}
      <View style={fi.card as object}>
        <View style={fi.copy}>
          <Text style={fi.label as object}>For You</Text>
          <Text style={fi.title as object}>Start Your Collection</Text>
          <Text style={fi.sub as object}>
            {isAuthed
              ? 'Tap the heart on any character and the legends you’d defend line up here.'
              : 'Create a free account and keep the legends you’d defend in one place — favourites, votes and your own corner of the multiverse.'}
          </Text>
          <Pressable
            onPress={onCta}
            accessibilityRole="button"
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
              [fi.cta, hovered && (fi.ctaHover as object)] as object
            }
          >
            <Text style={fi.ctaText}>
              {isAuthed ? 'Find your first favourite' : 'Sign up free'}
            </Text>
          </Pressable>
        </View>
        <View style={fi.fan as object}>
          {[
            { deg: '-10deg', y: 6 },
            { deg: '-1deg', y: -6 },
            { deg: '9deg', y: 8 },
          ].map((t, i) => (
            <View
              key={i}
              style={
                [
                  fi.ghost,
                  i > 0 && (fi.ghostOverlap as object),
                  { transform: [{ rotate: t.deg }, { translateY: t.y }] },
                ] as object
              }
            >
              <MaterialCommunityIcons name="heart-outline" size={26} color="rgba(41,60,67,0.28)" />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const fi = StyleSheet.create({
  section: { marginBottom: 52 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 28,
    backgroundColor: '#fffdf9',
    borderWidth: 1,
    borderColor: 'rgba(41,60,67,0.12)',
    borderRadius: 20,
    paddingVertical: 32,
    paddingHorizontal: 34,
    boxShadow: ELEVATION.rest,
  } as object,
  // flexBasis, not minWidth: both make the copy want 300px so it wraps off the
  // fanned hand when there isn't room beside it, but minWidth is also a floor —
  // once wrapped it refused to shrink below 300 inside a 288px phone gutter and
  // pushed the document sideways. Basis sets the preference, minWidth:0 lets it
  // shrink the rest of the way.
  copy: { flex: 1, flexBasis: 300, minWidth: 0 },
  label: { ...EYEBROW_ON_PAPER, marginBottom: 6 } as object,
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 36,
    color: COLORS.navy,
    lineHeight: 40,
    marginBottom: 8,
  },
  sub: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 14,
    lineHeight: 21,
    color: PAPER_TEXT.faint,
    maxWidth: 520,
    marginBottom: 22,
  } as object,
  // The fanned hand — three face-down cards waiting to be dealt.
  fan: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  } as object,
  ghost: {
    width: 96,
    height: 132,
    borderRadius: 14,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(41,60,67,0.25)',
    backgroundColor: 'rgba(41,60,67,0.03)',
    alignItems: 'center',
    justifyContent: 'center',
  } as object,
  ghostOverlap: { marginLeft: -34 } as object,
  cta: {
    backgroundColor: COLORS.orange,
    paddingHorizontal: 26,
    paddingVertical: 13,
    borderRadius: 26,
    alignSelf: 'flex-start',
    cursor: 'pointer',
    transition: 'opacity 150ms ease',
  } as object,
  ctaHover: { opacity: 0.85 } as object,
  ctaText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    color: '#fff',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
