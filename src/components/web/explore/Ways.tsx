// The ways in. Each world is a door with somebody from it in front, lit in their own colour.
// Under those are the kinds there are, whichever world they are from.
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { publisherBySlug, type PublisherBrand } from '../../../constants/publishers';
import { iconFor } from '../../../lib/cover/cover';
import { lightOf } from '../../../lib/debate/light';
import { atSide, looksOf, stand } from '../../../lib/debate/stand';
import type { CategorySlug } from '../../../lib/db/heroes';
import { KIND_FACES, WORLDS } from '../../../lib/home/ways';
import { groundOf } from '../../../lib/profile/star';
import { prefetchCategory, prefetchUniverse } from '../../../lib/query/prefetchBrowse';
import { over } from '../../film/Sections';
import { boxStyle } from '../../game/packet/GuessField';
import { BROWSE_PODS } from '../../home/CategoryPodGrid';
import { sized } from '../../landing/cutout';
import { INK, ink, lamp } from '../../landing/light';
import { BrandLogoView } from '../../PublisherBadge';
import { Text } from '../../ui/Text';
import { Rail, Section, type Column } from '../character/parts';
import { IconHead } from './IconHead';

const DOOR = { wide: { w: 236, h: 296 }, narrow: { w: 164, h: 212 } };

function Mark({ brand, w }: { brand: PublisherBrand; w: number }) {
  if (!brand.logo || !brand.badgeSize) {
    return <Text style={[styles.wordmark, w < 200 && styles.wordmarkSmall]}>{brand.name}</Text>;
  }
  // They all come to about as much ink as each other, whatever shape they are.
  const aspect = brand.badgeSize.width / brand.badgeSize.height;
  const h = Math.min(w * 0.3, Math.sqrt((w * w * 0.1) / aspect));
  return <BrandLogoView logo={brand.logo} width={h * aspect} height={h} tint={brand.logoTint} />;
}

function Door({
  brand,
  who,
  size: { w, h },
  onPress,
}: {
  brand: PublisherBrand;
  who: string;
  size: { w: number; h: number };
  onPress: () => void;
}) {
  const looks = looksOf(who);
  const at = useMemo(() => {
    const spot = stand(who, { x: looks === 'right' ? w * 0.84 : w * 0.16, y: h * 0.4, size: w * 0.5, looks }); // prettier-ignore
    return spot?.cut ? atSide(spot, w, looks) : spot;
  }, [who, looks, w, h]);
  return (
    <Pressable
      role="link"
      accessibilityLabel={`Everybody from ${brand.name}`}
      onPressIn={() => prefetchUniverse(brand.slug)}
      onPress={onPress}
      style={(s) => [styles.door, { width: w, height: h }, ...over(s)]}
    >
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundImage: lamp(`50% ${h * 0.36}px`, `${w * 0.95}px ${h * 0.7}px`, lightOf(groundOf(who))) } as object,
        ]}
      />
      {at ? (
        <Image
          source={{ uri: sized(who, at.w) }}
          style={[styles.at, boxStyle(at), at.flip && styles.flip]}
          contentFit="fill"
          accessible={false}
        />
      ) : null}
      <View style={[StyleSheet.absoluteFill, styles.shade]} />
      <View style={styles.mark}>
        <Mark brand={brand} w={w} />
      </View>
    </Pressable>
  ); // prettier-ignore
}

export function Ways({ c, onGo }: { c: Column; onGo: (path: string) => void }) {
  const size = DOOR[c.wide ? 'wide' : 'narrow'];
  const across = c.width >= 1000 ? 4 : c.width >= 640 ? 3 : 2;
  return (
    <Section first title="Pick a world" c={c}>
      <Rail c={c} gap={c.wide ? 18 : 12}>
        {WORLDS.map(({ slug, who }) => {
          const brand = publisherBySlug(slug);
          return brand ? (
            <Door
              key={slug}
              brand={brand}
              who={who}
              size={size}
              onPress={() => onGo(`/universe/${slug}`)}
            />
          ) : null;
        })}
      </Rail>
      <View style={[styles.kinds, { paddingHorizontal: c.edge }]}>
        {BROWSE_PODS.map(({ slug, label }) => (
          <Pressable
            key={slug}
            role="link"
            onPressIn={() => prefetchCategory(slug as CategorySlug)}
            onPress={() => onGo(`/category/${slug}`)}
            style={(s) => [styles.kind, { width: `${100 / across}%` }, ...over(s)]}
          >
            <IconHead
              id={KIND_FACES[slug] ?? ''}
              icon={iconFor(KIND_FACES[slug] ?? '')}
              size={c.wide ? 60 : 50}
            />
            <Text style={[styles.label, c.wide && styles.labelWide]} numberOfLines={2}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  door: { borderRadius: 20, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: INK },
  at: { position: 'absolute' },
  flip: { transform: [{ scaleX: -1 }] },
  shade: {
    backgroundImage: `linear-gradient(to bottom, ${ink(0)} 48%, ${ink(0.72)} 74%, ${ink(0.94)})`,
  } as object,
  mark: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '30%', alignItems: 'center', justifyContent: 'center' },
  wordmark: { fontFamily: 'Flame-Regular', fontSize: 30, lineHeight: 38, color: COLORS.beige },
  wordmarkSmall: { fontSize: 23, lineHeight: 29 },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 26, rowGap: 12 },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingRight: 8 },
  label: {
    flex: 1,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 23,
    color: PAPER_TEXT.primary,
  },
  labelWide: { fontSize: 23, lineHeight: 29 },
}); // prettier-ignore
