import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useSocialWeb } from '../../src/hooks/useSocialWeb';

const mockSetParams = jest.fn();
const mockGet = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ setParams: mockSetParams }) }));
jest.mock('../../src/lib/db/heroes/neighborhood', () => ({
  getHeroNeighborhood: (...args: unknown[]) => mockGet(...args),
}));

const NAMES: Record<string, string> = { '69': 'Batman', '370': 'Joker', '309': 'Harley Quinn' };
const open = (id: string) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return renderHook(() => useSocialWeb(id), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
};

describe('going from one web into the next', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGet.mockImplementation((id: string) =>
      Promise.resolve({
        nodes: Object.entries(NAMES).map(([n, name]) => ({ id: n, name, is_subject: n === id })),
        edges: [],
      }),
    );
  });

  it('gets theirs ready as soon as somebody looks at them', async () => {
    const { result } = open('69');
    await waitFor(() => expect(result.current.data).toBeDefined());
    act(() => result.current.look('370'));
    expect(result.current.focus).toBe('370');
    await waitFor(() => expect(mockGet).toHaveBeenCalledWith('370', 40));
  });

  it('keeps the way back, and takes the address along', async () => {
    const { result } = open('69');
    await waitFor(() => expect(result.current.data).toBeDefined());
    act(() => result.current.travel('370'));
    expect(mockSetParams).toHaveBeenCalledWith({ id: '370' });
    await waitFor(() => expect(result.current.drawn).toBe('370'));
    act(() => result.current.travel('309'));
    await waitFor(() => expect(result.current.drawn).toBe('309'));
    expect(result.current.trail.map((t) => t.name)).toEqual(['Batman', 'Joker']);
    act(() => result.current.travel('69'));
    await waitFor(() => expect(result.current.drawn).toBe('69'));
    expect(result.current.trail).toEqual([]);
  });

  it('is not still looking at somebody once it is their web', async () => {
    const { result } = open('69');
    await waitFor(() => expect(result.current.data).toBeDefined());
    act(() => result.current.look('370'));
    act(() => result.current.travel('370'));
    await waitFor(() => expect(result.current.drawn).toBe('370'));
    expect(result.current.focus).toBeNull();
  });
});
