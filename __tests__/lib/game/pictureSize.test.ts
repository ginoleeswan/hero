import { PixelRatio } from 'react-native';
import { figureUrl } from '../../../src/lib/game/figures';
import { clueStickerUrl, clueTextureUrl, heroStickerUrl } from '../../../src/lib/game/packets';
import { pixelsFor } from '../../../src/lib/game/pictureSize';

const on = (ratio: number) => jest.spyOn(PixelRatio, 'get').mockReturnValue(ratio);

afterEach(() => jest.restoreAllMocks());

describe('pixelsFor', () => {
  it('has more than a pixel of the picture for every pixel of the screen', () => {
    for (const ratio of [1, 2, 3]) {
      on(ratio);
      for (const points of [24, 72, 124, 184, 280, 340]) {
        expect(pixelsFor(points)).toBeGreaterThan(points * ratio * 1.2);
      }
    }
  });

  it('asks for the same few widths whatever the size', () => {
    on(3);
    const asked = new Set(Array.from({ length: 500 }, (_, i) => pixelsFor(i + 1)));
    expect(asked.size).toBeLessThanOrEqual(7);
  });

  it('stops at three pixels to a point, and at the biggest copy there is', () => {
    on(4);
    expect(pixelsFor(100)).toBe(480);
    expect(pixelsFor(2000)).toBe(1280);
  });

  it('treats a zoomed-out browser as an ordinary screen', () => {
    on(0.5);
    expect(pixelsFor(200)).toBe(360);
  });
});

describe('sticker addresses', () => {
  it('ask for the size shown, and never for one enlarged by the host', () => {
    on(3);
    expect(heroStickerUrl('69', 124)).toContain('c_limit,w_480/');
    expect(heroStickerUrl('69', 124)).toMatch(/game-stickers\/sharp\/hero\/69$/);
    expect(clueStickerUrl('trophy', 30)).toMatch(
      /c_limit,w_160\/game-stickers\/sharp\/clue\/trophy$/,
    );
    expect(figureUrl('69', 200)).toMatch(/c_limit,w_900\/game-figures\/hero\/69$/);
  });

  it('give the 3D packet the whole sticker on any screen', () => {
    on(1);
    expect(clueTextureUrl('trophy')).toContain('w_720');
  });
});
