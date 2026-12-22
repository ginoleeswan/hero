import {
  pictureBackup,
  pictureBackupInScene,
  pictureBackupScript,
} from '../../src/lib/pictureBackup';

const at = (path: string) => `https://res.cloudinary.com/dgrsb5o4p/image/upload/${path}`;

const CASES: [string, string | null][] = [
  [at('f_webp,q_auto,c_limit,w_480/game-figures/hero/69'), '/backup/figure/69.avif'],
  [at('f_webp,q_auto,w_480/game-stickers/sharp/hero/cv-3507'), '/backup/sticker/cv-3507.avif'],
  [at('f_webp,q_auto,w_240/game-stickers/sharp/clue/1980s'), '/backup/clue/1980s.avif'],
  [at('f_auto,q_auto,w_360/game-stickers/versus/lava-bolt'), '/backup/versus/lava-bolt.avif'],
  [at('f_webp,q_auto,w_160/game-icons/sharp/arm'), '/backup/icon/arm.avif'],
  [at('f_auto,q_auto,w_600/v1780864284/hero-portraits/17.png'), '/api/picture?id=17'],
  [at('f_auto,q_auto,w_600/v1/hero-portraits/framed/149.jpg'), '/api/picture?id=149'],
  [at('w_600/v1/social/card.png'), null],
  ['https://comicvine.gamespot.com/a/uploads/scale_large/1/2.jpg', null],
  ['/backup/figure/69.avif', null],
];

describe('pictureBackup', () => {
  it.each(CASES)('%s', (url, other) => {
    expect(pictureBackup(url)).toBe(other);
  });
});

describe('pictureBackupInScene', () => {
  const real = globalThis.location;
  const on = (protocol: string) =>
    Object.defineProperty(globalThis, 'location', { value: { protocol }, configurable: true });
  afterAll(() =>
    Object.defineProperty(globalThis, 'location', { value: real, configurable: true }),
  );

  it('asks this site for it in a browser, and the real one from inside the app', () => {
    on('https:');
    expect(pictureBackupInScene(CASES[0][0])).toBe('/backup/figure/69.avif');
    on('file:');
    expect(pictureBackupInScene(CASES[0][0])).toBe('https://mythique.app/backup/figure/69.avif');
    expect(pictureBackupInScene(CASES[7][0])).toBeNull();
  });
});

describe('the inline script', () => {
  let hear: (e: unknown) => void = () => {};
  beforeAll(() => {
    const window = {
      addEventListener: (_: string, fn: (e: unknown) => void) => {
        hear = fn;
      },
    };
    new Function('window', pictureBackupScript())(window);
  });

  it.each(CASES)('agrees about %s', (src, other) => {
    const img = { tagName: 'IMG', src, removeAttribute: jest.fn() };
    const stopImmediatePropagation = jest.fn();
    hear({ target: img, stopImmediatePropagation });
    expect(img.src).toBe(other ?? src);
    // One that has nowhere else is left for the component to hear about.
    expect(stopImmediatePropagation).toHaveBeenCalledTimes(other ? 1 : 0);
  });
});
