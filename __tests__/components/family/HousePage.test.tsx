// Everything the page of a family says or lets you do has to be somewhere on it, without
// anybody having to press anything to find out who is who.
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { HousePage } from '../../../src/components/web/house/HousePage';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => '/house/targaryen',
  Link: 'Link',
}));
jest.mock('../../../src/components/ui/Sheet', () => ({
  Sheet: ({ visible, label, children }: { visible: boolean; label: string; children: object }) => {
    const { View } = jest.requireActual('react-native');
    return visible ? <View aria-label={label}>{children}</View> : null;
  },
}));
jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn() }));
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-symbols', () => ({ SymbolView: 'SymbolView' }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../../src/lib/supabase', () => ({ supabase: { from: jest.fn(), rpc: jest.fn() } }));
const mockHouses = [
  { slug: 'targaryen', name: 'House Targaryen', universe: 'Game of Thrones', words: null, memberCount: 55, sigil_tint: null }, // prettier-ignore
  { slug: 'stark', name: 'House Stark', universe: 'Game of Thrones', words: 'Winter is Coming', memberCount: 15, sigil_tint: null }, // prettier-ignore
  { slug: 'wayne', name: 'House Wayne', universe: 'DC Comics', words: null, memberCount: 15, sigil_tint: null }, // prettier-ignore
];
jest.mock('../../../src/hooks/useHouseList', () => ({
  useHouseList: () => ({ houses: mockHouses, isLoading: false }),
}));

const mockKin = jest.fn();
jest.mock('../../../src/hooks/useFamilyWalk', () => ({
  useKin: (id: string | null) => mockKin(id),
}));
jest.mock('../../../src/components/web/character/FamilyWalk', () => ({
  FamilyWalk: ({
    start,
    family,
    onClose,
    onMeet,
  }: {
    start: { name: string };
    family: unknown[];
    onClose: (at: object) => void;
    onMeet: (who: object) => void;
  }) => {
    // prettier-ignore
    const { Text, View } = jest.requireActual('react-native');
    return (
      <View aria-label={`${start.name}, ${family.length} relatives`}>
        <Text onPress={() => onClose({ id: 'aegon2' })}>Close at Aegon</Text>
        <Text onPress={() => onMeet({ id: 'aegon2' })}>Meet Aegon</Text>
      </View>
    );
  },
}));

const who = (id: string, name: string, gender: string, reign: [string, string] | null = null) => ({
  id,
  name,
  gender,
  avatar_url: null,
  portrait_url: null,
  image_url: null,
  image_md_url: null,
  birth_date: null,
  death_date: null,
  status: null,
  role: null,
  reign_start: reign?.[0] ?? null,
  reign_end: reign?.[1] ?? null, // prettier-ignore
});
const RHAENYRA = 'h_1c4b0581-3f25-41a1-a000-1d9aa9b61329';
const members = [
  who(RHAENYRA, 'Rhaenyra Targaryen', 'Female', ['129 AC', '130 AC']),
  who('viserys', 'Viserys I Targaryen', 'Male', ['103 AC', '129 AC']),
  who('aegon2', 'Aegon II Targaryen', 'Male', ['129 AC', '131 AC']),
  who('aegon3', 'Aegon III Targaryen', 'Male', ['131 AC', '157 AC']),
  who('alicent', 'Alicent Hightower', 'Female'),
  who('daemon', 'Daemon Targaryen', 'Male'),
];
const link = (hero_id: string, related_hero_id: string, relation: string, role: string) => ({ hero_id, related_hero_id, relation, role, modifiers: [] }); // prettier-ignore
const links = [
  link(RHAENYRA, 'viserys', 'parent', 'father'),
  link('aegon2', 'viserys', 'parent', 'father'),
  link('aegon2', 'alicent', 'parent', 'mother'),
  link('viserys', 'alicent', 'spouse', 'second wife'),
  link('aegon3', RHAENYRA, 'parent', 'mother'),
  link('aegon3', 'daemon', 'parent', 'father'),
  link(RHAENYRA, 'daemon', 'spouse', 'husband'),
];
const data = {
  house: { slug: 'targaryen', name: 'House Targaryen', universe: 'Game of Thrones', words: 'Fire and Blood', seat: 'Dragonstone', blurb: 'Dragonlords of old Valyria.', sigil_tint: '#8c1515' }, // prettier-ignore
  members,
  links,
  focusId: RHAENYRA,
  relativesFrom: () => [{}, {}, {}],
  dynasty: { crowned: 4, span: '103–157 AC' },
};

const onAsk = jest.fn();
const page = (props = {}, width = 390) =>
  render(<HousePage data={data as never} area={{ width, height: 844 }} asked={null} withId={null} onAsk={onAsk} {...props} />); // prettier-ignore
const answer = () => screen.getByText(/ is .*’s /);

beforeAll(() => {
  Object.assign(globalThis, {
    document: { getElementById: () => null },
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  });
});
beforeEach(() => {
  jest.clearAllMocks();
  mockKin.mockReturnValue({ family: [{}, {}], lost: false });
});

describe('a family’s page', () => {
  it('says who they are', async () => {
    await page();
    for (const said of [
      'House Targaryen',
      '“Fire and Blood”',
      'Dragonlords of old Valyria.',
      /6 people/,
      /4 on the throne/,
      /Dragonstone/,
    ])
      // prettier-ignore
      expect(screen.getAllByText(said).length).toBeGreaterThan(0);
  });

  it('has everybody on the tree, with whose child they are or when they ruled', async () => {
    await page();
    for (const said of [
      'Rhaenyra',
      'Viserys I',
      'Aegon II',
      'Aegon III',
      'Alicent Hightower',
      'Daemon',
    ])
      // prettier-ignore
      expect(screen.getAllByText(said).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/103–129/).length).toBeGreaterThan(0);
  });

  it('finds anybody on the tree by their face at the top', async () => {
    await page();
    await act(async () =>
      fireEvent(screen.getByLabelText('Rhaenyra. Find them on the tree'), 'click'),
    );
    expect(onAsk).toHaveBeenLastCalledWith(RHAENYRA, null);
  });

  it('has an answer to how two of them are related before anybody asks', async () => {
    await page();
    expect(answer()).toBeTruthy();
  });

  it('finds the one person a link was about', async () => {
    await page({ asked: 'aegon3' });
    expect(screen.getByText('Find Aegon III on the tree')).toBeTruthy();
  });

  it('answers about whoever the link was about', async () => {
    await page({ asked: 'aegon3', withId: 'viserys' });
    // At the top, and where it can be asked about another two.
    expect(screen.getAllByText('Viserys I is Aegon III’s grandfather')).toHaveLength(2);
    expect(screen.getAllByText('Show me on the tree')).toHaveLength(2);
    expect(screen.getByText('By way of')).toBeTruthy();
  });

  it('changes either of them for anybody else, and puts that in the address', async () => {
    await page({ asked: 'aegon3', withId: 'viserys' });
    await act(async () => fireEvent.press(screen.getAllByText('Change')[1]));
    await act(async () => fireEvent.press(within(screen.getByLabelText('Choose somebody')).getByText('Aegon II Targaryen'))); // prettier-ignore
    expect(screen.getByText(/Aegon II is Aegon III’s .*uncle/)).toBeTruthy();
    expect(onAsk).toHaveBeenLastCalledWith('aegon3', 'aegon2');
  });

  it('asks about whoever is in between instead, and the same two the other way round', async () => {
    await page({ asked: 'aegon3', withId: 'viserys' });
    await act(async () => fireEvent.press(screen.getByText('Swap them round')));
    expect(screen.getByText('Aegon III is Viserys I’s grandson')).toBeTruthy();
    expect(onAsk).toHaveBeenLastCalledWith('viserys', 'aegon3');
    await act(async () => fireEvent.press(screen.getByLabelText(/^How is .* related to Viserys I Targaryen\?$/))); // prettier-ignore
    expect(onAsk.mock.lastCall![0]).toBe('viserys');
    expect(onAsk.mock.lastCall![1]).not.toBe('aegon3');
  });

  it('can be walked through from where one of them stands', async () => {
    await page();
    await act(async () => fireEvent.press(screen.getByText('Rhaenyra’s own tree')));
    expect(await screen.findByLabelText('Rhaenyra Targaryen, 2 relatives')).toBeTruthy();
    // Back on this tree at whoever they had got to.
    await act(async () => fireEvent.press(screen.getByText('Close at Aegon')));
    expect(screen.queryByLabelText(/relatives$/)).toBeNull();
    expect(onAsk).toHaveBeenLastCalledWith('aegon2', null);
  });

  it('is walked through all the same when the rest of a family does not come', async () => {
    mockKin.mockReturnValue({ family: null, lost: true });
    await page();
    await act(async () => fireEvent.press(screen.getByText('Rhaenyra’s own tree')));
    expect(await screen.findByLabelText('Rhaenyra Targaryen, 3 relatives')).toBeTruthy();
    await act(async () => fireEvent.press(screen.getByText('Meet Aegon')));
    expect(mockPush).toHaveBeenLastCalledWith('/character/aegon2');
  });

  it('says who ruled, and for how long', async () => {
    await page();
    expect(screen.getByText('On the throne')).toBeTruthy();
    expect(screen.getAllByText('26 years')).toHaveLength(2);
  });

  it('leaves out the throne when it was some other family’s', async () => {
    await page({ data: { ...data, house: { ...data.house, name: 'House Hightower' } } });
    expect(screen.queryByText('On the throne')).toBeNull();
    expect(screen.queryByText(/on the throne/)).toBeNull();
  });

  it('goes on to the other families, and to all of them', async () => {
    await page();
    fireEvent.press(screen.getByLabelText('House Stark, 15 people'));
    expect(mockPush).toHaveBeenLastCalledWith('/house/stark');
    fireEvent.press(screen.getByText('All of the families'));
    expect(mockPush).toHaveBeenLastCalledWith('/house');
  });

  it('says all of the same things on a wide screen', async () => {
    await page({}, 1440);
    expect(answer()).toBeTruthy();
    expect(screen.getAllByText('26 years')).toHaveLength(2);
  });
});
