// A film, a series or a game. The page itself is components/film/FilmPage.
import { StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { FilmPage } from '../../src/components/film/FilmPage';
import { NotFoundView } from '../../src/components/NotFoundView';
import { FilmSkeleton } from '../../src/components/skeletons/FilmSkeleton';
import { PageHead } from '../../src/components/web/PageHead';
import { COLORS, SURFACE } from '../../src/constants/colors';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { useSkeletonTransition } from '../../src/hooks/useSkeletonTransition';
import { useTitlePage } from '../../src/hooks/useTitlePage';

export default function TitleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const page = useTitlePage(id);
  const { film } = page;
  // The page scrolls as a document, so it goes under the iOS Safari toolbar.
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  const phase = useSkeletonTransition(film === undefined);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/explore'));

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      {film ? (
        <>
          <PageHead
            title={`${film.title} | Mythique`}
            description={`Everybody in ${film.title}, who plays them, and where to find it.`}
            path={`/title/${id}`}
          />
          {/* Its own page each time: nothing of the last one is left on it. */}
          <FilmPage key={film.id} film={film} page={page} />
        </>
      ) : film === null ? (
        <View style={styles.shell}>
          <NotFoundView
            stamp="Missing"
            stampColor={COLORS.red}
            icon="film-outline"
            headline="Title not found"
            subline="We don't have this title in the archive yet."
            actions={[{ label: 'Go back', primary: true, onPress: back }]}
          />
        </View>
      ) : page.failed ? (
        <View style={styles.shell}>
          <NotFoundView
            stamp="Offline?"
            stampColor={COLORS.red}
            icon="cloud-offline-outline"
            headline="Couldn't load this title"
            subline="Check your connection and try again."
            actions={[
              { label: 'Retry', primary: true, onPress: () => page.retry() },
              { label: 'Go back', onPress: back },
            ]}
          />
        </View>
      ) : (
        <View style={styles.shell}>{phase === 'skeleton' ? <FilmSkeleton /> : null}</View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: SURFACE.ink },
});
