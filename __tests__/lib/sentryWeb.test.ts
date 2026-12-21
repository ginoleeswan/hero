// The web Sentry module fetches its SDK on demand; these pin the two promises that
// makes: no DSN means no SDK at all, and errors raised while it loads are not lost.
const mockSdk = { init: jest.fn(), captureException: jest.fn(), setTag: jest.fn() };
const mockLoaded = jest.fn();
jest.mock('@sentry/react-native', () => {
  mockLoaded();
  return mockSdk;
});

type Mod = typeof import('../../src/lib/sentry.web');
const flush = () => new Promise((resolve) => setImmediate(resolve));

function load(dsn: string | undefined): Mod {
  jest.resetModules();
  jest.clearAllMocks();
  const env = process.env as Record<string, string | undefined>;
  if (dsn) env.EXPO_PUBLIC_SENTRY_DSN = dsn;
  else delete env.EXPO_PUBLIC_SENTRY_DSN;
  env.NODE_ENV = 'production';
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- re-evaluated per DSN
  return require('../../src/lib/sentry.web') as Mod;
}

describe('sentry.web', () => {
  const saved = { ...process.env };
  const hadWindow = 'window' in globalThis;
  beforeAll(() => {
    if (!hadWindow) (globalThis as Record<string, unknown>).window = globalThis;
  });
  afterAll(() => {
    process.env = saved;
    if (!hadWindow) delete (globalThis as Record<string, unknown>).window;
  });

  it('never loads the SDK without a DSN', async () => {
    const sentry = load(undefined);
    sentry.initSentry();
    sentry.captureException(new Error('x'));
    sentry.setSentryTag('route', '/explore');
    await flush();
    expect(mockLoaded).not.toHaveBeenCalled();
  });

  it('reports an error raised before the SDK has arrived, after init', async () => {
    const sentry = load('https://key@example.ingest.sentry.io/1');
    const error = new Error('early');
    sentry.initSentry();
    sentry.initSentry();
    sentry.captureException(error, { kind: 'boundary' });
    expect(mockSdk.captureException).not.toHaveBeenCalled();
    await flush();
    expect(mockSdk.init).toHaveBeenCalledTimes(1);
    expect(mockSdk.captureException).toHaveBeenCalledWith(error, { extra: { kind: 'boundary' } });
    expect(mockSdk.init.mock.invocationCallOrder[0]).toBeLessThan(
      mockSdk.captureException.mock.invocationCallOrder[0],
    );
  });
});
