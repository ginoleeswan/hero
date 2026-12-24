/** @jest-environment node */
import sharp from 'sharp';
import { cut } from '../../scripts/art/icons/cut';
import { keyFor, words, KEYS, type Rgb } from '../../scripts/art/icons/sheet';
import { decide, queue, taken, TRIES, type State } from '../../scripts/art/icons/state';
import { canBe } from '../../scripts/art/icons/faces';
import { inOrder, outsider, personOf, type Person } from '../../scripts/art/icons/who';

const person = (id: string, more: Partial<Person> = {}): Person => ({
  id,
  name: `Name ${id}`,
  gender: null,
  hair: null,
  eyes: null,
  painted: true,
  painting: null,
  picture: null,
  fame: 0,
  ...more,
});

describe('a sheet, cut up', () => {
  const SIDE = 900;
  /** A made-up sheet: a head is a circle of one colour, drawn soft at the edge. */
  const sheet = async (ground: string, shapes: string) =>
    sharp(
      Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${SIDE}" height="${SIDE}"><rect width="100%" height="100%" fill="${ground}"/>${shapes}</svg>`,
      ),
    )
      .png()
      .toBuffer();
  const head = (at: number, fill: string, r = 90) =>
    `<circle cx="${150 + (at % 3) * 300}" cy="${150 + Math.floor(at / 3) * 300}" r="${r}" fill="${fill}"/>`;
  const nine = Array.from({ length: 9 }, (_, i) => i);
  const look = async (icon: Buffer) => {
    const { data, info } = await sharp(icon).raw().toBuffer({ resolveWithObject: true });
    const at = (x: number, y: number) => [
      ...data.subarray((y * info.width + x) * 4, (y * info.width + x) * 4 + 4),
    ];
    return { data, info, at };
  };

  it('gives every head a frame of its own, the same size and on the same line', async () => {
    const small = nine.map((i) => head(i, '#884422', 60 + i * 5)).join('');
    const icons = await cut(await sheet('#fa06f8', small));
    expect(icons.map((i) => [i.at, i.flaw])).toEqual(nine.map((i) => [i, null]));
    for (const { icon } of icons) {
      const { info, at } = await look(icon as Buffer);
      expect([info.width, info.height, info.channels]).toEqual([400, 400, 4]);
      expect(at(200, 200)).toEqual([0x88, 0x44, 0x22, 255]);
      expect(at(200, 20)[3]).toBe(0);
      expect(at(200, 40)[3]).toBe(255);
      expect(at(200, 360)[3]).toBe(255);
      expect(at(200, 380)[3]).toBe(0);
    }
  });

  it('keeps white hair white, with none of the ground left round it', async () => {
    const gap = '<rect x="140" y="120" width="1.4" height="14" fill="#ff00ff"/>';
    const [first] = await cut(await sheet('#ff00ff', head(0, '#f4f4f4') + gap), 1);
    const { data } = await look(first.icon as Buffer);
    let pink = 0;
    for (let i = 0; i < data.length; i += 4)
      if (data[i + 3] > 20 && data[i] - data[i + 1] > 30) pink++;
    expect(pink).toBe(0);
  });

  it('says so when somebody is missing, joined on or cut off', async () => {
    const bridge = '<rect x="150" y="430" width="300" height="40" fill="#222222"/>';
    const shapes = `${head(0, '#222222')}${bridge}${head(3, '#222222')}${head(4, '#222222')}${head(8, '#222222', 150)}`;
    const flaws = (await cut(await sheet('#00ff00', shapes))).map((i) => i.flaw);
    expect(flaws[0]).toBeNull();
    expect(flaws[1]).toBe('Nothing was drawn here');
    expect([flaws[3], flaws[4]]).toContain('Joined to the one beside it');
    expect(flaws[8]).toBe('Runs off the edge');
  });

  it('will not guess at a sheet that is on a picture and not a colour', async () => {
    const stripes = nine
      .map((i) => `<rect y="${i * 100}" width="900" height="50" fill="hsl(${i * 40} 80% 50%)"/>`)
      .join('');
    await expect(cut(await sheet('#ffffff', stripes))).rejects.toThrow('flat colour');
  });
});

describe('what is sent', () => {
  it('is on a colour nobody is wearing', () => {
    const pink: Rgb[] = Array.from({ length: 50 }, () => [240, 30, 220]);
    const grass: Rgb[] = Array.from({ length: 9 }, () => [40, 230, 50]);
    expect(keyFor(pink).name).not.toBe('magenta');
    expect(keyFor([...pink, ...grass]).name).toBe('blue');
    expect(keyFor([]).name).toBe('magenta');
  });

  it('has nobody’s name in it, and what is known of how they look', () => {
    const text = words(
      'STYLE',
      [person('a', { name: 'Zatanna Zatara', hair: 'Black' }), person('b', { name: 'Vixen' })],
      KEYS[0],
    );
    expect(text).toContain('STYLE');
    expect(text).toContain(KEYS[0].hex);
    expect(text).toMatch(/black hair/i);
    expect(text).not.toMatch(/Zatanna|Zatara|Vixen/);
  });
});

describe('who is drawn, and when', () => {
  it('starts with whoever is best known, and then the best known families', () => {
    const people = [
      person('far', { fame: 5 }),
      person('nobody', { fame: 1 }),
      person('aunt', { fame: 5 }),
      person('lead', { fame: 60 }),
      person('famous', { fame: 90 }),
    ];
    const ties = [
      { hero_id: 'famous', related_hero_id: 'aunt' },
      { hero_id: 'nobody', related_hero_id: 'far' },
    ];
    const order = inOrder(ties, people).map((p) => p.id);
    expect(order).toEqual(['famous', 'lead', 'aunt', 'far', 'nobody']);
  });

  it('does not take one of the stamped paintings for a painting', () => {
    const row = { id: '717', name: 'x', portrait_url: 'https://x/p.png', image_url: null };
    expect(personOf({ ...row, id: 'someone' } as never).painted).toBe(true);
    expect(personOf(row as never).painted).toBe(false);
  });

  it('never goes by a picture that could be a photograph of an actor', () => {
    const row = {
      id: 'x',
      name: 'x',
      portrait_url: 'https://x/p.png',
      image_url: 'https://x/i.jpg',
    };
    const from = (publisher: string) => outsider({ ...row, publisher } as never).picture;
    expect(from('Marvel')).toBe('https://x/i.jpg');
    expect(from('Game of Thrones')).toBeNull();
  });

  it('only counts on a painting when there is room to fetch one', () => {
    const p = person('nobody-here', { picture: null, painting: 'https://x/p.png' });
    expect(canBe(p, false)).toBe(false);
    expect(canBe(p, true)).toBe(true);
  });

  it('never asks for somebody twice while they are out, waiting or done', () => {
    const state: State = {
      sheets: [
        { n: 1, ids: ['out'], task: 't', now: 'drawing', credits: 9 },
        { n: 2, ids: ['lost'], task: null, now: 'unsure', credits: 0 },
        { n: 3, ids: ['never'], task: null, now: 'refused', credits: 0 },
      ],
      people: {
        kept: { now: 'kept', tries: 1, flaw: null },
        look: { now: 'look', tries: 1, flaw: null },
        redo: { now: 'again', tries: 1, flaw: null },
      },
    };
    expect([...taken(state)].sort()).toEqual(['kept', 'look', 'lost', 'out']);
    const all = ['new', 'out', 'lost', 'never', 'kept', 'look', 'redo'].map((id) => ({ id }));
    expect(queue(state, all).map((p) => p.id)).toEqual(['redo', 'new', 'never']);
  });

  it('gives up on somebody who has been turned down often enough', () => {
    const state: State = {
      sheets: [],
      people: {
        a: { now: 'look', tries: 1, flaw: null },
        b: { now: 'look', tries: TRIES, flaw: null },
        c: { now: 'look', tries: 1, flaw: null },
        d: { now: 'kept', tries: 1, flaw: null },
      },
    };
    for (const id of ['a', 'b', 'd']) decide(state, id, 'again');
    decide(state, 'c', 'keep');
    expect(Object.values(state.people).map((p) => p.now)).toEqual(['again', 'out', 'kept', 'kept']);
  });
});
