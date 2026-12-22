import picture from '../../api/picture';

/** Asks for a character's picture, with this in the database, and says what came back. */
async function ask(id: string, image_url?: string | null) {
  const lookedUp = jest.fn(async () => ({
    ok: true,
    json: async () => (image_url === undefined ? [] : [{ image_url }]),
  }));
  global.fetch = lookedUp as unknown as typeof fetch;
  const sent: { code?: number; to?: string } = {};
  await picture(
    { query: { id } },
    {
      setHeader: () => {},
      redirect: (code, to) => Object.assign(sent, { code, to }),
      status: (code) => ({ send: () => Object.assign(sent, { code }) }),
    },
  );
  return { ...sent, lookedUp: lookedUp.mock.calls.length };
}

describe('/api/picture', () => {
  it('sends a character we keep a copy of to the copy, without looking them up', async () => {
    expect(await ask('69')).toEqual({ code: 302, to: '/backup/painting/69.avif', lookedUp: 0 });
  });

  it('sends anybody else to their ordinary picture', async () => {
    const { code, to } = await ask('cv-999999', 'https://comicvine.gamespot.com/a/b/1/2-x.jpg');
    expect(code).toBe(302);
    expect(to).toMatch(/^https:\/\/comicvine\.gamespot\.com\//);
  });

  it('never sends anybody back to Cloudinary, or anywhere that is not https', async () => {
    expect((await ask('cv-999999', 'https://res.cloudinary.com/x/y.jpg')).code).toBe(404);
    expect((await ask('cv-999999', 'http://example.com/y.jpg')).code).toBe(404);
    expect((await ask('cv-999999', 'not an address')).code).toBe(404);
  });

  it('goes by the host of the address, not by a mention of Cloudinary in it', async () => {
    const { code } = await ask('cv-999999', 'https://example.com/res.cloudinary.com/y.jpg');
    expect(code).toBe(302);
  });

  it('has nothing for somebody unknown, and refuses what is not an id', async () => {
    expect((await ask('cv-999999')).code).toBe(404);
    expect(await ask('../secret')).toEqual({ code: 400, lookedUp: 0 });
  });
});
