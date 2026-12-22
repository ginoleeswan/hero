import { watchForPerson } from '../../src/lib/visitorSignal';

const mockInsert = jest.fn();
let mockSomebody = true;
jest.mock('../../src/lib/supabase', () => ({
  supabase: { from: (t: string) => ({ insert: (row: unknown) => mockInsert(t, row) }) },
}));
jest.mock('../../src/lib/db/pageViews', () => ({ getSessionId: () => 'browser-1' }));
jest.mock('../../src/lib/visitorContext', () => ({ isSomebody: () => mockSomebody }));

type Listener = (e: unknown) => void;
const listeners = new Map<string, Listener>();
const store = new Map<string, string>();
const was = {
  add: window.addEventListener,
  remove: window.removeEventListener,
  storage: Object.getOwnPropertyDescriptor(globalThis, 'localStorage'),
};
const touch = async (isTrusted = true) => {
  listeners.get('pointerdown')?.({ isTrusted });
  await new Promise((r) => setTimeout(r, 0));
};

describe('watchForPerson', () => {
  beforeEach(() => {
    mockInsert.mockReset().mockResolvedValue({ error: null });
    mockSomebody = true;
    listeners.clear();
    store.clear();
    Object.assign(window, {
      addEventListener: (t: string, f: Listener) => listeners.set(t, f),
      removeEventListener: (t: string) => listeners.delete(t),
    });
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
    });
  });
  afterAll(() => {
    Object.assign(window, { addEventListener: was.add, removeEventListener: was.remove });
    if (was.storage) Object.defineProperty(globalThis, 'localStorage', was.storage);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it('records the first touch once, with nothing but the browser id', async () => {
    watchForPerson();
    await touch();
    await touch();
    expect(mockInsert.mock.calls).toEqual([['visitor_signals', { session_id: 'browser-1' }]]);
    // Recorded: the next page load does not even listen.
    listeners.clear();
    watchForPerson();
    expect(listeners.size).toBe(0);
  });

  it('ignores a touch made up by a script, and anything that is not a visitor', async () => {
    watchForPerson();
    await touch(false);
    mockSomebody = false;
    await touch();
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('tries again later after a failure, but not when it is already recorded', async () => {
    mockInsert.mockResolvedValue({ error: { code: 'PGRST205' } });
    watchForPerson();
    await touch();
    expect(store.size).toBe(0);
    mockInsert.mockResolvedValue({ error: { code: '23505' } });
    watchForPerson();
    await touch();
    expect(store.size).toBe(1);
  });
});
