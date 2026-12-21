// Recovering a tab that outlived its release.
//
// Each route is its own JavaScript file, named by a hash of its contents, and a
// deploy replaces the whole set. A tab opened before the deploy still holds the
// old names, so its next navigation asks for a file that no longer exists and
// the route throws. Retrying cannot help: the name itself is out of date. Only
// a page load fetches the new names, and the URL is already the one the visitor
// asked for, so reloading lands them where they were going.
//
// The guard matters more than the reload. If the file is genuinely missing the
// fresh page fails the same way, and reloading again would loop forever.

const RELOADED_AT_KEY = 'mythique_release_reload';
const RELOAD_COOLDOWN_MS = 30_000;

/** True for a route or component file that failed to download. */
export function isMissingChunkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return error.name === 'AsyncRequireError' || /^Loading module .+ failed/.test(error.message);
}

/** Whether a reload is worth trying: online, and not already tried just now. */
export function canReloadForRelease(now: number = Date.now()): boolean {
  if (typeof window === 'undefined' || navigator.onLine === false) return false;
  try {
    const last = Number(sessionStorage.getItem(RELOADED_AT_KEY) ?? 0);
    return now - last > RELOAD_COOLDOWN_MS;
  } catch {
    // No storage means no way to notice a loop, so leave it to the visitor.
    return false;
  }
}

/** Load the current release at the same URL. */
export function reloadForRelease(now: number = Date.now()): void {
  try {
    sessionStorage.setItem(RELOADED_AT_KEY, String(now));
  } catch {
    // Only reachable from the button, where a loop needs a tap each time round.
  }
  window.location.reload();
}
