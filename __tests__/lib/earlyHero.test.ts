import { heroImageSource } from '../../src/constants/heroImages';
import { HERO_ROW_SELECT } from '../../src/lib/db/heroes/columns';
import { BESIDE } from '../../src/lib/character/opening';
import { earlyHeroScript, NO_PORTRAIT_FROM, takeEarlyHeroRow } from '../../src/lib/earlyHero';

const PORTRAIT =
  'https://res.cloudinary.com/dgrsb5o4p/image/upload/v1780864432/hero-portraits/620.png';

interface FakeLink {
  rel?: string;
  as?: string;
  href?: string;
  setAttribute: jest.Mock;
}

/** Runs the inline script the way a browser would, against a fake page. */
async function runScript(
  pathname: string,
  response: { ok: boolean; body?: unknown } | Error,
  innerWidth = 390,
) {
  const links: FakeLink[] = [];
  const fetchMock = jest.fn((_url: string, _init: { headers: Record<string, string> }) =>
    response instanceof Error
      ? Promise.reject(response)
      : Promise.resolve({ ok: response.ok, json: () => Promise.resolve(response.body) }),
  );
  const win: Pick<Window, '__earlyHero'> & { fetch: unknown; innerWidth: number } = {
    fetch: fetchMock,
    innerWidth,
  };
  const doc = {
    createElement: () => ({ setAttribute: jest.fn() }),
    head: { appendChild: (l: FakeLink) => links.push(l) },
  };
  new Function(
    'window',
    'location',
    'document',
    'fetch',
    earlyHeroScript('https://db.test', 'sb_publishable_x'),
  )(win, { pathname }, doc, fetchMock);
  await win.__earlyHero?.row;
  await Promise.resolve();
  return { win, links, fetchMock };
}

describe('earlyHeroScript', () => {
  it('asks for exactly the row getHeroById would, with no header that forces a preflight', async () => {
    const { fetchMock, win } = await runScript('/character/cv-12', { ok: true, body: {} });
    const [url, init] = fetchMock.mock.calls[0];
    const params = new URL(url).searchParams;
    expect(params.get('select')).toBe(HERO_ROW_SELECT);
    expect(params.get('id')).toBe('eq.cv-12');
    expect(params.get('apikey')).toBe('sb_publishable_x');
    expect(Object.keys(init.headers)).toEqual(['Accept']);
    expect(win.__earlyHero?.id).toBe('cv-12');
  });

  it.each(['/', '/explore', '/character', '/character/620/edit', '/title/tmdb:603'])(
    'does nothing on %s',
    async (pathname) => {
      const { fetchMock, win } = await runScript(pathname, { ok: true, body: {} });
      expect(fetchMock).not.toHaveBeenCalled();
      expect(win.__earlyHero).toBeUndefined();
    },
  );

  it('leaves the portrait alone on a wide screen, which stands them up out of it instead', async () => {
    const body = { id: '620', portrait_url: PORTRAIT };
    const { links, fetchMock } = await runScript('/character/620', { ok: true, body }, 1440);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(links).toHaveLength(0);
    expect(NO_PORTRAIT_FROM).toBe(BESIDE);
  });

  it('preloads the same portrait address the page will use, so it is not downloaded twice', async () => {
    const { links } = await runScript('/character/620', {
      ok: true,
      body: { id: '620', portrait_url: PORTRAIT },
    });
    expect(links).toHaveLength(1);
    expect(links[0]).toMatchObject({ rel: 'preload', as: 'image' });
    expect(links[0].href).toBe(heroImageSource('620', null, PORTRAIT).uri);
  });

  it('leaves portraits from other hosts, and characters without one, to the page', async () => {
    for (const portrait_url of [null, 'https://comicvine.gamespot.com/a/uploads/original/1.jpg']) {
      const { links } = await runScript('/character/1', { ok: true, body: { portrait_url } });
      expect(links).toHaveLength(0);
    }
  });

  it('answers null when the request fails, so the page asks for itself', async () => {
    const missing = await runScript('/character/nope', { ok: false });
    await expect(missing.win.__earlyHero?.row).resolves.toBeNull();
    const offline = await runScript('/character/620', new Error('offline'));
    await expect(offline.win.__earlyHero?.row).resolves.toBeNull();
  });

  it('cannot close its own <script> tag', () => {
    expect(earlyHeroScript('https://db.test/</script>', 'k')).not.toContain('</script>');
  });
});

describe('takeEarlyHeroRow', () => {
  const globalWithWindow = globalThis as unknown as { window?: Partial<Window> };
  const original = globalWithWindow.window;
  const row = { id: '620', name: 'Spider-Man' } as never;

  beforeEach(() => {
    globalWithWindow.window = {
      __earlyHero: { id: '620', at: Date.now(), row: Promise.resolve(row) },
    };
  });
  afterEach(() => {
    globalWithWindow.window = original;
  });

  it('hands the row over once, so a retry or a saved edit reaches the database', async () => {
    await expect(takeEarlyHeroRow('620')).resolves.toBe(row);
    await expect(takeEarlyHeroRow('620')).resolves.toBeNull();
  });

  it('ignores an answer for a different character', async () => {
    await expect(takeEarlyHeroRow('70')).resolves.toBeNull();
  });

  it('ignores an answer that has gone stale', async () => {
    globalWithWindow.window!.__earlyHero!.at = Date.now() - 31_000;
    await expect(takeEarlyHeroRow('620')).resolves.toBeNull();
  });

  it('is null where there is no window (native, pre-rendering)', async () => {
    delete globalWithWindow.window;
    await expect(takeEarlyHeroRow('620')).resolves.toBeNull();
  });
});
