// Somebody in a film, standing in their own light with the top of their head out of the
// frame, and whoever plays them in the corner. Everybody's head is the same size. Anybody we
// have not cut out is in their painting instead, and anybody without a page is the actor.
import { Platform, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, INK_TEXT } from '../../constants/colors';
import { lightOf } from '../../lib/debate/light';
import { looksOf, stand, whole } from '../../lib/debate/stand';
import type { Part } from '../../lib/film/people';
import { isHeld } from '../../lib/landing/frame';
import { groundOf } from '../../lib/profile/star';
import { boxStyle } from '../game/packet/GuessField';
import { HeroImage } from '../HeroImage';
import { Framed } from '../landing/Framed';
import { Move } from '../landing/Scrub';
import { ink, lamp } from '../landing/light';
import { Text } from '../ui/Text';
import { faceUri } from './faceUri';

const WEB = Platform.OS === 'web';
/** How far out of the top of the frame there is room for a head. */
export const OVER = 34;
const ROUND = 20;

/** Up out of their own frame, one after another, as you get to them. */
function Standing({ id, w, h, i }: { id: string; w: number; h: number; i: number }) {
  const looks = looksOf(id);
  const head = w * 0.37;
  // Facing into the frame, with the back of them against the side of it.
  const x = looks === 'right' ? w * 0.76 : w * 0.24;
  const spot = stand(id, { x, y: OVER + h * 0.34, size: head, looks });
  if (!spot) return null;
  // Where the painting stopped is no good up over the frame, so they are only seen in it.
  const down = whole(id) ? 0 : OVER;
  const body = (
    <Image
      source={{ uri: faceUri(id, spot.w) }}
      style={[styles.at, boxStyle({ ...spot, y: spot.y - down }), spot.flip && styles.flip]}
      contentFit="fill"
      accessible={false}
    />
  );
  return (
    <View
      pointerEvents="none"
      style={[
        styles.clip,
        { top: down, width: w, height: h + OVER - down },
        down > 0 && styles.within,
      ]}
    >
      {WEB && i < 8 ? (
        <Move
          style={StyleSheet.absoluteFill}
          keys={[
            [0.02 + i * 0.016, { y: h * 0.62 }, 'cubic-bezier(0.2, 0.8, 0.3, 1)'],
            [0.3 + i * 0.016, { y: 0 }],
          ]}
        >
          {body}
        </Move>
      ) : (
        body
      )}
    </View>
  );
}

/** On the web it has to be in something that is passing by. */
export function PersonCard({ part, w, h, i }: { part: Part; w: number; h: number; i: number }) {
  const { hero, actor } = part;
  const name = hero?.name ?? actor?.character?.replace(/\s*\(.*\)$/, '') ?? actor?.name ?? '';
  const by = actor && actor.name !== name ? actor.name : null;
  const standing = hero && !isHeld(hero.id) && stand(hero.id, { x: 0, y: 0, size: 10, looks: 'left' }); // prettier-ignore
  const light = standing ? lightOf(groundOf(hero.id)) : null;
  return (
    <View style={{ width: w, paddingTop: OVER }}>
      <View style={[styles.frame, { width: w, height: h }]}>
        {light && WEB ? (
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundImage: lamp('50% 42%', `${w * 0.95}px ${h * 0.86}px`, light) } as object,
            ]}
          />
        ) : light ? (
          <LinearGradient
            colors={[light[2], light[1], light[3]]}
            locations={[0, 0.42, 1]}
            style={StyleSheet.absoluteFill}
          />
        ) : hero && WEB ? (
          <Framed
            who={{ id: hero.id, name: hero.name, art: hero.portrait_url ?? hero.image_url }}
            w={w}
            h={h}
            round={0}
          />
        ) : hero ? (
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
        ) : actor?.profile_url ? (
          <Image
            source={{ uri: actor.profile_url }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition="top"
            accessible={false}
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.nobody]}>
            <Ionicons name="person" size={44} color={INK_TEXT.faint} />
          </View>
        )}
      </View>
      {standing ? <Standing id={hero.id} w={w} h={h} i={i} /> : null}
      <LinearGradient
        pointerEvents="none"
        colors={[ink(0), ink(0.55), ink(0.96)]}
        locations={[0, 0.5, 1]}
        style={[styles.shade, { top: OVER + h * 0.5, width: w, height: h * 0.5 }]}
      />
      <View
        pointerEvents="none"
        style={[styles.words, w < 200 && styles.stacked, { top: OVER, width: w, height: h }]}
      >
        {hero && actor?.profile_url ? (
          <Image
            source={{ uri: actor.profile_url }}
            style={styles.actor}
            contentFit="cover"
            contentPosition="top"
            accessible={false}
          />
        ) : null}
        <View style={w < 200 ? null : styles.names}>
          <Text style={styles.name} numberOfLines={2}>
            {name}
          </Text>
          {by ? (
            <Text style={styles.by} numberOfLines={1}>
              {by}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderRadius: ROUND,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: '#12262f',
  },
  at: { position: 'absolute' },
  clip: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
    borderBottomLeftRadius: ROUND,
    borderBottomRightRadius: ROUND,
  },
  within: { borderTopLeftRadius: ROUND, borderTopRightRadius: ROUND },
  flip: { transform: [{ scaleX: -1 }] },
  nobody: { alignItems: 'center', justifyContent: 'center' },
  shade: {
    position: 'absolute',
    left: 0,
    borderBottomLeftRadius: ROUND,
    borderBottomRightRadius: ROUND,
  },
  words: {
    position: 'absolute',
    left: 0,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 9,
  },
  /** There is not the room for both next to each other. */
  stacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
    gap: 7,
    padding: 12,
  },
  actor: {
    width: 38,
    height: 38,
    borderRadius: 999,
    boxShadow: '0 0 0 2px rgba(245,235,220,0.9)',
  },
  names: { flex: 1, minWidth: 0 },
  name: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 22, color: COLORS.beige },
  by: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 18, color: INK_TEXT.muted },
});
