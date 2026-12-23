// What they have been in. The best of them goes right across, with nothing round it, and the
// rest are one row of posters. Superman has seventy-seven, so all of them is something you ask for.
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { bestKnown, decadesOf, leadTitle, shelvesOf } from '../../../lib/character/page';
import type { HeroPortrayals } from '../../../lib/db/people';
import type { HeroTitleCard, MediaType } from '../../../lib/db/titles';
import { TrailerPlayer, playTrailer } from '../../film/FilmTrailer';
import { over } from '../../film/Sections';
import { CallButton } from '../../landing/CallButton';
import { INK, ink } from '../../landing/light';
import { Move, Passing } from '../../landing/Scrub';
import { PAPER_SHEET_RADIUS } from '../../ui/PaperSheet';
import { Text } from '../../ui/Text';
import { Choices, More, Rail, Section, type Column } from './parts';
import type { CharacterPageModel } from './types';

const POSTER = { wide: 164, narrow: 122 };
/** Of a shelf, before you may as well ask for all of it. */
const MOST = 14;
/** People who have played them, before all of them. */
const PLAYED = { wide: 8, narrow: 4 };

function Poster({
  title,
  w,
  onOpen,
}: {
  title: HeroTitleCard;
  w: number;
  onOpen: (id: string) => void;
}) {
  return (
    <Pressable
      role="link"
      accessibilityLabel={[title.title, title.year].filter(Boolean).join(', ')}
      onPress={() => onOpen(title.id)}
      style={(s) => [{ width: w }, ...over(s)]}
    >
      <View style={[styles.poster, { width: w, height: w * 1.5 }]}>
        {title.posterUrl ? (
          <Image
            source={{ uri: title.posterUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            accessible={false}
          />
        ) : (
          <Text style={styles.noPoster} numberOfLines={4}>
            {title.title}
          </Text>
        )}
      </View>
      <Text style={styles.name} numberOfLines={2}>
        {title.title}
      </Text>
      <View style={styles.meta}>
        {title.year ? <Text style={styles.year}>{title.year}</Text> : null}
        {title.voteAverage ? (
          <Text style={styles.year}>
            <Text style={styles.star}>★</Text> {title.voteAverage.toFixed(1)}
          </Text>
        ) : null}
        {title.trailerKey ? (
          <Ionicons
            name="play"
            size={12}
            color={INK_TEXT.muted}
            accessibilityLabel="Has a trailer"
          />
        ) : null}
      </View>
    </Pressable>
  );
}

function PlayedBy({ portrayals, c }: { portrayals: HeroPortrayals; c: Column }) {
  const [all, setAll] = useState(false);
  const groups = (
    [
      ['Played by', portrayals.performers],
      ['Voiced by', portrayals.voiceActors],
    ] as [string, string[]][]
  )
    .map(([label, names]) => ({ label, names: [...new Set(names)] }))
    .filter((g) => g.names.length > 0);
  if (groups.length === 0) return null;
  const few = PLAYED[c.wide ? 'wide' : 'narrow'];
  const total = groups.reduce((n, g) => n + g.names.length, 0);
  const more = groups.some((g) => g.names.length > few);
  return (
    <View style={[styles.played, c.wide && styles.playedWide, { paddingHorizontal: c.edge }]}>
      {groups.map((g) => (
        <View key={g.label} style={c.wide ? styles.half : null}>
          <Text role="heading" aria-level={3} style={styles.by}>
            {g.label}
          </Text>
          <Text style={styles.names}>
            {(all ? g.names : g.names.slice(0, few)).join(', ')}
            {!all && g.names.length > few ? ` and ${g.names.length - few} more` : ''}
          </Text>
        </View>
      ))}
      {more && !all ? (
        <View style={styles.full}>
          <More dark role="button" label={`Show all ${total}`} onPress={() => setAll(true)} />
        </View>
      ) : null}
    </View>
  );
}

export function OnScreen({
  c,
  last,
  screen,
  stats,
  titles,
  portrayals,
  router,
}: {
  c: Column;
  /** Nothing comes up over the end of it. */
  last: boolean;
  /** How tall the screen is. */
  screen: number;
} & Pick<CharacterPageModel, 'stats' | 'titles' | 'portrayals' | 'router'>) {
  const still = useReducedMotion();
  const [playing, setPlaying] = useState(false);
  const [chosen, setChosen] = useState<MediaType | null>(null);
  const [all, setAll] = useState(false);
  const shelves = useMemo(() => shelvesOf(titles), [titles]);
  const best = useMemo(() => leadTitle(titles, stats.name), [titles, stats.name]);
  const shelf = shelves.find((s) => s.kind === chosen) ?? shelves[0];
  const open = (id: string) => router.push(`/title/${id}` as Parameters<typeof router.push>[0]);
  const w = POSTER[c.wide ? 'wide' : 'narrow'];
  const seen = !!best?.backdropUrl;
  const h = Math.round(Math.min(screen * 0.78, c.width * (c.wide ? 0.46 : 1.02)));

  return (
    <View style={[styles.band, !last && styles.under]}>
      {best && seen ? (
        <View style={[styles.scene, { height: h }]}>
          <Passing still={still} rest={0.55} style={[StyleSheet.absoluteFill, styles.melt]}>
            <Move
              style={StyleSheet.absoluteFill}
              keys={[
                [0, { s: 1.18, y: -28 }, 'linear'],
                [1, { s: 1.02, y: 28 }],
              ]}
            >
              <Image
                source={{ uri: best.backdropUrl! }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                accessible={false}
              />
            </Move>
          </Passing>
          <View style={[styles.sceneWords, { paddingHorizontal: c.edge }]}>
            <Text style={styles.kicker}>{stats.name} on screen</Text>
            <Text
              role="heading"
              aria-level={2}
              style={[styles.film, c.wide && styles.filmWide]}
              numberOfLines={3}
            >
              {best.title}
            </Text>
            <Text style={styles.filmMeta}>
              {[
                best.year,
                best.runtime ? `${best.runtime} min` : null,
                best.voteAverage ? `★ ${best.voteAverage.toFixed(1)}` : null,
              ]
                .filter(Boolean)
                .join('  ·  ')}
            </Text>
            <View style={styles.calls}>
              {best.trailerKey ? (
                <CallButton
                  label="Trailer"
                  icon="play"
                  role="button"
                  onPress={() => playTrailer(best.trailerKey!, () => setPlaying(true))}
                />
              ) : null}
              <CallButton label="See more" quiet onPress={() => open(best.id)} />
            </View>
          </View>
        </View>
      ) : null}
      {shelf ? (
        <Section
          title={seen ? 'Everything they’re in' : `${stats.name} on screen`}
          c={c}
          dark
          first={!seen}
        >
          <Choices
            dark
            options={shelves.map((s) => ({ key: s.kind, label: s.label, count: s.titles.length }))}
            picked={shelf.kind}
            onPick={(k) => {
              setChosen(k);
              setAll(false);
            }}
            c={c}
          />
          {all ? (
            <View style={{ paddingHorizontal: c.edge, gap: 28 }}>
              {decadesOf(shelf.titles).map((d) => (
                <View key={d.label}>
                  <Text role="heading" aria-level={3} style={styles.decade}>
                    {d.label}
                  </Text>
                  <View style={styles.grid}>
                    {d.titles.map((t) => (
                      <Poster
                        key={t.id}
                        title={t}
                        w={c.wide ? w : (c.column - 24) / 3}
                        onOpen={open}
                      />
                    ))}
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <Rail c={c}>
              {bestKnown(shelf.titles)
                .slice(0, MOST)
                .map((t) => (
                  <Poster key={t.id} title={t} w={w} onOpen={open} />
                ))}
            </Rail>
          )}
          {shelf.titles.length > MOST ? (
            <View style={{ paddingHorizontal: c.edge, marginTop: 8 }}>
              <More
                dark
                role="button"
                label={all ? 'Show fewer' : `Show all ${shelf.titles.length}`}
                onPress={() => setAll((v) => !v)}
              />
            </View>
          ) : null}
        </Section>
      ) : null}
      {portrayals ? <PlayedBy portrayals={portrayals} c={c} /> : null}
      {best?.trailerKey ? (
        <TrailerPlayer
          trailerKey={best.trailerKey}
          open={playing}
          onClose={() => setPlaying(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  band: { backgroundColor: INK, paddingTop: 44, paddingBottom: 48 },
  /** The beige comes up over the end of it. */
  under: { paddingBottom: 48 + PAPER_SHEET_RADIUS },
  scene: { width: '100%', marginTop: -44, justifyContent: 'flex-end', overflow: 'clip' } as object,
  melt: {
    maskImage:
      'linear-gradient(to bottom, transparent, rgba(0,0,0,0.4) 10%, #000 28%, #000 46%, rgba(0,0,0,0.34) 78%, transparent)',
  } as object,
  sceneWords: {
    gap: 8,
    alignItems: 'flex-start',
    paddingTop: 80,
    backgroundImage: `linear-gradient(to bottom, ${ink(0)}, ${ink(0.62)} 46%, ${ink(0.7)})`,
  } as object,
  kicker: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: COLORS.beige },
  film: {
    fontFamily: 'Flame-Regular',
    fontSize: 38,
    lineHeight: 47,
    color: COLORS.beige,
    maxWidth: 760,
    textWrap: 'balance',
  } as object,
  filmWide: { fontSize: 46, lineHeight: 57 },
  filmMeta: { fontFamily: 'Nunito_700Bold', fontSize: 15, color: INK_TEXT.muted },
  calls: { flexDirection: 'row', gap: 10, marginTop: 10 },
  poster: {
    borderRadius: 12,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: '#12262f',
    justifyContent: 'center',
  },
  noPoster: {
    padding: 12,
    fontFamily: 'Flame-Regular',
    fontSize: 15,
    lineHeight: 24,
    color: COLORS.beige,
    textAlign: 'center',
  },
  name: {
    marginTop: 9,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 14.5,
    lineHeight: 22,
    color: COLORS.beige,
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 1 },
  year: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 18, color: INK_TEXT.muted },
  star: { color: COLORS.orange },
  decade: {
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 28,
    color: COLORS.beige,
    marginBottom: 12,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 20 },
  played: { marginTop: 36, gap: 20 },
  playedWide: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 64 },
  half: { width: '45%', flexGrow: 1 },
  full: { width: '100%' },
  by: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, lineHeight: 24, color: COLORS.beige },
  names: {
    marginTop: 4,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 24,
    color: INK_TEXT.muted,
  },
});
