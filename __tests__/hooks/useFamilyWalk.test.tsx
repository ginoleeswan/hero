import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFamilyWalk, type Walker } from '../../src/hooks/useFamilyWalk';
import type { FamilyMember } from '../../src/lib/family/types';

const mockKin = jest.fn();
jest.mock('../../src/lib/db/heroes', () => ({ getKinOf: (id: string) => mockKin(id) }));

const who = (id: string, name: string): Walker => ({ id, name, avatar_url: null, portrait_url: null, shape: 'neutral' }) as Walker; // prettier-ignore
const of = (id: string) => [{ id: `of-${id}` }] as FamilyMember[];
const [BATMAN, DICK, BARBARA] = [who('69', 'Batman'), who('cv-1691', 'Nightwing'), who('63', 'Batgirl')]; // prettier-ignore
const OWN = of('69');
const open = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(() => useFamilyWalk(BATMAN, OWN), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
};

describe('walking through a family', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockKin.mockImplementation((id: string) => Promise.resolve(of(id)));
  });

  it('starts with the family it was given, and asks for nothing', () => {
    const { result } = open();
    expect(result.current).toMatchObject({ who: BATMAN, members: OWN, trail: [], coming: null });
    expect(mockKin).not.toHaveBeenCalled();
  });

  it('stays where it is until the next one’s family has come', async () => {
    let come = (_: FamilyMember[]) => {};
    mockKin.mockImplementation(() => new Promise((done) => (come = done)));
    const { result } = open();
    act(() => result.current.walk(DICK));
    expect(result.current.who).toBe(BATMAN);
    expect(result.current.coming).toMatchObject({ id: 'cv-1691', lost: false });
    await act(async () => come(of('cv-1691')));
    await waitFor(() => expect(result.current.who).toBe(DICK));
    expect(result.current.members).toEqual(of('cv-1691'));
    expect(result.current.coming).toBeNull();
  });

  it('keeps the way back, and goes back along it and not further on', async () => {
    const { result } = open();
    act(() => result.current.walk(DICK));
    await waitFor(() => expect(result.current.who).toBe(DICK));
    act(() => result.current.walk(BARBARA));
    await waitFor(() => expect(result.current.who).toBe(BARBARA));
    expect(result.current.trail.map((t) => t.name)).toEqual(['Batman', 'Nightwing']);
    act(() => result.current.back(0));
    expect(result.current).toMatchObject({ who: BATMAN, members: OWN, trail: [] });
  });

  it('says so when it does not come, stays put, and can be asked again', async () => {
    mockKin.mockRejectedValueOnce(new Error('offline'));
    const { result } = open();
    act(() => result.current.walk(DICK));
    await waitFor(() => expect(result.current.coming?.lost).toBe(true));
    expect(result.current.who).toBe(BATMAN);
    act(() => result.current.walk(DICK));
    await waitFor(() => expect(result.current.who).toBe(DICK));
  });
});
