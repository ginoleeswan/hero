// Everything under the first screen of a film, in the order people want to know it: what it is
// about and where to see it, who is in it, what it looks like, where it comes in its series,
// what people made of it, and the small print. Where to go from here is in Follow.
import { useEffect, useRef, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT, ORANGE_INK, PAPER_TEXT } from '../../constants/colors';
import type { TitleRecommendation, TitleReview, WatchProvider } from '../../lib/db/titles';
import type { Part } from '../../lib/film/people';
import { placesOf, saidOf, type Credit } from '../../lib/film/words';
import type { TitleExternalIds } from '../../lib/tmdb/extras';
import { Passing } from '../landing/Scrub';
import { Text } from '../ui/Text';
import { smaller } from './Opening';
import { PersonCard } from './PersonCard';

const WEB = Platform.OS === 'web';

/** The column everything keeps to, and how far in from the edge of the screen it is. */
export interface Column {
  width: number;
  edge: number;
  column: number;
  wide: boolean;
}

export function Section({
  title,
  c,
  first = false,
  children,
}: {
  title: string;
  c: Column;
  /** On its sheet, which has room of its own at the top. */
  first?: boolean;
  children: ReactNode;
}) {
  return (
    <View
      role="region"
      aria-label={title}
      style={[styles.section, c.wide && styles.sectionWide, first && styles.first]}
    >
      <Text
        role="heading"
        aria-level={2}
        style={[styles.heading, c.wide && styles.headingWide, { paddingHorizontal: c.edge }]}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

function Rail({ c, gap = 14, children }: { c: Column; gap?: number; children: ReactNode }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: c.edge, gap }}
    >
      {children}
    </ScrollView>
  );
}

/** The light that came off the poster, on the dark further down: every film has its own. */
export function Washes({ uri, wide }: { uri: string; wide: boolean }) {
  if (!WEB) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.washes]}>
      {(['-10%', '46%'] as const).map((top, i) => (
        <Image
          key={top}
          source={{ uri: smaller(uri) }}
          contentFit="cover"
          accessible={false}
          style={[
            styles.wash,
            { top, width: wide ? '64%' : '150%', opacity: wide ? 0.4 : 0.26 },
            i % 2 ? { left: '-22%' } : { right: '-22%' },
          ]}
        />
      ))}
    </View>
  );
}

export const over = ({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) => [
  WEB && styles.can,
  hovered && styles.over,
  pressed && styles.pressed,
];

/** What happens in it, big enough to read, and next to it where it can be seen. */
export function Story({
  overview,
  kind,
  providers,
  link,
  c,
}: {
  overview: string | null;
  kind: string | null;
  providers: WatchProvider[];
  link: string | null;
  c: Column;
}) {
  const groups = placesOf(providers);
  if (!overview && groups.length === 0) return null;
  const long = (overview?.length ?? 0) > 420;
  return (
    <View style={[styles.story, c.wide && styles.storyWide, { paddingHorizontal: c.edge }]}>
      {overview ? (
        <View style={styles.about}>
          <Text
            role="heading"
            aria-level={2}
            style={[styles.heading, c.wide && styles.headingWide]}
          >
            The story
          </Text>
          <Text style={[styles.overview, c.wide && !long && styles.overviewWide]}>{overview}</Text>
          {kind ? <Text style={styles.kind}>{kind}</Text> : null}
        </View>
      ) : null}
      {groups.length > 0 ? (
        <View style={c.wide ? styles.watchWide : null}>
          <Text
            role="heading"
            aria-level={2}
            style={[styles.heading, c.wide && styles.headingWide]}
          >
            Where to watch
          </Text>
          <View style={styles.groups}>
            {groups.map(({ label, providers: places }) => (
              <View key={label} style={styles.group}>
                <Text style={styles.groupLabel}>{label}</Text>
                <View style={styles.places}>
                  {places.map((p) => (
                    <Pressable
                      key={p.name}
                      role="link"
                      disabled={!link}
                      accessibilityLabel={`${label}: ${p.name}`}
                      onPress={() => link && Linking.openURL(link)}
                      style={(s) => [styles.place, ...over(s)]}
                    >
                      {p.logoUrl ? (
                        <Image source={{ uri: p.logoUrl }} style={StyleSheet.absoluteFill} contentFit="cover" /> // prettier-ignore
                      ) : (
                        <Text style={styles.placeName} numberOfLines={2}>
                          {p.name}
                        </Text>
                      )}
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}
            <Text style={styles.small}>In the United States, from JustWatch.</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const CARD = { wide: { w: 232, h: 310 }, narrow: { w: 168, h: 226 } };

/** Everybody in it, best known first, with whoever plays them, and then the rest of the cast. */
export function People({
  known,
  others,
  c,
  first,
  onMeet,
  children,
}: {
  known: Part[];
  others: Part[];
  c: Column;
  first?: boolean;
  onMeet: (id: string, name: string) => void;
  children?: ReactNode;
}) {
  const still = useReducedMotion();
  const { w, h } = CARD[c.wide ? 'wide' : 'narrow'];
  const all = [...known, ...others];
  if (all.length === 0) return null;
  const rail = (
    <Rail c={c}>
      {all.map((part, i) => {
        const { hero, actor } = part;
        const card = <PersonCard part={part} w={w} h={h} i={i} />;
        const label = [hero?.name ?? actor?.character, actor?.name].filter(Boolean).join(', played by '); // prettier-ignore
        return hero ? (
          <Pressable
            key={hero.id}
            role="link"
            accessibilityLabel={label}
            onPress={() => onMeet(hero.id, hero.name)}
            style={over}
          >
            {card}
          </Pressable>
        ) : (
          <View key={`${actor?.name}-${i}`} accessible accessibilityLabel={label}>
            {card}
          </View>
        );
      })}
    </Rail>
  );
  return (
    <Section title="Who’s in it" c={c} first={first}>
      {/* It is the page that they go by with, and not the row. */}
      {WEB ? (
        <Passing still={still} rest={1}>
          {rail}
        </Passing>
      ) : (
        rail
      )}
      {children ? (
        <View style={[styles.after, { paddingHorizontal: c.edge }]}>{children}</View>
      ) : null}
    </Section>
  );
}

/** The rest of the pictures. */
export function Strip({
  stills,
  c,
  onOpen,
}: {
  stills: string[];
  c: Column;
  onOpen: (uri: string) => void;
}) {
  if (stills.length === 0) return null;
  const w = c.wide ? 400 : Math.round(c.width * 0.66);
  return (
    <View role="region" aria-label="More pictures from it" style={styles.strip}>
      <Rail c={c}>
        {stills.map((uri, i) => (
          <Pressable
            key={uri}
            role="button"
            accessibilityLabel={`Picture ${i + 1} of ${stills.length}`}
            onPress={() => onOpen(uri)}
            style={(s) => [
              styles.still,
              { width: w, height: Math.round((w * 9) / 16) },
              ...over(s),
            ]}
          >
            <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
          </Pressable>
        ))}
      </Rail>
    </View>
  );
}

function Poster({ film, w, dim = false }: { film: TitleRecommendation; w: number; dim?: boolean }) {
  return (
    <View style={[styles.poster, { width: w, height: w * 1.5 }, dim && styles.dim]}>
      {film.posterUrl ? (
        <Image
          source={{ uri: film.posterUrl }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
        />
      ) : (
        <Text style={styles.noPoster}>{film.title}</Text>
      )}
    </View>
  );
}

const inOrder = (a: TitleRecommendation, b: TitleRecommendation) =>
  (a.year ?? 9999) - (b.year ?? 9999);

/** All of them in the order they came out, and where this one is. */
export function Series({
  name,
  film,
  others,
  c,
  first,
  onOpen,
}: {
  name: string;
  film: TitleRecommendation;
  others: TitleRecommendation[];
  c: Column;
  first?: boolean;
  onOpen: (id: string) => void;
}) {
  const rail = useRef<ScrollView>(null);
  const all = [film, ...others].sort(inOrder);
  const n = all.length;
  const w = c.wide
    ? Math.round(Math.min(256, Math.max(POSTER.wide, (c.column + 16) / n - 16)))
    : POSTER.narrow;
  const here = all.findIndex((f) => f.id === film.id);
  // Whatever came before it is off to the left, with an edge of the last one showing.
  const back = Math.max(0, here * (w + 16) - (here > 0 ? 44 : 0));
  useEffect(() => {
    rail.current?.scrollTo({ x: back, animated: false });
  }, [back]);
  if (others.length === 0) return null;
  return (
    <Section title={`${name}, in order`} c={c} first={first}>
      <ScrollView
        ref={rail}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: c.edge }}
      >
        {/* On from the last of them, in case there is another. */}
        {n * (w + 16) < c.column ? (
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(41,60,67,0.3)', 'rgba(41,60,67,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[
              styles.on,
              {
                left: c.edge + (n - 1) * (w + 16) + 9,
                top: w * 1.5 + 17,
                width: c.column - (n - 1) * (w + 16) - 9,
              },
            ]}
          />
        ) : null}
        {all.map((f, i) => (
          <Pressable
            key={f.id}
            role="link"
            disabled={i === here}
            accessibilityLabel={i === here ? `${f.title}, this one` : f.title}
            onPress={() => onOpen(f.id)}
            style={{ width: w + (i < all.length - 1 ? 16 : 0) }}
          >
            {(s) => (
              <>
                <View
                  style={[
                    { width: w },
                    ...over({ ...s, hovered: i !== here && 'hovered' in s && !!s.hovered }),
                  ]}
                >
                  <Poster film={f} w={w} />
                  {i === here ? <View style={styles.ring} /> : null}
                </View>
                <View style={styles.track}>
                  {i < all.length - 1 ? <View style={styles.line} /> : null}
                  <View style={[styles.stop, i === here && styles.stopHere]} />
                </View>
                <Text style={[styles.year, i === here && styles.yearHere]}>
                  {i === here ? 'This one' : i === here + 1 ? 'Next' : (f.year ?? 'To come')}
                </Text>
                <Text style={[styles.filmName, { width: w }]} numberOfLines={2}>
                  {f.title}
                </Text>
              </>
            )}
          </Pressable>
        ))}
      </ScrollView>
    </Section>
  );
}

/** What everybody gave it between them, and then what a few of them said. */
export function Reviews({
  score,
  votes,
  reviews,
  c,
  first,
}: {
  score: number | null;
  votes: number | null;
  reviews: TitleReview[];
  c: Column;
  first?: boolean;
}) {
  if (reviews.length === 0) return null;
  const w = Math.round(Math.min(c.width * 0.8, 400));
  return (
    <Section title="What people made of it" c={c} first={first}>
      <Rail c={c} gap={c.wide ? 56 : 32}>
        {score ? (
          <View
            accessible
            accessibilityLabel={`${score.toFixed(1)} out of 10`}
            style={styles.verdict}
          >
            <Text style={[styles.score, c.wide && styles.scoreWide]}>{score.toFixed(1)}</Text>
            <Text style={styles.by}>
              {votes ? `out of 10, from ${votes.toLocaleString('en-US')} people` : 'out of 10'}
            </Text>
          </View>
        ) : null}
        {reviews.map((r, i) => {
          const { said, rest } = saidOf(r.content);
          return (
            <View key={`${r.author}-${i}`} style={[styles.review, { width: w }]}>
              <Text style={styles.quote} numberOfLines={5}>
                {said}
              </Text>
              {rest ? (
                <Text style={styles.said} numberOfLines={4}>
                  {rest}
                </Text>
              ) : null}
              <View style={styles.reviewer}>
                <Text style={styles.by} numberOfLines={1}>
                  {r.author}
                  {r.rating != null ? `, ${r.rating}/10` : ''}
                </Text>
                {r.url ? (
                  <Pressable role="link" hitSlop={12} onPress={() => Linking.openURL(r.url!)}>
                    <Text style={styles.more}>Read all of it</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          );
        })}
      </Rail>
    </Section>
  );
}

export const POSTER = { wide: 176, narrow: 132 };

export function FilmTile({
  film,
  w,
  onOpen,
}: {
  film: TitleRecommendation;
  w: number;
  onOpen: (id: string) => void;
}) {
  return (
    <Pressable
      role="link"
      accessibilityLabel={film.title}
      onPress={() => onOpen(film.id)}
      style={(s) => [{ width: w }, ...over(s)]}
    >
      <Poster film={film} w={w} />
      <Text style={[styles.filmName, styles.apart]} numberOfLines={2}>
        {film.title}
      </Text>
      {film.year ? <Text style={styles.year}>{film.year}</Text> : null}
    </Pressable>
  );
}

type IconName = React.ComponentProps<typeof Ionicons>['name'];
export function linksOf(x: TitleExternalIds | null | undefined, tmdb: string | null) {
  const all: [label: string, icon: IconName, url: string | null | undefined | false][] = [
    ['IMDb', 'film-outline', x?.imdb && `https://www.imdb.com/title/${x.imdb}/`],
    ['TMDB', 'open-outline', tmdb],
    ['Website', 'globe-outline', x?.homepage],
    ['Instagram', 'logo-instagram', x?.instagram && `https://instagram.com/${x.instagram}`],
    ['X', 'logo-twitter', x?.twitter && `https://x.com/${x.twitter}`],
    ['Facebook', 'logo-facebook', x?.facebook && `https://facebook.com/${x.facebook}`],
  ];
  return all.flatMap(([label, icon, url]) => (url ? [{ label, icon, url }] : []));
}

/** The small print, set as it is at the foot of a poster. */
export function Billing({
  credits,
  links,
  c,
  children,
}: {
  credits: Credit[];
  links: { label: string; icon: IconName; url: string }[];
  c: Column;
  children?: ReactNode;
}) {
  if (credits.length === 0 && links.length === 0) return null;
  return (
    <View
      role="region"
      aria-label="Credits"
      style={[styles.billing, { paddingHorizontal: c.edge }]}
    >
      <LinearGradient
        colors={['rgba(245,235,220,0)', 'rgba(245,235,220,0.28)', 'rgba(245,235,220,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.rule}
      />
      <Text style={[styles.credits, c.wide && styles.creditsWide]}>
        {credits.map(({ label, names }, i) => (
          <Text key={label}>
            {i > 0 ? '   ' : ''}
            <Text style={styles.creditLabel}>{label.toUpperCase()} </Text>
            {names.join(', ').toUpperCase()}
          </Text>
        ))}
      </Text>
      <View style={styles.links}>
        {links.map((l) => (
          <Pressable
            key={l.label}
            role="link"
            accessibilityLabel={l.label}
            onPress={() => Linking.openURL(l.url)}
            style={(s) => [styles.link, ...over(s)]}
          >
            <Ionicons name={l.icon} size={16} color={COLORS.beige} />
            <Text style={styles.linkText}>{l.label}</Text>
          </Pressable>
        ))}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Apart from whatever is over it. The sheet has room of its own at the top. */
  section: { marginTop: 48 },
  sectionWide: { marginTop: 72 },
  first: { marginTop: 0 },
  heading: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 30,
    color: PAPER_TEXT.primary,
    marginBottom: 16,
  },
  headingWide: { fontSize: 30, lineHeight: 38, marginBottom: 22 },
  can: {
    cursor: 'pointer',
    transitionProperty: 'transform',
    transitionDuration: '200ms',
  } as object,
  over: { transform: [{ translateY: -4 }] },
  pressed: { transform: [{ scale: 0.98 }] },

  washes: { overflow: 'clip' } as object,
  wash: {
    position: 'absolute',
    height: 900,
    filter: 'blur(60px) saturate(1.6)',
    maskImage: 'radial-gradient(closest-side, #000, rgba(0,0,0,0.5) 46%, transparent 98%)',
  } as object,

  story: { gap: 44 },
  storyWide: { flexDirection: 'row', justifyContent: 'space-between', gap: 72 },
  about: { flexShrink: 1, maxWidth: 700 },
  overview: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 25,
    color: PAPER_TEXT.primary,
  },
  overviewWide: { fontSize: 18, lineHeight: 31 },
  kind: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, color: PAPER_TEXT.faint, marginTop: 16 },
  watchWide: { width: 340 },
  groups: { gap: 18 },
  group: { gap: 9 },
  groupLabel: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, color: PAPER_TEXT.muted },
  places: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  place: {
    width: 48,
    height: 48,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(41,60,67,0.12)',
  },
  placeName: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    color: PAPER_TEXT.primary,
    textAlign: 'center',
  },
  small: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: PAPER_TEXT.faint },

  by: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, lineHeight: 19, color: PAPER_TEXT.muted },
  after: { marginTop: 26, flexDirection: 'row' },

  strip: { marginTop: 28 },
  still: { borderRadius: 12, overflow: 'hidden', backgroundColor: '#14262f' },

  poster: {
    borderRadius: 12,
    borderCurve: 'continuous',
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: '#1b3440',
  },
  dim: { opacity: 0.6 },
  noPoster: {
    padding: 12,
    fontFamily: 'Flame-Regular',
    fontSize: 15,
    lineHeight: 19,
    color: COLORS.beige,
  },
  ring: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: COLORS.orange,
  },
  track: { height: 34, justifyContent: 'center' },
  line: {
    position: 'absolute',
    left: 5,
    right: -5,
    height: 1,
    backgroundColor: 'rgba(41,60,67,0.3)',
  },
  on: { position: 'absolute', height: 1 },
  stop: { width: 9, height: 9, borderRadius: 999, backgroundColor: '#8b9292' },
  stopHere: { backgroundColor: COLORS.orange, transform: [{ scale: 1.35 }] },
  year: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 18, color: PAPER_TEXT.muted },
  yearHere: { color: ORANGE_INK },
  filmName: {
    fontFamily: 'Flame-Regular',
    fontSize: 15,
    lineHeight: 19,
    color: PAPER_TEXT.primary,
  },
  apart: { marginTop: 10 },

  verdict: { width: 172, justifyContent: 'flex-start' },
  score: { fontFamily: 'Flame-Regular', fontSize: 72, lineHeight: 84, color: ORANGE_INK },
  scoreWide: { fontSize: 104, lineHeight: 118 },
  review: { gap: 12, paddingTop: 8 },
  quote: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 30, color: PAPER_TEXT.primary },
  said: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 14.5,
    lineHeight: 23,
    color: PAPER_TEXT.muted,
  },
  reviewer: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 4 },
  more: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13.5, color: ORANGE_INK },

  billing: { alignItems: 'center', paddingTop: 72, paddingBottom: 56, gap: 26 },
  rule: { height: 1, width: '100%', maxWidth: 560, marginBottom: 14 },
  credits: {
    maxWidth: 820,
    fontFamily: 'FlameSans-Regular',
    fontSize: 13,
    lineHeight: 23,
    letterSpacing: 0.6,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
  creditsWide: { fontSize: 15, lineHeight: 27 },
  creditLabel: { fontSize: 10, letterSpacing: 0.8, color: INK_TEXT.faint },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: 'rgba(245,235,220,0.1)',
  },
  linkText: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, color: COLORS.beige },
});
