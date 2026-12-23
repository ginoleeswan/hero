// Everything the page used to say or let you do has to be somewhere on it. It is laid out for
// how it looks and for what comes first, and this is what stops that from costing anybody.
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';
import { SURFACE } from '../../../src/constants/colors';
import { CharacterPage } from '../../../src/components/web/character/CharacterPage';
import { PAPER_SHEET_RADIUS } from '../../../src/components/ui/PaperSheet';
import type { CharacterPageModel } from '../../../src/components/web/character/types';
import { contentsOf } from '../../../src/lib/character/chapters';
import { statsOf } from '../../../src/lib/character/page';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => '/character/69',
  Link: 'Link',
}));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('react-native-webview', () => ({ WebView: 'WebView' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../../src/lib/supabase', () => ({ supabase: { from: jest.fn() } }));
const mockWalk = jest.fn();
jest.mock('../../../src/components/web/character/FamilyWalk', () => ({
  FamilyWalk: (props: object) => {
    mockWalk(props);
    return null;
  },
}));
jest.mock('../../../src/components/family/HouseLinks', () => ({ HouseFooterLink: 'HouseLink' }));
const mockNotes = jest.fn();
jest.mock('../../../src/lib/query/heroQueries', () => ({
  usePairNotes: () => ({ data: mockNotes() }),
}));

const mockChapters = jest.fn();
jest.mock('../../../src/lib/query/heroDetailQueries', () => ({
  useBiographyContents: () => ({ data: mockChapters() }),
}));

const person = (id: string, name: string, alignment: string) => ({ id, name, alignment, publisher: 'DC Comics', image_url: null, image_md_url: null, portrait_url: null }); // prettier-ignore
const relative = (id: string, name: string, relation: string, role: string, tier: number, heroId: string | null = null) => ({ id, name, alias: null, relation, role, tier, heroId, heroImage: null, modifiers: [], status: null, position: 0 }); // prettier-ignore
const title = (id: string, name: string, mediaType: string, more = {}) => ({ id, title: name, mediaType, year: 2005, voteAverage: 7.7, voteCount: 20000, posterUrl: null, backdropUrl: null, runtime: 140, trailerKey: null, ...more }); // prettier-ignore

const setEditTarget = jest.fn();
const setLightboxIndex = jest.fn();
const toggleFavourite = jest.fn();
const powerstats = { intelligence: '81', strength: '40', speed: '29', durability: '55', power: '63', combat: '90' }; // prettier-ignore

const details = {
  summary: 'He swore to avenge their deaths. He trained for years.',
  hasBiography: true,
  origin: 'Human',
  creators: ['Bill Finger', 'Bob Kane'],
  issueCount: 24975,
  powers: ['Agility', 'Stamina', 'Stealth', 'Intellect', 'Gadgets', 'Leadership', 'Tracking'],
};
const firstIssue = { id: '105403', name: 'The Case of the Chemical Syndicate', seriesName: 'Detective Comics', issueNumber: '27', coverDate: '1939-05-01', imageUrl: 'cover.jpg' }; // prettier-ignore
const BATMAN = {
  id: '69',
  router: { push: mockPush },
  stats: {
    id: '69',
    name: 'Batman',
    powerstats,
    image: { url: 'p.jpg', portraitUrl: 'p.jpg' },
    biography: { 'full-name': 'Bruce Wayne', 'alter-egos': 'No alter egos found.', aliases: ['The Caped Crusader', 'Matches Malone'], 'place-of-birth': 'Gotham City', 'first-appearance': 'Detective Comics #27', publisher: 'DC Comics', alignment: 'good' }, // prettier-ignore
    appearance: { gender: 'Male', race: 'Human', height: ["5'10", '178 cm'], weight: ['170 lb', '77 kg'], 'eye-color': 'Blue', 'hair-color': 'Black' }, // prettier-ignore
    work: { occupation: 'Businessman', base: 'Batcave' },
    connections: { 'group-affiliation': '', relatives: '' },
  },
  details,
  view: { details, firstIssue, statsSource: 'ai' },
  heroRow: { id: '69', issue_count: 24975, franchise: null, avatar_url: null },
  theme: { accent: '#777777' },
  hydrating: false,
  arrivedViaMorph: false,
  skeletonOpacity: { value: 1 },
  comicVineLoading: false,
  statsGenerating: false,
  isAdmin: false,
  user: { id: 'me' },
  favourited: false,
  favLoading: false,
  toggleFavourite,
  goBack: jest.fn(),
  narrative: {
    tags: [{ label: 'Noir' }, { label: 'Vigilante' }],
    eraSummary: 'He debuted in the Golden Age.',
    didYouKnow: ['He has a black belt.', 'He owns a penny.'],
    powerExplainers: [{ power: 'Intellect', text: 'His greatest weapon is his mind.' }],
  },
  alias: 'Bruce Wayne',
  alignmentLabel: 'Hero',
  originLabel: 'Human',
  firstYear: 1939,
  measures: statsOf(powerstats),
  canFight: true,
  powerScore: 60,
  percentile: 86,
  portraitVT: null,
  morphGridUri: undefined,
  statsEditing: false,
  setStatsEditing: jest.fn(),
  factsEditing: false,
  setFactsEditing: jest.fn(),
  setEditTarget,
  editValues: {},
  related: {
    enemies: [person('644', 'Superman', 'good'), person('370', 'Joker', 'bad')],
    allies: [person('cv-1', 'Robin', 'good')],
    teammates: [person('194', 'Cyborg', 'good'), person('720', 'Wonder Woman', 'good'), person('38', 'Aquaman', 'good')], // prettier-ignore
    story: [person('cv-2', 'Vicki Vale', 'neutral')],
  },
  affiliations: ['Justice League', 'Gotham Knights'],
  resolveTeamId: (n: string) => (n === 'Justice League' ? '31' : undefined),
  teamFaces: [
    { id: '31', name: 'Justice League', members: 188, people: [{ id: '69', name: 'Batman' }, { id: '644', name: 'Superman' }, { id: '720', name: 'Wonder Woman' }] }, // prettier-ignore
  ],
  titles: [
    title('tmdb:272', 'Batman Begins', 'film', { backdropUrl: 'b.jpg', trailerKey: 'abc' }),
    title('tmdb:2098', 'Batman: The Animated Series', 'tv', { year: 1992 }),
    title('igdb:9', 'Arkham City', 'game', { year: 2011 }),
  ],
  portrayals: { performers: ['Christian Bale'], voiceActors: ['Kevin Conroy'] },
  eventMoments: [],
  newIssues: [{ id: 'n1', volumeName: 'Catwoman', issueNumber: '94', coverUrl: null, storeDate: '2026-12-23' }], // prettier-ignore
  galleryImages: [
    { url: 'one.jpg', caption: 'Detective Comics #1', issueId: '7' },
    { url: 'two.jpg', caption: 'A painting', issueId: null },
  ],
  links: { imdb: 'https://imdb.example', site: 'https://dc.example', wikidataQid: 'Q2695156', firstAppearanceYear: 1939 }, // prettier-ignore
  family: [relative('f1', 'Martha Wayne', 'parent', 'mother', 1, 'f-1'), relative('f2', 'Damian Wayne', 'child', 'son', -1)], // prettier-ignore
  heroHouses: [],
  setLightboxImages: jest.fn(),
  setLightboxIndex,
} as unknown as CharacterPageModel;

const setReportCtx = jest.fn();
const show = (more: object = {}, width = 390) =>
  render(
    <CharacterPage
      page={{ ...BATMAN, ...more } as CharacterPageModel}
      area={{ width, height: 844 }}
      setReportCtx={setReportCtx}
    />,
  );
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
const paths = () => mockPush.mock.calls.map(([p]) => p);
const press = (label: string) => fireEvent.press(screen.queryAllByLabelText(label)[0] ?? screen.getAllByText(label)[0]); // prettier-ignore

describe('CharacterPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockNotes.mockReturnValue(undefined);
    mockChapters.mockReturnValue(undefined);
  });

  it.each([390, 820, 1440])('still says everything there is to say at %d wide', (width) => {
    show({}, width);
    // There is one of these at a time, and all of them come round.
    let all = said();
    for (let i = 0; i < (width < 900 ? 2 : 1); i++) {
      fireEvent.press(screen.getAllByText('Tell me another')[0]);
      all += said();
    }
    for (const fact of [
      // who they are
      'batman',
      'bruce wayne. hero, human.',
      'noir',
      'vigilante',
      '1939',
      '24,975',
      'on screen',
      'he swore to avenge their deaths.',
      'he trained for years.',
      // everybody in their life
      'enemies',
      'allies',
      'team 3',
      'in the story',
      'the family',
      'martha wayne',
      'mother',
      'damian wayne',
      'joker',
      'superman',
      'justice league',
      'gotham knights',
      // how strong they are and what they can do
      '86%',
      'overall 60 out of 100',
      'estimated by ai',
      'brains',
      '81',
      'strength',
      '40',
      'speed',
      '29',
      'toughness',
      '55',
      'power',
      '63',
      'fighting',
      '90',
      'intellect',
      'his greatest weapon is his mind.',
      'agility',
      'stealth',
      'leadership',
      'tracking',
      'stamina',
      'gadgets',
      // what they have been in
      'batman begins',
      '140 min',
      '★ 7.7',
      'films',
      'series',
      'games',
      'christian bale',
      'kevin conroy',
      // the comics
      'detective comics #27',
      'the case of the chemical syndicate',
      'he debuted in the golden age.',
      'did you know?',
      'he has a black belt.',
      'he owns a penny.',
      'out this week',
      'catwoman #94',
      'gallery',
      // and the rest of it
      'real name',
      "5'10 / 178 cm",
      '170 lb / 77 kg',
      'blue',
      'black',
      'male',
      'gotham city',
      'businessman',
      'batcave',
      'bill finger and bob kane',
      'the caped crusader',
      'matches malone',
    ])
      // prettier-ignore
      expect(all).toContain(fact);
  });

  it('goes everywhere it used to', () => {
    show();
    press('Start a fight');
    press('Read the whole story');
    press('Meet Joker');
    press('Pick a side');
    press('See how everyone’s connected');
    press('Justice League, 188 members');
    press('See more');
    press('Detective Comics #27, the first comic they were in');
    press('Catwoman #94');
    press('Detective Comics #1');
    expect(paths()).toEqual([
      '/compare/69/pick?name=Batman',
      '/biography/69',
      '/character/370?name=Joker',
      '/compare/69/370',
      '/social-web/69',
      '/team/31',
      '/title/tmdb:272',
      '/issue/cvi:105403',
      '/issue/n1',
      '/issue/cvi:7',
    ]);
    press('A painting');
    expect(setLightboxIndex).toHaveBeenCalledWith(1);
  });

  it('opens their story at whichever chapter it is asked for', () => {
    mockChapters.mockReturnValue(
      contentsOf([
        { title: null, words: 40 },
        { title: 'Origin', words: 900 },
        { title: 'Powers and Abilities', words: 2300 },
        { title: 'Other Media', words: 1360 },
      ]),
    );
    show();
    press('Powers and Abilities, 10 minutes');
    press('Read the whole story');
    expect(paths()).toEqual(['/biography/69?chapter=powers-and-abilities', '/biography/69']);
    expect(said()).toContain('powers & abilities');
    expect(said()).toContain('20 minutes');
  });

  it('goes to somebody in the family by way of the family', async () => {
    show();
    fireEvent(screen.getByLabelText('Martha Wayne, Mother'), 'click');
    await waitFor(() => expect(mockWalk).toHaveBeenCalled());
    const { first, onMeet } = mockWalk.mock.calls[0][0];
    expect(first).toMatchObject({ id: 'f-1', name: 'Martha Wayne' });
    expect(mockPush).not.toHaveBeenCalled();
    act(() => onMeet({ id: 'f-1', name: 'Martha Wayne' }));
    expect(paths()).toEqual(['/character/f-1?name=Martha%20Wayne']);
  });

  it('has the villains before anybody he has only fallen out with', () => {
    show();
    const all = said();
    expect(all.indexOf('joker')).toBeLessThan(all.indexOf('superman'));
  });

  it('has everybody of the kind you ask for', () => {
    show();
    press('Allies  1');
    expect(said()).toContain('robin');
    expect(said()).toContain('batman and robin');
    press('Team  3');
    expect(said()).toContain('batman and cyborg');
  });

  it('says what there is between the two of them, for whoever somebody has written about', () => {
    mockNotes.mockReturnValue({ '370': 'One of them is always laughing.' });
    show();
    expect(said()).toContain('batman or joker? ');
    expect(said()).toContain('one of them is always laughing.');
    press('Superman');
    expect(said()).toContain('batman or superman?');
    expect(said()).not.toContain('one of them is always laughing.');
  });

  it('shows you a power when you press it, and says what it is', () => {
    show();
    expect(said()).not.toContain('you will not see it coming.');
    press('Stealth');
    expect(said()).toContain('you will not see it coming.');
    expect(screen.getByLabelText('Batman: Stealth. Show me again')).toBeTruthy();
  });

  it('can be put right, and reported', () => {
    show();
    press('Edit the summary');
    press('Edit abilities');
    expect(setEditTarget.mock.calls.map(([t]) => t.current)).toEqual([
      details.summary,
      details.powers.join('\n'),
    ]);
    press('Edit details');
    expect(BATMAN.setFactsEditing).toHaveBeenCalled();
    press('Report a problem');
    expect(setReportCtx).toHaveBeenCalledWith({ context: 'page' });
    expect(screen.queryByLabelText('Edit power stats')).toBeNull();
    screen.unmount();
    show({ isAdmin: true });
    press('Edit power stats');
    expect(BATMAN.setStatsEditing).toHaveBeenCalled();
  });

  it('says nothing about how strong somebody is when nobody has rated them', () => {
    show({ measures: null, canFight: false, powerScore: null, percentile: null });
    const all = said();
    for (const word of ['how they measure up', 'stronger than', 'start a fight', 'pick a side'])
      expect(all).not.toContain(word);
    press('Read their story');
    expect(paths()).toEqual(['/biography/69']);
  });

  it('never says that somebody is stronger than all of them', () => {
    show({ percentile: 100 });
    expect(said()).toContain('stronger than almost everyone here');
  });

  it('is still a page when all there is to it is a name', () => {
    const none = { summary: null, hasBiography: false, powers: null, origin: null, creators: null };
    show({
      stats: { ...BATMAN.stats, name: 'Meg', powerstats: {}, biography: { aliases: [] }, appearance: {}, work: {} }, // prettier-ignore
      details: none,
      view: { details: none, firstIssue: null, statsSource: null },
      heroRow: { id: '69', issue_count: 0 },
      narrative: null,
      alias: null,
      alignmentLabel: null,
      originLabel: null,
      firstYear: null,
      measures: null,
      canFight: false,
      powerScore: null,
      percentile: null, // prettier-ignore
      related: { enemies: [], allies: [], teammates: [], story: [] },
      affiliations: [],
      teamFaces: [],
      family: [],
      titles: [],
      portrayals: null,
      newIssues: [],
      galleryImages: [],
      links: null, // prettier-ignore
    });
    const all = said();
    expect(all).toContain('nobody has written about meg yet.');
    expect(all).toContain('add something you know about meg');
    expect(all).toContain('something missing or wrong?');
    for (const word of [
      'friends and enemies',
      'on screen',
      'gallery',
      'where it began',
      'did you know?',
      'their team',
      'who next?',
      'undefined',
      'null',
    ])
      // prettier-ignore
      expect(all).not.toContain(word);
  });

  it('has everybody they know at once for whoever asks, and puts them away again', () => {
    const enemies = Array.from({ length: 14 }, (_, i) => person(`e${i}`, `Villain ${i}`, 'bad'));
    show({ related: { enemies, allies: [], teammates: [], story: [] } });
    expect(screen.queryAllByLabelText('Villain 13')).toHaveLength(0);
    fireEvent.press(screen.getByText('See all 14 enemies'));
    for (const { name } of enemies)
      expect(screen.getAllByLabelText(name).length).toBeGreaterThan(0);
    fireEvent.press(screen.getAllByLabelText('Villain 13')[0]);
    expect(mockPush).toHaveBeenCalledWith('/character/e13?name=Villain%2013');
    fireEvent.press(screen.getByText('Show fewer'));
    expect(screen.queryAllByLabelText('Villain 13')).toHaveLength(0);
  });

  it('does not offer all of them when they are all there already', () => {
    show();
    expect(screen.queryByText(/^See all \d+ (enemies|allies)/)).toBeNull();
  });

  it('is never wider than the phone, whatever flies off the side of it', () => {
    show();
    const { style } = (screen.toJSON() as unknown as { props: { style: ViewStyle } }).props;
    // Not hidden: that makes it something that scrolls, and then nothing in it can stop.
    expect(StyleSheet.flatten(style)).toMatchObject({ overflowX: 'clip' });
  });

  it('has one main heading, and one for everything under it', () => {
    show();
    const levels = screen.UNSAFE_root.findAll(
      (n) => typeof n.type === 'string' && n.props.role === 'heading',
    ).map((h) => h.props['aria-level']);
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    expect(levels.filter((l) => l === 2).length).toBeGreaterThan(6);
  });

  it('is all one sheet when there is nothing big to come between them', () => {
    const sheets = () => {
      const count = (node: unknown): number => {
        if (Array.isArray(node)) return node.reduce<number>((sum, one) => sum + count(one), 0);
        if (!node || typeof node !== 'object') return 0;
        const { props, children } = node as { props: { style?: ViewStyle }; children: unknown };
        const { backgroundColor, borderTopLeftRadius } = StyleSheet.flatten(props.style) ?? {};
        const own = backgroundColor === SURFACE.paper && borderTopLeftRadius === PAPER_SHEET_RADIUS;
        return Number(own) + count(children);
      };
      return count(screen.toJSON());
    };
    show();
    expect(sheets()).toBe(4);
    screen.unmount();
    const alone = { related: undefined };
    show({ titles: [], portrayals: null, newIssues: [], ...alone });
    expect(sheets()).toBe(1);
  });
});
