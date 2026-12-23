// Everything the Arena has ever offered has to be somewhere on it. It is laid out for how it
// looks, and this is what stops that from costing anybody something they came to do.
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet, type ViewStyle } from 'react-native';
import { SURFACE } from '../../../src/constants/colors';
/* eslint-disable import/no-duplicates -- the linter takes the first of these for the second: they are the app's and the website's */
import ArenaApp from '../../../app/(tabs)/versus';
import ArenaWeb from '../../../app/(tabs)/versus.web';
/* eslint-enable import/no-duplicates */

const mockPush = jest.fn();
let mockArea = { width: 390, height: 780, ready: true };
const mockBatman = { id: '69', name: 'Batman', portrait_url: null, image_url: null };
const mockJoker = { id: '370', name: 'Joker', portrait_url: null, image_url: null };
const mockHulk = { id: '332', name: 'Hulk', portrait_url: null, image_url: null };
const mockSuperman = { id: '644', name: 'Superman', portrait_url: null, image_url: null };

jest.mock('react-native-reanimated', () => {
  const same = <T,>(x: T) => x;
  // `FadeIn.duration(200).delay(40)`, however many there are of them.
  const chain: object = new Proxy({}, { get: () => () => chain });
  return {
    ...jest.requireActual('react-native-reanimated/mock'),
    Easing: { out: same, in: same, inOut: same, bezier: () => same, cubic: same, ease: same },
    FadeIn: chain,
    cubicBezier: () => 'ease',
    useReducedMotion: () => true,
  };
});
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('expo-image', () => ({ Image: Object.assign(() => null, { prefetch: jest.fn() }) }));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  selectionAsync: jest.fn(),
  ImpactFeedbackStyle: {},
}));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 50, bottom: 30, left: 0, right: 0 }),
}));
jest.mock('../../../src/lib/supabase', () => ({ supabase: { from: jest.fn() } }));
jest.mock('../../../src/hooks/useStageArea', () => ({
  useStageArea: () => mockArea,
}));
jest.mock('../../../src/hooks/useGameSound', () => ({
  useGameSound: () => ({ sound: false, toggleSound: jest.fn() }),
}));
jest.mock('../../../src/hooks/useScreenChrome', () => ({ useScreenChrome: jest.fn() }));
jest.mock('../../../src/hooks/useStableTopInset', () => ({ useStableTopInset: () => 50 }));
jest.mock('../../../src/hooks/useDailyStreak', () => ({ useDailyStreak: () => 3 }));
jest.mock('../../../src/hooks/useWeek', () => ({
  useWeek: () => ({ week: null, fresh: null, refresh: jest.fn() }),
}));
jest.mock('../../../src/hooks/useVersusHub', () => ({
  useVersusHub: () => ({
    matchup: { heroA: mockBatman, heroB: mockJoker },
    hookText: null,
    takesCount: 4,
    iconicPool: [mockHulk, mockSuperman],
    loading: false,
    mostFeared: [{ id: '204', name: 'Darkseid', fearedBy: 394, portrait_url: null }],
  }),
}));
jest.mock('../../../src/hooks/useDiscoveryRows', () => ({
  useDiscoveryRows: () => ({
    rivalries: [{ a: mockBatman, b: mockJoker }],
    dream: [{ a: mockHulk, b: mockSuperman }],
    goliath: [{ a: mockJoker, b: mockHulk }],
    settled: true,
  }),
}));
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQuery: ({ enabled }: { enabled?: boolean }) =>
    enabled ? { data: [mockHulk], isPending: false } : { data: undefined, isPending: true },
}));
// They have tests of their own. What matters here is that they are on the page.
jest.mock('../../../src/components/debate/DebateStage', () => ({
  DebateStage: (props: { takes: number; onOpen: () => void }) => {
    const { Text } = jest.requireActual('react-native');
    return <Text onPress={props.onOpen}>{`the debate, ${props.takes} takes`}</Text>;
  },
}));
jest.mock('../../../src/components/debate/TodayStrip', () => ({
  TodayStrip: ({ streak }: { streak: number }) => {
    const { Text } = jest.requireActual('react-native');
    return <Text>{`today's three, ${streak} days`}</Text>;
  },
}));
jest.mock('../../../src/components/web/SeoHead', () => ({ SeoHead: () => null }));
jest.mock('../../../src/components/web/PageEndCap', () => ({ PageEndCap: () => null }));
jest.mock('../../../src/components/web/TopBar', () => ({ TOPBAR_HEIGHT: 64 }));
jest.mock('../../../src/components/vs/VsClash', () => ({ VsClash: () => null }));

/** What something is printed on: the nearest thing behind it with a colour of its own. */
const under = (node: { parent: unknown; props: { style?: unknown } } | null): unknown => {
  for (let at = node; at; at = at.parent as typeof node) {
    const { backgroundColor } = (StyleSheet.flatten(at.props.style as ViewStyle) ??
      {}) as ViewStyle;
    if (backgroundColor) return backgroundColor;
  }
  return null;
};
const went = () => mockPush.mock.calls.at(-1)?.[0];

describe.each([
  ['the website', ArenaWeb],
  ['the app', ArenaApp],
])('the Arena on %s', (_, Arena) => {
  beforeEach(() => {
    mockPush.mockClear();
    render(<Arena />);
  });

  it("has today's debate, what people said about it, and the rest of today", () => {
    fireEvent.press(screen.getByText('the debate, 4 takes'));
    expect(went()).toBe('/compare/69/370');
    expect(screen.getByText("today's three, 3 days")).toBeTruthy();
  });

  it('has all three kinds of fight', () => {
    expect(screen.getByLabelText('Batman or Joker?')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Marvel against DC'));
    fireEvent.press(screen.getByLabelText('Hulk or Superman?'));
    expect(went()).toBe('/compare/332/644');
    fireEvent.press(screen.getByLabelText('David and Goliath'));
    expect(screen.getByLabelText('Joker or Hulk?')).toBeTruthy();
  });

  it('has everybody somebody fights, and anybody else after them', () => {
    fireEvent.press(screen.getByLabelText('Who beats Batman?'));
    expect(screen.getByLabelText('Batman or Hulk?')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Choose who fights Batman'));
    expect(went()).toBe('/compare/69/pick?name=Batman');
  });

  it('has the fights to look through on the beige, and the debate on the dark', () => {
    expect(under(screen.getByText('The greatest rivalries'))).toBe(SURFACE.paper);
    expect(under(screen.getByText("today's three, 3 days"))).toBe(SURFACE.paper);
    expect(under(screen.getByText('the debate, 4 takes'))).not.toBe(SURFACE.paper);
  });

  it('has villains to choose somebody for', () => {
    fireEvent.press(screen.getByText('Darkseid'));
    expect(went()).toBe('/compare/204/pick?name=Darkseid');
  });
});

describe('fights of your own', () => {
  beforeEach(() => mockPush.mockClear());

  it('are two you are given, two you choose, or two whole teams on the website', () => {
    mockArea = { width: 1440, height: 860, ready: true };
    render(<ArenaWeb />);
    const pair = () => screen.getAllByLabelText(/^Swap /).map((e) => e.props.accessibilityLabel);
    expect(pair()).toHaveLength(2);
    expect(screen.getByLabelText('Deal another two')).toBeTruthy();
    fireEvent.press(screen.getByText('Settle it'));
    expect(went()).toMatch(/^\/compare\/[^/]+\/[^/]+$/);
    fireEvent.press(screen.getByText('Choose both yourself'));
    expect(went()).toBe('/compare/pick');
    fireEvent.press(screen.getByText('Build two teams'));
    expect(went()).toBe('/compare/pick?mode=team');
    fireEvent.press(screen.getAllByLabelText(/ vs /)[0]);
    expect(went()).toMatch(/^\/versus\/team\/.+-vs-.+/);
  });

  it('are there in the app too', () => {
    render(<ArenaApp />);
    expect(screen.getByLabelText('Deal a different clash')).toBeTruthy();
  });
});
