// Going back, while there is something over the page that is not in the address. The router is
// told by the same event, and would have it that this is the page again and start it from the
// beginning. A browser tells everybody on the window in the order that they asked, so this has
// to have asked first: app/_layout.web.tsx has it before there is a router at all.
type Told = (state: unknown) => void;
let told: Told | null = null;

/** Told of going back, instead of the router, until what it answers with is called. */
export function onBackInstead(to: Told): () => void {
  told = to;
  return () => {
    if (told === to) told = null;
  };
}

const heard = (e: PopStateEvent) => {
  if (!told) return;
  e.stopImmediatePropagation();
  told(e.state);
};
export function installBackListener(): void {
  if (typeof document !== 'undefined') window.addEventListener('popstate', heard);
}
