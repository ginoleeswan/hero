// Web only: Enter opens a link.
//
// React Native Web leaves Enter alone on anything with role="link", because on a real <a> the
// browser sees to it. Ours are Pressables, which are <div>s, and for those nobody did: a link
// could be reached with a keyboard and not opened.

export function openOnEnter(e: KeyboardEvent): void {
  if (e.key !== 'Enter' || e.repeat || e.defaultPrevented) return;
  if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  const el = e.target;
  if (!(el instanceof HTMLElement) || el.tagName === 'A') return;
  if (el.getAttribute('role') === 'link') el.click();
}

/** Hands back what takes it away again. */
export function installLinkKeys(): () => void {
  // On the way down: a Pressable stops the key there, and it never comes back up.
  document.addEventListener('keydown', openOnEnter, true);
  return () => document.removeEventListener('keydown', openOnEnter, true);
}
