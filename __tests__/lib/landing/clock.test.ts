import { isUpTo, playerOf } from '../../../src/lib/landing/clock';

/** An animation, as much of one as this needs. */
class Fake {
  currentTime: number | null = 0;
  playState = 'idle';
  playbackRate = 1;
  pause = () => void (this.playState = 'paused');
  play = () => void (this.playState = 'running');
  cancel = () => void (this.playState = 'idle');
  updatePlaybackRate = (rate: number) => void (this.playbackRate = rate);
}
const made = () => new Fake() as unknown as Animation & Fake;

type Seen = (rects: { boundingClientRect: { top: number; bottom: number } }[]) => void;
let eyes: { seen: Seen; margin: string }[] = [];
const screen = 1000;
/** The page is scrolled until the top of it is here, and it is `tall`. */
const at = (top: number, tall = 1200) =>
  eyes.forEach((eye) => eye.seen([{ boundingClientRect: { top, bottom: top + tall } }]));

beforeEach(() => {
  eyes = [];
  Object.assign(globalThis, {
    window: Object.assign(globalThis.window ?? {}, { innerHeight: screen }),
    IntersectionObserver: class {
      constructor(seen: Seen, { rootMargin }: { rootMargin: string }) {
        eyes.push({ seen, margin: rootMargin });
      }
      observe() {}
      disconnect() {}
    },
  });
});
afterEach(() => {
  delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
});

const on = {} as Element;
const cue = { long: 2000, at: 0.2, back: 0.6 };

describe('a scene that plays by the clock', () => {
  it('begins when they get to it, and not before', () => {
    const player = playerOf(on, cue);
    const [a, b] = [made(), made()];
    player.add(a);
    player.add(b);
    at(700);
    expect([a.playState, b.playState]).toEqual(['paused', 'paused']);
    at(190);
    expect([a.playState, b.playState]).toEqual(['running', 'running']);
  });

  it('is never moved by how far they have scrolled since', () => {
    const player = playerOf(on, cue);
    const a = made();
    player.add(a);
    at(190);
    a.currentTime = 640;
    for (const top of [150, 60, -90, 40, 180]) at(top);
    expect([a.currentTime, a.playState, a.playbackRate]).toEqual([640, 'running', 1]);
  });

  it('hurries when they go on past it, and goes easy when they come back', () => {
    const player = playerOf(on, cue);
    const a = made();
    player.add(a);
    at(190);
    at(-400);
    expect(a.playbackRate).toBeGreaterThan(2);
    at(20);
    expect(a.playbackRate).toBe(1);
  });

  it('keeps up with whoever is going fast, and lets everybody else watch it', () => {
    const player = playerOf(on, cue);
    const a = made();
    player.add(a);
    at(190);
    a.currentTime = 400;
    at(-110);
    expect([a.currentTime, a.playbackRate]).toEqual([400, 3]);

    eyes = [];
    const flicked = made();
    playerOf(on, cue).add(flicked);
    at(190);
    flicked.currentTime = 60;
    at(-110);
    expect([flicked.currentTime, flicked.playbackRate]).toEqual([1000, 3]);

    eyes = [];
    const slow = made();
    playerOf(on, cue).add(slow);
    at(190);
    slow.currentTime = 900;
    at(-110);
    expect(slow.playbackRate).toBe(1);
  });

  it('winds back when they leave the way they came, if it is meant to', () => {
    const player = playerOf(on, cue);
    const a = made();
    player.add(a);
    at(190);
    at(650);
    expect(a.playbackRate).toBe(-1);
    at(190);
    expect(a.playbackRate).toBe(1);

    eyes = [];
    const once = made();
    playerOf(on, { long: 2000, at: 0.2 }).add(once);
    at(190);
    at(900);
    expect(once.playbackRate).toBe(1);
  });

  it('has already happened for whoever comes to the page further down', () => {
    const player = playerOf(on, cue);
    const a = made();
    player.add(a);
    at(-3000);
    const late = made();
    player.add(late);
    expect([a.currentTime, late.currentTime]).toEqual([2000, 2000]);
  });

  it('puts whoever comes late where all of the others are', () => {
    const player = playerOf(on, cue);
    const a = made();
    player.add(a);
    at(190);
    a.currentTime = 700;
    const late = made();
    const gone = player.add(late);
    expect([late.currentTime, late.playState]).toEqual([700, 'running']);
    gone();
    expect(late.playState).toBe('idle');
  });

  it('is simply there in a browser that cannot tell where anything is', () => {
    delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
    const a = made();
    playerOf(on, cue).add(a);
    expect(a.currentTime).toBe(2000);
  });
});

it('counts as up to a line once its top is there or above it', () => {
  expect(isUpTo(0.2, { top: 201 }, 1000)).toBe(false);
  expect(isUpTo(0.2, { top: 200 }, 1000)).toBe(true);
  expect(isUpTo(0.2, { top: -9000 }, 1000)).toBe(true);
});
