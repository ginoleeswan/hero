/** @jest-environment jsdom */
import { renderHook } from '@testing-library/react-native';
import { depthOf, useKeepPlace, type Trail } from '../../src/hooks/useKeepPlace';

const stack = (index: number, state?: Trail): Trail => ({
  type: 'stack',
  index,
  routes: Array.from({ length: index + 1 }, (_, i) => (i === index ? { state } : {})),
});
const tabs = (index: number): Trail => ({ type: 'tab', index, routes: [{}, {}, {}, {}] });

let mockTrail: Trail;
jest.mock('expo-router', () => ({ useRootNavigationState: () => mockTrail }));

describe('how many pages are under this one', () => {
  it('counts pages, and not which tab it is', () => {
    expect(depthOf(undefined)).toBe(0);
    expect(depthOf(stack(0, tabs(3)))).toBe(0);
    expect(depthOf(stack(2))).toBe(2);
    expect(depthOf(stack(1, stack(1)))).toBe(2);
  });
});

describe('where a page opens', () => {
  const scrollTo = jest.fn(({ top }: { top: number }) => {
    Object.defineProperty(window, 'scrollY', { value: top, configurable: true });
  });
  const move = (y: number) => {
    scrollTo({ top: y });
    window.dispatchEvent(new Event('scroll'));
  };
  const start = () => {
    mockTrail = stack(0);
    move(0);
    return renderHook(({ path }: { path: string }) => useKeepPlace(path), {
      initialProps: { path: '/character/644' },
    });
  };
  beforeAll(() => {
    Object.assign(window, { scrollTo });
  });

  it('is the top, and where you left it once you go back', async () => {
    const { rerender } = await start();
    move(753);
    mockTrail = stack(1);
    await rerender({ path: '/biography/644' });
    expect(window.scrollY).toBe(0);
    move(4693);
    mockTrail = stack(0);
    await rerender({ path: '/character/644' });
    expect(window.scrollY).toBe(753);
  });

  it('is the top of one you have seen before when you go on to it', async () => {
    const { rerender } = await start();
    move(753);
    mockTrail = stack(1);
    await rerender({ path: '/character/370' });
    mockTrail = stack(2);
    await rerender({ path: '/character/644' });
    expect(window.scrollY).toBe(0);
    // And all the way back again, to where you were on it the first time.
    mockTrail = stack(1);
    await rerender({ path: '/character/370' });
    mockTrail = stack(0);
    await rerender({ path: '/character/644' });
    expect(window.scrollY).toBe(753);
  });

  it('believes the browser when it says somebody went back', async () => {
    const { rerender } = await start();
    move(120);
    await rerender({ path: '/versus' });
    window.dispatchEvent(new Event('popstate'));
    await rerender({ path: '/character/644' });
    expect(window.scrollY).toBe(120);
  });
});
