import { isAdmin, isServer, refused } from '../../supabase/functions/_shared/caller';

const SERVICE = 'the-service-key';
const jwt = (role: string) => `x.${Buffer.from(JSON.stringify({ role })).toString('base64')}.sig`;
const call = (token?: string) =>
  ({
    headers: { get: (k: string) => (k === 'Authorization' && token ? `Bearer ${token}` : null) },
  }) as unknown as Request;

const fetchMock = jest.fn();
const realFetch = global.fetch;
const reply = (ok: boolean, body: unknown = null) => ({ ok, json: async () => body });

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  (globalThis as { Deno?: unknown }).Deno = {
    env: { get: (k: string) => (k === 'SUPABASE_URL' ? 'https://db' : SERVICE) },
  };
});
afterAll(() => {
  global.fetch = realFetch;
  delete (globalThis as { Deno?: unknown }).Deno;
});

describe('isServer', () => {
  it('accepts the service key without asking anybody', async () => {
    expect(await isServer(call(SERVICE))).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses no key, the public key and a member, without asking anybody', async () => {
    for (const t of [undefined, 'sb_publishable_x', jwt('anon'), jwt('authenticated')])
      expect(await isServer(call(t))).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('believes a service claim only when the database accepts the token', async () => {
    fetchMock.mockResolvedValueOnce(reply(true));
    expect(await isServer(call(jwt('service_role')))).toBe(true);
    fetchMock.mockResolvedValueOnce(reply(false));
    expect(await isServer(call(jwt('service_role')))).toBe(false);
    fetchMock.mockRejectedValueOnce(new Error('down'));
    expect(await isServer(call(jwt('service_role')))).toBe(false);
  });

  it('refuses everybody when its own key is missing', async () => {
    (globalThis as { Deno?: unknown }).Deno = { env: { get: () => undefined } };
    expect(await isServer(call(''))).toBe(false);
    expect(await isServer(call(SERVICE))).toBe(false);
  });
});

describe('isAdmin', () => {
  it('accepts the server and an admin', async () => {
    expect(await isAdmin(call(SERVICE))).toBe(true);
    fetchMock
      .mockResolvedValueOnce(reply(true, { id: 'u1' }))
      .mockResolvedValueOnce(reply(true, [{ is_admin: true }]));
    expect(await isAdmin(call(jwt('authenticated')))).toBe(true);
  });

  it.each([
    ['a member', [reply(true, { id: 'u1' }), reply(true, [{ is_admin: false }])]],
    ['a member with no profile', [reply(true, { id: 'u1' }), reply(true, [])]],
    ['an expired session', [reply(false)]],
    ['a failed profile read', [reply(true, { id: 'u1' }), reply(false)]],
  ])('refuses %s', async (_, replies) => {
    replies.forEach((r) => fetchMock.mockResolvedValueOnce(r));
    expect(await isAdmin(call(jwt('authenticated')))).toBe(false);
  });
});

it('answers everybody else with a 403', () => {
  const made: unknown[] = [];
  const real = global.Response;
  global.Response = function (...a: unknown[]) {
    made.push(...a);
  } as unknown as typeof Response;
  refused();
  global.Response = real;
  expect(made[1]).toMatchObject({ status: 403 });
});
