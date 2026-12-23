// A film's page: see docs/features/film-page.md. What people want to know comes first, and
// everything on it that has a face goes to whoever that is.
import { useCallback, useRef, useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SymbolView } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../../constants/colors';
import { useStageArea } from '../../hooks/useStageArea';
import type { TitlePage } from '../../hooks/useTitlePage';
import type { HeroTitle } from '../../lib/db/titles';
import { nativeShare, shareLink, titleShareLine } from '../../lib/share';
import { withViewTransition } from '../../lib/viewTransition';
import { ImageLightbox } from '../ImageLightbox';
import { CallButton } from '../landing/CallButton';
import { INK } from '../landing/light';
import { TmdbCreditLine } from '../legal/Attribution';
import { PAPER_SHEET_RADIUS, PaperSheet } from '../ui/PaperSheet';
import { PageEndCap } from '../web/PageEndCap';
import { TOPBAR_HEIGHT } from '../web/TopBar';
import { TrailerPlayer, playTrailer } from './FilmTrailer';
import { Follow } from './Follow';
import { Opening } from './Opening';
import { Scene } from './Scene';
import {
  Billing,
  linksOf,
  People,
  Reviews,
  Series,
  Story,
  Strip,
  Washes,
  type Column,
} from './Sections';

const WEB = Platform.OS === 'web';
const MOST = 1184;
/** Under the back button in the app. */
const NAV = 50;

const fileOf = (uri: string | null) => uri?.split('/').pop();

export function FilmPage({ film, page }: { film: HeroTitle; page: TitlePage }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height, ready } = useStageArea();
  const [playing, setPlaying] = useState(false);
  const [seen, setSeen] = useState<string | null>(null);
  const scroll = useRef<ScrollView>(null);
  const story = useRef<View>(null);
  const storyAt = useRef(0);
  const stop = useCallback(() => setPlaying(false), []);

  const go = (path: string) =>
    withViewTransition(() => router.push(path as Parameters<typeof router.push>[0]));
  const meet = (id: string, name: string) =>
    go(`/character/${id}?name=${encodeURIComponent(name)}`);
  const open = (id: string) => go(`/title/${id}`);
  const toStory = () => {
    if (!WEB) return scroll.current?.scrollTo({ y: storyAt.current - NAV, animated: true });
    // RNW renders View as a DOM element at runtime.
    (story.current as unknown as HTMLElement | null)?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  const { people, words, whole } = page;
  if (!words) return null;
  const gutter = width >= 1200 ? 48 : width >= 768 ? 40 : 20;
  const column = Math.min(MOST, width - gutter * 2);
  const c: Column = { width, column, edge: (width - column) / 2, wide: width >= 900 };
  const rivals = people?.rivals ?? null;
  const fight = rivals && (() => go(`/compare/${rivals[0].id}/${rivals[1].id}`));
  const question = rivals ? `Who wins, ${rivals[0].name} or ${rivals[1].name}?` : '';
  const self = { id: film.id, title: film.title, posterUrl: film.posterUrl, year: film.year };
  const nothingToSee = !film.trailerKey && !words.answer;
  const asked = whole && nothingToSee && fight !== null;
  // The widest there is goes right across, and the rest of them are in a row under it.
  const stills = film.stills ?? [];
  const scene = film.backdropUrl ?? stills[0] ?? null;
  // The same picture comes in more than one size.
  const pictures = [scene, ...stills].filter(
    (uri, i, all): uri is string => !!uri && all.findIndex((u) => fileOf(u) === fileOf(uri)) === i,
  );
  // With nobody to stand there it goes behind the poster, and not further down as well.
  const alone = people !== null && people.sides[0].length + people.sides[1].length === 0;

  const onScreen = alone ? null : scene;
  const inSeries = !!words.series && page.series.length > 0;
  // What there is to read and look through is on the beige, either side of the film itself.
  const any = {
    about:
      !!film.overview ||
      words.watch.providers.length > 0 ||
      (people !== null && people.known.length + people.others.length > 0) ||
      (!onScreen && pictures.length > 1),
    next:
      words.reviews.length > 0 ||
      inSeries ||
      page.more.length > 0 ||
      (people !== null && people.leads.length > 0),
  };
  const sheet = [styles.sheet, c.wide && styles.sheetWide];
  const strip = <Strip stills={pictures.slice(1)} c={c} onOpen={setSeen} />;

  // Whether what comes after the film itself has a sheet of its own to be first on.
  const over = !!onScreen || !any.about;
  const about = people && (
    <>
      <View ref={story}>
        <Story
          overview={film.overview}
          kind={words.kind}
          providers={words.watch.providers}
          link={words.watch.link}
          c={c}
        />
      </View>
      <People
        known={people.known}
        others={people.others}
        c={c}
        first={!film.overview && words.watch.providers.length === 0}
        onMeet={meet}
      >
        {fight && !asked && !onScreen ? (
          <CallButton label={question} tight={width < 480} onPress={fight} />
        ) : null}
      </People>
      {onScreen ? null : strip}
    </>
  );
  const after = people && (
    <>
      <Reviews
        score={film.voteAverage}
        votes={words.votes}
        reviews={words.reviews}
        c={c}
        first={over}
      />
      {words.series ? (
        <Series
          name={words.series}
          film={self}
          others={page.series}
          c={c}
          first={over && words.reviews.length === 0}
          onOpen={open}
        />
      ) : null}
      <Follow
        film={self}
        leads={people.leads}
        like={page.more}
        seen={page.series.map((f) => f.id)}
        c={c}
        first={over && words.reviews.length === 0 && !inSeries}
        onOpen={open}
        onMeet={meet}
      />
    </>
  );

  const inside = (
    <>
      {ready ? (
        <Opening
          width={width}
          height={height}
          top={WEB ? TOPBAR_HEIGHT : insets.top + NAV}
          title={film.title}
          // Room for it, until it is known what it says.
          line={whole ? words.line : '\u00a0'}
          facts={words.facts}
          posterUrl={film.posterUrl}
          behind={alone ? scene : null}
          sides={people?.sides ?? null}
          onMeet={(who) => meet(who.id, who.name)}
        >
          {film.trailerKey ? (
            <CallButton
              label="Trailer"
              icon="play"
              role="button"
              onPress={() => playTrailer(film.trailerKey!, () => setPlaying(true))}
            />
          ) : null}
          {words.answer ? (
            <CallButton
              label={words.answer}
              role="button"
              quiet={!!film.trailerKey}
              onPress={toStory}
            />
          ) : null}
          {people && asked && fight ? (
            <CallButton label={question} tight={width < 480} onPress={fight} />
          ) : null}
        </Opening>
      ) : (
        <View style={styles.unmeasured} />
      )}

      {whole && people && ready ? (
        <View
          onLayout={(e) => {
            storyAt.current = e.nativeEvent.layout.y;
          }}
        >
          {any.about || (!onScreen && any.next) ? (
            <PaperSheet foot style={sheet}>
              {about}
              {/* With nothing of the film to come between them, it is all the one sheet. */}
              {onScreen ? null : after}
            </PaperSheet>
          ) : null}
          {onScreen ? (
            <View style={[styles.dark, any.next && styles.under]}>
              {film.posterUrl ? <Washes uri={film.posterUrl} wide={c.wide} /> : null}
              <Scene
                uri={onScreen}
                title={film.title}
                height={height}
                c={c}
                ask={rivals && !asked ? [rivals[0].name, rivals[1].name] : null}
                onAnswer={() => fight?.()}
                onOpen={() => setSeen(onScreen)}
              />
              {strip}
            </View>
          ) : null}
          {onScreen && any.next ? (
            <PaperSheet foot style={sheet}>
              {after}
            </PaperSheet>
          ) : null}
          <Billing credits={words.credits} links={linksOf(words.ids, words.tmdb)} c={c}>
            {/* The credit belongs where the data is, not only in settings. */}
            {words.tmdb ? <TmdbCreditLine tone="dark" /> : null}
          </Billing>
        </View>
      ) : null}
      {seen ? (
        <ImageLightbox
          images={pictures.map((url) => ({ url }))}
          initialIndex={pictures.indexOf(seen)}
          onClose={() => setSeen(null)}
        />
      ) : null}
      {film.trailerKey ? (
        <TrailerPlayer trailerKey={film.trailerKey} open={playing} onClose={stop} />
      ) : null}
    </>
  );

  if (WEB) {
    return (
      <View style={styles.page}>
        {inside}
        <PageEndCap sheetFoot={false} />
      </View>
    );
  }
  return (
    <View style={styles.app}>
      <ScrollView
        ref={scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        {inside}
      </ScrollView>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/explore'))}
        style={[styles.round, styles.back, { top: insets.top + 6 }]}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Ionicons name="chevron-back" size={20} color={COLORS.beige} />
      </TouchableOpacity>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => {
          Share.share(
            nativeShare(
              titleShareLine(film.title, film.year),
              shareLink.title(film.id),
              Platform.OS === 'ios',
            ),
          ).catch(() => {
            // dismissed sheet
          });
        }}
        style={[styles.round, styles.share, { top: insets.top + 6 }]}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Share ${film.title}`}
      >
        <SymbolView
          name="square.and.arrow.up"
          weight="semibold"
          tintColor={COLORS.beige}
          size={20}
          resizeMode="scaleAspectFit"
          style={styles.symbol}
          fallback={<Ionicons name="share-social-outline" size={19} color={COLORS.beige} />}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', minHeight: '100lvh', backgroundColor: INK } as object,
  app: { flex: 1, backgroundColor: INK },
  sheet: { paddingTop: 32, paddingBottom: 56 },
  sheetWide: { paddingTop: 56, paddingBottom: 88 },
  dark: { backgroundColor: INK, paddingBottom: 56 },
  /** The beige comes up over the end of it. */
  under: { paddingBottom: 56 + PAPER_SHEET_RADIUS },
  unmeasured: { minHeight: '100vh' } as object,
  round: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: { left: 16 },
  share: { right: 16 },
  symbol: { width: 20, height: 20 },
});
