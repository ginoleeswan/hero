// The words and stickers that go with each test.
import type { Fighter, Test } from '../../lib/clash/clash';
import { paintingOf } from '../../lib/debate/painting';
import { CLOUD, clueStickerUrl } from '../../lib/game/packets';
import { pixelsFor } from '../../lib/game/pictureSize';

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

// `points` is how wide each of these is shown.
/** A test's painting on its own, for a row of labels. */
export const testIcon = (test: Test, points: number): string =>
  `${CLOUD}/f_webp,q_auto,c_limit,w_${pixelsFor(points)}/game-icons/sharp/${TEST_ART[test].icon}`;
/** The same painting with its white border, for when it is stuck on something. */
export const testSticker = (test: Test, points: number): string =>
  clueStickerUrl(TEST_ART[test].icon, points);
export const hitSticker = (test: Test, points: number): string =>
  clueStickerUrl(TEST_ART[test].hit, points);
/** Somebody's face, small. */
export const faceUrl = (f: Fighter): string | null => paintingOf(f, 240);
export const stampSticker = (name: 'flawless' | 'ko' | 'upset', points: number): string =>
  clueStickerUrl(name, points);
