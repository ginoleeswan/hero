// Where to go from here. Nobody who likes this film goes looking for a list: they want more of
// somebody in it. So you pick who, and it is everything else that they are in, and at the end
// of that is all there is to know about them. Films like this one are the last of the choices.
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../constants/colors';
import type { TitleHero, TitleRecommendation } from '../../lib/db/titles';
import { lightOf } from '../../lib/debate/light';
import { looksOf, stand } from '../../lib/debate/stand';
import { groundOf } from '../../lib/profile/star';
import { useTitlesWith } from '../../lib/query/titleQueries';
import { boxStyle } from '../game/packet/GuessField';
import { HeroImage } from '../HeroImage';
import { Text } from '../ui/Text';
import { faceUri } from './faceUri';
import { FilmTile, POSTER, Section, over, type Column } from './Sections';

const WEB = Platform.OS === 'web';
/** How many of theirs there are before you may as well see all of them. */
const MOST = 14;
const LIKE = 'like';
const FADE = {
  animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
  animationDuration: 320,
  animationTimingFunction: 'ease-out',
} as object;

const TAB = { wide: 104, narrow: 84 };
/** Room for the top of a head over its frame. */
const OVER = 20;

function Head({ hero, w, on }: { hero: TitleHero; w: number; on: boolean }) {
  const looks = looksOf(hero.id);
  const x = looks === 'right' ? w * 0.8 : w * 0.2;
  const spot = stand(hero.id, { x, y: OVER + w * 0.42, size: w * 0.46, looks });
  const light = lightOf(groundOf(hero.id));
  return (
    <View style={{ width: w, height: w + OVER }}>
      <View style={[styles.frame, { top: OVER, width: w, height: w }]}>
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
            style={[StyleSheet.absoluteFill, !on && styles.off]}
          />
        )}
      </View>
      {spot ? (
        <View style={[styles.clip, { width: w, height: w + OVER }]}>
          <Image
            source={{ uri: faceUri(hero.id, spot.w) }}
            style={[styles.at, boxStyle(spot), spot.flip && styles.flip, !on && styles.off]}
            contentFit="fill"
            accessible={false}
          />
        </View>
      ) : null}
    </View>
  );
}

export function Follow({
  film,
  leads,
  like,
  seen,
  c,
  onOpen,
  onMeet,
}: {
  film: TitleRecommendation;
  /** Whoever is worth following out of it, best known first. */
  leads: TitleHero[];
  like: TitleRecommendation[];
  /** Films that are on the page already. */
  seen: string[];
  c: Column;
  onOpen: (id: string) => void;
  onMeet: (id: string, name: string) => void;
}) {
  const still = useReducedMotion();
  const [picked, setPicked] = useState(leads[0]?.id ?? LIKE);
  const lead = leads.find((h) => h.id === picked);
  const { data } = useTitlesWith(lead?.id);
  if (leads.length === 0 && like.length === 0) return null;

  const others = data?.filter((f) => f.id !== film.id);
  const unseen = others?.filter((f) => !seen.includes(f.id));
  // One that is further up the page is still one that they are in.
  const theirs = unseen?.length ? unseen : others;
  const films = lead ? theirs?.slice(0, MOST) : like;
  const tab = TAB[c.wide ? 'wide' : 'narrow'];
  const w = POSTER[c.wide ? 'wide' : 'narrow'];
  const title = lead ? `More with ${lead.name}` : 'More like this';

  return (
    <Section title={title} c={c}>
      {leads.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          role="tablist"
          contentContainerStyle={{ paddingHorizontal: c.edge, gap: 10 }}
        >
          {leads.map((hero) => {
            const on = hero.id === picked;
            return (
              <Pressable
                key={hero.id}
                role="tab"
                aria-selected={on}
                accessibilityLabel={`More with ${hero.name}`}
                onPress={() => setPicked(hero.id)}
                style={({ pressed }) => [
                  { width: tab },
                  WEB && styles.can,
                  pressed && styles.pressed,
                ]}
              >
                <Head hero={hero} w={tab} on={on} />
                <Text style={[styles.name, on && styles.nameOn]} numberOfLines={2}>
                  {hero.name}
                </Text>
              </Pressable>
            );
          })}
          {like.length > 0 ? (
            <Pressable
              role="tab"
              aria-selected={!lead}
              accessibilityLabel="More like this"
              onPress={() => setPicked(LIKE)}
              style={({ pressed }) => [
                { width: tab, paddingTop: OVER },
                WEB && styles.can,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.like, { width: tab, height: tab }]}>
                {film.posterUrl ? (
                  <Image
                    source={{ uri: film.posterUrl }}
                    style={[StyleSheet.absoluteFill, lead && styles.off]}
                    contentFit="cover"
                    contentPosition="top"
                    accessible={false}
                  />
                ) : null}
              </View>
              <Text style={[styles.name, !lead && styles.nameOn]} numberOfLines={1}>
                Like this
              </Text>
            </Pressable>
          ) : null}
        </ScrollView>
      ) : null}

      <Animated.View key={films ? picked : 'waiting'} style={[styles.films, still ? null : FADE]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: c.edge, gap: 16 }}
        >
          {films
            ? films.map((f) => <FilmTile key={f.id} film={f} w={w} onOpen={onOpen} />)
            : // As big as they are going to be, so that nothing moves when they come.
              [0, 1, 2, 3, 4, 5, 6].map((i) => (
                <View key={i} style={{ height: w * 1.5 + 66 }}>
                  <View style={[styles.waiting, { width: w, height: w * 1.5 }]} />
                </View>
              ))}
          {lead && films ? (
            <Pressable
              role="link"
              accessibilityLabel={`Everything about ${lead.name}`}
              onPress={() => onMeet(lead.id, lead.name)}
              style={(s) => [styles.all, { width: w, height: w * 1.5 }, ...over(s)]}
            >
              <Text style={styles.allText}>
                {films.length === 0
                  ? `This is the only one we have with ${lead.name}`
                  : `Everything about ${lead.name}`}
              </Text>
              <Text style={styles.go}>{films.length === 0 ? 'Meet them' : 'Go'}</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </Animated.View>
    </Section>
  );
}

const styles = StyleSheet.create({
  frame: {
    position: 'absolute',
    left: 0,
    borderRadius: 20,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: 'rgba(245,235,220,0.08)',
  },
  clip: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  at: { position: 'absolute' },
  flip: { transform: [{ scaleX: -1 }] },
  off: {
    opacity: 0.62,
    ...Platform.select({
      web: { transitionProperty: 'opacity', transitionDuration: '200ms' } as object,
      default: {},
    }),
  } as object,
  name: {
    marginTop: 8,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
  can: { cursor: 'pointer' } as object,
  pressed: { transform: [{ scale: 0.97 }] },
  nameOn: { color: COLORS.beige },
  like: {
    borderRadius: 20,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: 'rgba(245,235,220,0.08)',
  },
  films: { paddingTop: WEB ? 26 : 22 },
  waiting: { borderRadius: 12, backgroundColor: 'rgba(245,235,220,0.07)' },
  all: {
    borderRadius: 12,
    padding: 16,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(245,235,220,0.1)',
  },
  allText: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 23, color: COLORS.beige },
  go: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13.5, color: COLORS.orange },
});
