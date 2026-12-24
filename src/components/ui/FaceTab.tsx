// Somebody to pick, by their face, on the beige. Everybody stands with the top of their head
// out of the frame, and whoever is picked has their own light on behind them. The film page
// follows people with these, and the Arena finds them a fight.
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, INK_TEXT, PAPER_TEXT } from '../../constants/colors';
import { lightOf, lightsFor } from '../../lib/debate/light';
import { backOf, looksOf, stand, topOf, whole } from '../../lib/debate/stand';
import { groundOf } from '../../lib/profile/star';
import { faceUri } from '../film/faceUri';
import { boxStyle } from '../game/packet/GuessField';
import { HeroImage } from '../HeroImage';
import { wornOf } from '../versus/worn';
import { Text } from './Text';

const WEB = Platform.OS === 'web';
export const FACE_TAB = { wide: 104, narrow: 84 };
/** Room for the top of a head over its frame. */
export const FACE_OVER = 20;

export interface Pickable {
  id: string;
  name: string;
  image_url?: string | null;
  image_md_url?: string | null;
  portrait_url?: string | null;
}

export function Head({
  hero,
  w,
  on,
  dark = false,
}: {
  hero: Pickable;
  w: number;
  on: boolean;
  dark?: boolean;
}) {
  const looks = looksOf(hero.id);
  const x = looks === 'right' ? w * 0.8 : w * 0.2;
  const over = (w / FACE_TAB.wide) * FACE_OVER;
  const spot = stand(hero.id, {
    x,
    y: over + w * 0.42,
    size: Math.min(w * 0.46, (over + w * 0.42) / topOf(hero.id), (w * 0.8 - 1) / backOf(hero.id)),
    looks,
  });
  const down = whole(hero.id) ? 0 : over;
  const light = lightOf(groundOf(hero.id));
  const radius = w > 130 ? 24 : 20;
  return (
    <View style={{ width: w, height: w + over }}>
      <View
        style={[
          styles.frame,
          dark && styles.frameDark,
          { top: over, width: w, height: w, borderRadius: radius },
        ]}
      >
        {on ? (
          <LinearGradient
            colors={[light[2], light[1], light[3]]}
            locations={[0, 0.5, 1]}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        {spot ? null : (
          <HeroImage
            id={hero.id}
            name={hero.name}
            imageUrl={hero.image_url}
            portraitUrl={hero.portrait_url}
            imageMdUrl={hero.image_md_url}
            grid
            contentFit="cover"
            contentPosition="top"
            style={StyleSheet.absoluteFill}
          />
        )}
      </View>
      {spot ? (
        <View
          style={[
            styles.clip,
            {
              top: down,
              width: w,
              height: w + over - down,
              borderBottomLeftRadius: radius,
              borderBottomRightRadius: radius,
            },
            down > 0 && { borderTopLeftRadius: radius, borderTopRightRadius: radius },
          ]}
        >
          <Image
            source={{ uri: faceUri(hero.id, spot.w) }}
            style={[
              styles.at,
              boxStyle({ ...spot, y: spot.y - down }),
              spot.flip && styles.flip,
              WEB && spot.capped && wornOf({ cut: false, capped: true }),
            ]}
            contentFit="fill"
            accessible={false}
          />
        </View>
      ) : null}
    </View>
  );
}

/** Two of them, for a kind of fight rather than somebody in one. */
export function Heads({
  who,
  w,
  on,
  small = false,
}: {
  who: [string, string];
  w: number;
  on: boolean;
  /** The first of them is half the size of the other. */
  small?: boolean;
}) {
  const over = (w / FACE_TAB.wide) * FACE_OVER;
  const lights = lightsFor(groundOf(who[0]), groundOf(who[1]));
  const size = w * 0.34;
  return (
    <View style={{ width: w, height: w + over }}>
      <View
        style={[styles.frame, styles.halves, { top: over, width: w, height: w, borderRadius: 20 }]}
      >
        {on
          ? lights.map((light, i) => (
              <LinearGradient
                key={i}
                colors={[light[2], light[1], light[3]]}
                locations={[0, 0.5, 1]}
                style={styles.half}
              />
            ))
          : null}
      </View>
      <View style={[styles.clip, styles.round, { width: w, height: w + over }]}>
        {who.map((id, i) => {
          const head = small ? size * (i ? 1.14 : 0.6) : size;
          const spot = stand(id, {
            x: w * (small ? 0.42 : 0.5) + (i ? 1 : -1) * w * 0.035,
            y: over + w * (small && !i ? 0.6 : 0.46),
            size: head,
            looks: i ? 'left' : 'right',
          });
          return spot ? (
            <Image
              key={id}
              source={{ uri: faceUri(id, spot.w) }}
              style={[
                styles.at,
                boxStyle(spot),
                spot.flip && styles.flip,
                WEB && spot.capped && wornOf({ cut: false, capped: true }),
              ]}
              contentFit="fill"
              accessible={false}
            />
          ) : null;
        })}
      </View>
    </View>
  );
}

export function FaceTab({
  hero,
  pair,
  name,
  small,
  w,
  on,
  dark = false,
  label,
  onPick,
}: {
  /** Somebody, or two of them for a kind of fight. */
  hero?: Pickable;
  pair?: [string, string];
  name?: string;
  small?: boolean;
  w: number;
  on: boolean;
  /** On a stage, and not on the beige. */
  dark?: boolean;
  label: string;
  onPick: () => void;
}) {
  return (
    <Pressable
      role="tab"
      aria-selected={on}
      accessibilityLabel={label}
      onPress={onPick}
      style={({ pressed }) => [{ width: w }, WEB && styles.can, pressed && styles.pressed]}
    >
      {hero ? <Head hero={hero} w={w} on={on} dark={dark} /> : null}
      {pair ? <Heads who={pair} w={w} on={on} small={small} /> : null}
      <Text
        style={[styles.name, on && styles.nameOn, dark && (on ? styles.lightOn : styles.light)]}
        numberOfLines={2}
      >
        {name ?? hero?.name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: {
    position: 'absolute',
    left: 0,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: 'rgba(41,60,67,0.13)',
  },
  frameDark: { backgroundColor: 'rgba(245,235,220,0.1)' },
  clip: { position: 'absolute', top: 0, left: 0, overflow: 'hidden' },
  round: { borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  halves: { flexDirection: 'row' },
  half: { flex: 1 },
  at: { position: 'absolute' },
  flip: { transform: [{ scaleX: -1 }] },
  can: { cursor: 'pointer' } as object,
  pressed: { transform: [{ scale: 0.97 }] },
  name: {
    marginTop: 8,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: PAPER_TEXT.muted,
    textAlign: 'center',
  },
  nameOn: { fontFamily: 'Nunito_800ExtraBold', color: PAPER_TEXT.primary },
  light: { color: INK_TEXT.muted },
  lightOn: { color: COLORS.beige },
});
