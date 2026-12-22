import { askForRoom, PER_PICTURE, STOP_AT, weigh } from '../../scripts/cloudinary/allowance';

const usage = (used: number, limit = 25) => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ credits: { usage: used, limit } }),
  }) as unknown as typeof fetch;
};

describe('weigh', () => {
  it('counts a thousand conversions as one credit', () => {
    expect(weigh({ used: 5, limit: 25 }, 5000)).toEqual({ ok: true, now: 0.2, after: 0.4 });
  });

  it('lets a job end on the line and not past it', () => {
    const used = 25 * STOP_AT - 1;
    expect(weigh({ used, limit: 25 }, 1000).ok).toBe(true);
    expect(weigh({ used, limit: 25 }, 1001).ok).toBe(false);
  });
});

describe('askForRoom', () => {
  const real = global.fetch;
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
  });
  afterEach(() => {
    global.fetch = real;
    jest.restoreAllMocks();
  });

  it('lets a small job through when there is room', async () => {
    usage(5.25);
    await expect(askForRoom(50, [])).resolves.toBeUndefined();
  });

  it('stops a job that would go past the line, before anything is sent', async () => {
    usage(5.25);
    const tooMany = Math.ceil(((25 * STOP_AT - 5.25) * 1000) / PER_PICTURE) + 1;
    await expect(askForRoom(tooMany, [])).rejects.toThrow('nothing was sent');
  });

  it('stops everything when the account is already over', async () => {
    usage(28.36);
    await expect(askForRoom(1, [])).rejects.toThrow('113%');
  });

  it('goes ahead only when somebody says so', async () => {
    usage(28.36);
    await expect(askForRoom(1, ['--over-allowance'])).resolves.toBeUndefined();
  });

  it('does not send blind when the usage cannot be read', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValue({ ok: false, status: 420 }) as unknown as typeof fetch;
    await expect(askForRoom(1, [])).rejects.toThrow('420');
  });

  it('asks nothing when there is nothing to send', async () => {
    global.fetch = jest.fn() as unknown as typeof fetch;
    await askForRoom(0, []);
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
