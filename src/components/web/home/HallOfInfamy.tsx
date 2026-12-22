import { View, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Text } from '../../ui/Text';
import { COLORS, INK_TEXT, PAPER_TEXT } from '../../../constants/colors';
import { HeroImage } from '../../HeroImage';
import type { FearedVillain } from '../../../lib/db/heroes';

const CARD_W = 176;
const CARD_H = 234;

function FearedCard({
  villain,
  rank,
  onPress,
}: {
  villain: FearedVillain;
  rank: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) =>
        [c.card, (hovered || pressed) && (c.cardHover as object)] as object
      }
    >
      <HeroImage
        id={villain.id}
        name={villain.name}
        imageUrl={villain.image_url}
        portraitUrl={villain.portrait_url}
        contentFit="cover"
        contentPosition="top"
        style={c.art}
        transition={180}
      />
      <View style={c.overlay as object} />
      <Text style={c.rank as object}>{rank}</Text>
      <View style={c.bottom}>
        <Text style={c.name as object} numberOfLines={1}>
          {villain.name}
        </Text>
        <Text style={c.feared}>{villain.fearedBy} enemies</Text>
      </View>
    </Pressable>
  );
}

/** The villains the most heroes have for an enemy. Pick one to choose who faces them. */
export function HallOfInfamy({
  villains,
  bleed,
  onPick,
}: {
  villains: FearedVillain[];
  /** The page's side padding, for the rail to run past. */
  bleed: number;
  onPick: (villain: FearedVillain) => void;
}) {
  if (villains.length === 0) return null;
  return (
    <View>
      <Text role="heading" aria-level={2} style={[c.title, bleed > 16 && c.titleWide]}>
        Fight a villain
      </Text>
      <Text style={c.blurb}>The ones with the most enemies. You choose who faces them.</Text>
      <ScrollView
        style={{ marginHorizontal: -bleed, marginBottom: -28 }}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[c.row, { paddingHorizontal: bleed }]}
      >
        {villains.map((v, i) => (
          <FearedCard key={v.id} villain={v} rank={i + 1} onPress={() => onPick(v)} />
        ))}
      </ScrollView>
    </View>
  );
}

const c = StyleSheet.create({
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 30,
    color: PAPER_TEXT.primary,
  },
  titleWide: { fontSize: 30, lineHeight: 38 },
  blurb: {
    marginTop: 2,
    marginBottom: 12,
    fontFamily: 'Nunito_400Regular',
    fontSize: 15,
    lineHeight: 21,
    color: PAPER_TEXT.muted,
  },

  // paddingBottom carves headroom inside the scroller's clipped overflow so the
  // card drop-shadow isn't cut flat; the ScrollView's negative marginBottom
  // gives the space back to the layout.
  row: { flexDirection: 'row', gap: 16, paddingTop: 4, paddingBottom: 36 },
  card: {
    width: CARD_W,
    height: CARD_H,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: COLORS.navy,
    flexShrink: 0,
    cursor: 'pointer',
    transition: 'transform 200ms ease, box-shadow 200ms ease',
  } as object,
  cardHover: {
    transform: [{ translateY: -5 }],
    boxShadow: '0 18px 44px rgba(0,0,0,0.34)',
  } as object,
  // A little over size: some of the paintings have a thin white border.
  art: { ...StyleSheet.absoluteFill, transform: [{ scale: 1.08 }] },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage:
      'linear-gradient(to top, rgba(11,24,32,0.96) 0%, rgba(11,24,32,0.05) 52%, transparent 100%)',
  } as object,
  rank: {
    position: 'absolute',
    top: 4,
    left: 10,
    fontFamily: 'Flame-Regular',
    fontSize: 46,
    color: 'rgba(245,235,220,0.92)',
    textShadow: '0 2px 10px rgba(0,0,0,0.6)',
  } as object,
  bottom: { position: 'absolute', bottom: 11, left: 12, right: 12 },
  name: {
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 23, // ≥1.22× Flame floor
    color: COLORS.beige,
    textShadow: '0 1px 6px rgba(0,0,0,0.9)',
  } as object,
  feared: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: INK_TEXT.muted,
  },
});
