/** @jest-environment jsdom */
// Going back from something that is over a page is one step out of it, and never off the page.
import { act, renderHook } from '@testing-library/react-native';
import { useBackSteps } from '../../src/hooks/useBackSteps';
import { installBackListener } from '../../src/lib/overPage';

const router = jest.fn();
const onStep = jest.fn();
const onOut = jest.fn();
const back = () => act(async () => goTo(-1));
/** As far as that, and until everybody has been told. */
const goTo = (n: number) => {
  window.history.go(n);
  return new Promise<void>((done) => setTimeout(done, 60));
};
const opened = (steps = 1) =>
  renderHook(({ steps: n }: { steps: number }) => useBackSteps(n, onStep, onOut), {
    initialProps: { steps },
  });

beforeAll(() => {
  installBackListener();
  window.addEventListener('popstate', router);
});
beforeEach(() => {
  jest.clearAllMocks();
  window.history.pushState({ id: 'house' }, '', '/house/wayne');
});

describe('going back', () => {
  it('is out of it, and the router is not told', async () => {
    const seen = await opened();
    expect(window.history.state).toMatchObject({ id: 'house' });
    await back();
    expect(onOut).toHaveBeenCalledTimes(1);
    expect(router).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe('/house/wayne');
    await seen.unmount();
  });

  it('is one of them at a time when there are more', async () => {
    const seen = await opened();
    await seen.rerender({ steps: 2 });
    await seen.rerender({ steps: 3 });
    await back();
    expect(onStep).toHaveBeenLastCalledWith(2);
    await seen.rerender({ steps: 2 });
    await back();
    expect(onStep).toHaveBeenLastCalledWith(1);
    expect(onOut).not.toHaveBeenCalled();
    await seen.unmount();
  });

  it('is off the page in one, once it has been closed some other way', async () => {
    const seen = await opened();
    await seen.rerender({ steps: 2 });
    const next = jest.fn();
    await act(async () => {
      seen.result.current(next);
      await new Promise((r) => setTimeout(r, 80));
    });
    expect(next).toHaveBeenCalledTimes(1);
    expect(onOut).not.toHaveBeenCalled();
    expect(window.history.state).toEqual({ id: 'house' });
    await seen.unmount();
    expect(router).not.toHaveBeenCalled();
    await back();
    expect(router).toHaveBeenCalledTimes(1);
  });
});
