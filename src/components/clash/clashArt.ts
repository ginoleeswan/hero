// The words and stickers that go with each test.
import type { Fighter, Test } from '../../lib/clash/clash';
import { clueStickerUrl, heroStickerUrl } from '../../lib/game/packets';

interface TestArt {
  /** The sticker that stands for the test. */
  icon: string;
  /** What the round asks. */
  ask: string;
  /** Said of whoever won it: "Hulk is stronger". */
  won: string;
  /** For a screen reader, and the recap. */
  label: string;
  /** The lettering that lands when they collide. */
  hit: string;
}

export const TEST_ART: Record<Test, TestArt> = {
  strength: {
    icon: 'arm',
    ask: 'Who’s stronger?',
    won: 'is stronger',
    label: 'Strength',
    hit: 'smash',
  },
  speed: {
    icon: 'speed-boot',
    ask: 'Who’s faster?',
    won: 'is faster',
    label: 'Speed',
    hit: 'zoom',
  },
  brains: {
    icon: 'brain',
    ask: 'Who’s smarter?',
    won: 'is smarter',
    label: 'Brains',
    hit: 'outsmarted',
  },
  toughness: {
    icon: 'shield',
    ask: 'Who’s tougher?',
    won: 'is tougher',
    label: 'Toughness',
    hit: 'clang',
  },
  power: {
    icon: 'bolt',
    ask: 'Who’s more powerful?',
    won: 'has more power',
    label: 'Power',
    hit: 'zap',
  },
  skill: {
    icon: 'katanas',
    ask: 'Who’s the better fighter?',
    won: 'fights better',
    label: 'Fighting skill',
    hit: 'slice',
  },
};

export const testIcon = (test: Test): string => clueStickerUrl(TEST_ART[test].icon, 160);
export const hitSticker = (test: Test): string => clueStickerUrl(TEST_ART[test].hit, 640);
/** Somebody's face, small. */
export const faceUrl = (f: Fighter): string | null =>
  f.photo === undefined ? heroStickerUrl(f.id, 200) : f.photo;
export const stampSticker = (name: 'flawless' | 'ko' | 'upset'): string =>
  clueStickerUrl(name, 640);

/** The largest size, up to `size`, at which Flame fits these words on one line. */
export const fitLine = (words: string, width: number, size: number): number =>
  Math.min(size, (width / Math.max(1, words.length)) * 1.95);
