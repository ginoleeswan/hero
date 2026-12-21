/** @jest-environment jsdom */
import { canReloadForRelease, isMissingChunkError } from '../../src/lib/staleRelease';

const KEY = 'mythique_release_reload';

describe('isMissingChunkError', () => {
  it('recognises the error a missing route file throws', () => {
    const byMessage = new Error(
      'Loading module https://mythique.app/_expo/static/js/web/profile-968a.js failed.\n(error: x)',
    );
    const byName = new Error('anything');
    byName.name = 'AsyncRequireError';
    expect(isMissingChunkError(byMessage)).toBe(true);
    expect(isMissingChunkError(byName)).toBe(true);
  });

  it('leaves ordinary render errors alone', () => {
    expect(isMissingChunkError(new TypeError('x is not a function'))).toBe(false);
    expect(isMissingChunkError('Loading module a failed')).toBe(false);
  });
});

describe('canReloadForRelease', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => jest.restoreAllMocks());

  it('allows a first reload', () => {
    expect(canReloadForRelease(1_000_000)).toBe(true);
  });

  it('refuses a second one straight after, so a missing file cannot loop', () => {
    sessionStorage.setItem(KEY, '1000000');
    expect(canReloadForRelease(1_005_000)).toBe(false);
  });

  it('allows it again for a later release', () => {
    sessionStorage.setItem(KEY, '1000000');
    expect(canReloadForRelease(1_060_000)).toBe(true);
  });

  it('does not reload while offline', () => {
    jest.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    expect(canReloadForRelease(1_000_000)).toBe(false);
  });
});
