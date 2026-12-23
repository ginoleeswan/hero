// Everything there is to know about a film has to be somewhere on its page. It is laid out for
// how it looks, and this is what stops that from costing anybody an answer.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking, StyleSheet, type ViewStyle } from 'react-native';
import { SURFACE } from '../../../src/constants/colors';
import { FilmPage } from '../../../src/components/film/FilmPage';
import { useTitlePage } from '../../../src/hooks/useTitlePage';
import type { HeroTitle, TitleHero } from '../../../src/lib/db/titles';
import {
  useCollectionTitles,
  useRecommendedTitles,
  useTitle,
  useTitleHeroes,
  useTitlesWith,
} from '../../../src/lib/query/titleQueries';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
}));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('react-native-webview', () => ({ WebView: 'WebView' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 50, bottom: 30, left: 0, right: 0 }),
}));
jest.mock('../../../src/hooks/useStageArea', () => ({
  useStageArea: () => ({ width: 390, height: 780, ready: true }),
}));
jest.mock('../../../src/components/ImageLightbox', () => ({ ImageLightbox: 'ImageLightbox' }));
jest.mock('../../../src/lib/supabase', () => ({ supabase: { from: jest.fn() } }));
jest.mock('../../../src/lib/query/titleQueries', () => ({
  useTitle: jest.fn(),
  useTitleHeroes: jest.fn(),
  useRecommendedTitles: jest.fn(),
  useCollectionTitles: jest.fn(),
  useTitlesWith: jest.fn(),
}));

const pic = (name: string) => `https://image.tmdb.org/t/p/w1280/${name}.jpg`;
const FILM = {
  id: 'tmdb:49026',
  source: 'tmdb',
  externalId: '49026',
  mediaType: 'film',
  title: 'The Dark Knight Rises',
  year: 2012,
  posterUrl: pic('poster'),
  backdropUrl: pic('back'),
  voteAverage: 7.8,
  runtime: 165,
  overview: 'Eight years later, Batman encounters Bane.',
  trailerKey: 'abc',
  watchProviders: {
    US: {
      link: 'https://watch.example',
      flatrate: [{ provider_name: 'HBO Max', logo_path: '/a.jpg' }],
      rent: [{ provider_name: 'Apple TV', logo_path: '/b.jpg' }],
      buy: [{ provider_name: 'Plex', logo_path: null }],
    },
  },
  cast: [
    { name: 'Christian Bale', character: 'Bruce Wayne', profile_url: pic('bale') },
    { name: 'Tom Hardy', character: 'Bane', profile_url: null },
    { name: 'Matthew Modine', character: 'Foley', profile_url: null },
  ],
  stills: [pic('one'), pic('two')],
  revenue: 1081000000,
  details: {
    genres: ['Action', 'Crime', 'Drama', 'Thriller'],
    tagline: 'The legend ends.',
    certification: 'PG-13',
    director: 'Christopher Nolan',
    writers: ['Jonathan Nolan', 'David S. Goyer'],
    status: 'Post Production',
    budget: 250000000,
    originalLanguage: 'en',
    productionCompanies: ['Legendary Pictures', 'Syncopy'],
    voteCount: 24460,
    externalIds: {
      imdb: 'tt1345836',
      instagram: 'darkknight',
      twitter: 'tdkr',
      facebook: 'tdkrfb',
      homepage: 'https://film.example',
    },
    collection: { id: 'tmdb-collection:263', name: 'The Dark Knight Collection', posterUrl: null },
    reviews: [
      {
        author: 'Travis Bell',
        rating: 9,
        content: 'It was a tremendous end to the trilogy. Not the best of them.',
        url: 'https://review.example',
      },
    ],
  },
} as unknown as HeroTitle;

const hero = (id: string, name: string, full_name: string | null, alignment: string) =>
  ({ id, name, full_name, alignment, fame_score: 90, image_url: null, portrait_url: null }) as unknown as TitleHero; // prettier-ignore
const HEROES = [
  hero('69', 'Batman', 'Bruce Wayne', 'good'),
  hero('cv-6129', 'Bane', null, 'bad'),
  hero('165', 'Catwoman', 'Selina Kyle', 'good'),
];
const other = (id: string, title: string, year: number) => ({ id, title, year, posterUrl: null });

const answers = (film: HeroTitle, heroes: TitleHero[]) => {
  const say = (hook: unknown, data: unknown) =>
    (hook as jest.Mock).mockReturnValue({ data, isPlaceholderData: false, isError: false });
  say(useTitle, film);
  say(useTitleHeroes, heroes);
  say(useCollectionTitles, [other('tmdb:272', 'Batman Begins', 2005)]);
  say(useTitlesWith, [other('tmdb:155', 'The Dark Knight', 2008)]);
  say(useRecommendedTitles, [other('tmdb:268', 'Batman', 1989)]);
};
function Page() {
  const page = useTitlePage('x');
  return page.film ? <FilmPage film={page.film} page={page} /> : null;
}
const said = () => {
  const words: string[] = [];
  const walk = (node: unknown): void => {
    if (typeof node === 'string') words.push(node);
    else if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === 'object')
      walk((node as { children?: unknown }).children ?? null);
  };
  walk(screen.toJSON());
  return words.join(' ').replace(/\s+/g, ' ').toLowerCase();
};

/** What something is printed on: the nearest thing behind it with a colour of its own. */
const under = (node: { parent: unknown; props: { style?: unknown } } | null): unknown => {
  for (let at = node; at; at = at.parent as typeof node) {
    const { backgroundColor } = (StyleSheet.flatten(at.props.style as ViewStyle) ??
      {}) as ViewStyle;
    if (backgroundColor) return backgroundColor;
  }
  return null;
};

describe('FilmPage', () => {
  beforeEach(() => {
    mockPush.mockClear();
    answers(FILM, HEROES);
  });

  it('still says everything there is to say about a film', () => {
    render(<Page />);
    const all = said();
    for (const fact of [
      'the dark knight rises',
      '2012',
      '2h 45m',
      'pg-13',
      '★ 7.8',
      'the legend ends.',
      'eight years later, batman encounters bane.',
      'action, crime, drama',
      '$1.1b',
      '$250m',
      'christopher nolan',
      'jonathan nolan, david s. goyer',
      'legendary pictures, syncopy',
      'english',
      'post production',
      'christian bale',
      'tom hardy',
      'matthew modine',
      'foley',
      'catwoman',
      'stream',
      'rent',
      'buy',
      'plex',
      'batman begins',
      'the dark knight',
      '2008',
      'travis bell',
      '9/10',
      'it was a tremendous end to the trilogy.',
      'not the best of them.',
      'imdb',
      'tmdb',
      'website',
      'instagram',
      'facebook',
      'not endorsed or certified',
    ])
      expect(all).toContain(fact);
  });

  it('has more of whoever you pick, and more like this', () => {
    render(<Page />);
    expect(screen.getByText('More with Batman')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('More with Bane'));
    expect(useTitlesWith).toHaveBeenLastCalledWith('cv-6129');
    fireEvent.press(screen.getByLabelText('The Dark Knight'));
    fireEvent.press(screen.getByLabelText('Everything about Bane'));
    fireEvent.press(screen.getByLabelText('More like this'));
    expect(said()).toContain('1989');
    expect(mockPush.mock.calls.map(([path]) => path)).toEqual([
      '/title/tmdb:155',
      '/character/cv-6129?name=Bane',
    ]);
  });

  it('never says that is all there is when the others are further up', () => {
    (useTitlesWith as jest.Mock).mockReturnValue({
      data: [other('tmdb:272', 'Batman Begins', 2005), other(FILM.id, FILM.title, 2012)],
    });
    render(<Page />);
    expect(screen.queryByText(/only one we have/)).toBeNull();
    expect(screen.getAllByLabelText('Batman Begins')).toHaveLength(2);
  });

  it('says a season at a time what a series is', () => {
    const details = { ...FILM.details, seasons: 4, episodes: 32, episode_runtime: 60, networks: ['Prime Video'] }; // prettier-ignore
    answers({ ...FILM, mediaType: 'tv', details } as HeroTitle, HEROES);
    render(<Page />);
    const all = said();
    for (const fact of ['series', '4 seasons, 32 episodes', '1h', 'prime video'])
      expect(all).toContain(fact);
  });

  it('goes to whoever you tap, to who wins, and to the other films', () => {
    render(<Page />);
    fireEvent.press(screen.getByLabelText('Batman, played by Christian Bale'));
    fireEvent.press(screen.getByText('Pick a side'));
    fireEvent.press(screen.getByLabelText('Batman Begins'));
    expect(mockPush.mock.calls.map(([path]) => path)).toEqual([
      '/character/69?name=Batman',
      '/compare/69/cv-6129',
      '/title/tmdb:272',
    ]);
  });

  it('opens everything that is somewhere else', () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    render(<Page />);
    for (const label of [
      'Stream: HBO Max',
      'IMDb',
      'TMDB',
      'Website',
      'Instagram',
      'X',
      'Facebook',
    ])
      // prettier-ignore
      fireEvent.press(screen.getByLabelText(label));
    fireEvent.press(screen.getByText('Read all of it'));
    expect(open.mock.calls.map(([url]) => url)).toEqual([
      'https://watch.example',
      'https://www.imdb.com/title/tt1345836/',
      'https://www.themoviedb.org/movie/49026',
      'https://film.example',
      'https://instagram.com/darkknight',
      'https://x.com/tdkr',
      'https://facebook.com/tdkrfb',
      'https://review.example',
    ]);
    open.mockRestore();
  });

  it('has something to do when all there is to it is its name', () => {
    const game = { ...FILM, mediaType: 'game', posterUrl: null, backdropUrl: null, trailerKey: null, watchProviders: null, cast: null, stills: null, overview: null, voteAverage: null, runtime: null, revenue: null, details: null }; // prettier-ignore
    answers(game as HeroTitle, HEROES);
    render(<Page />);
    expect(said()).toContain('game');
    expect(said()).not.toContain('tmdb');
    fireEvent.press(screen.getByText('Who wins, Batman or Bane?'));
    expect(mockPush).toHaveBeenCalledWith('/compare/69/cv-6129');
  });

  it('has what there is to read on the beige, and the film itself on the dark', () => {
    render(<Page />);
    for (const title of [
      'The story',
      'Where to watch',
      'Who’s in it',
      'What people made of it',
      'More with Batman',
    ])
      // prettier-ignore
      expect([title, under(screen.getByText(title))]).toEqual([title, SURFACE.paper]);
    expect(under(screen.getAllByText('The Dark Knight Rises')[0])).not.toBe(SURFACE.paper);
    expect(under(screen.getByText(/^Who wins,/))).not.toBe(SURFACE.paper);
  });

  it('is one sheet of it when there is nothing of the film to come between two', () => {
    const sheets = () => {
      const count = (node: unknown): number => {
        if (Array.isArray(node)) return node.reduce<number>((sum, one) => sum + count(one), 0);
        if (!node || typeof node !== 'object') return 0;
        const { props, children } = node as { props: { style?: ViewStyle }; children: unknown };
        const own = StyleSheet.flatten(props.style)?.backgroundColor === SURFACE.paper;
        return Number(own) + count(children);
      };
      return count(screen.toJSON());
    };
    render(<Page />);
    expect(sheets()).toBe(2);
    screen.unmount();
    answers({ ...FILM, backdropUrl: null, stills: null } as HeroTitle, HEROES);
    render(<Page />);
    expect(sheets()).toBe(1);
  });
});
