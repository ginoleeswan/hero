// Whether something is on the screen now (web), for anything that would otherwise go on
// moving with nobody looking at it. True where there is no way to tell.
import { useEffect, useState, type RefObject } from 'react';

export function useInView(ref: RefObject<unknown>, rootMargin = '0px'): boolean {
  const [inView, setInView] = useState(true);
  useEffect(() => {
    // RNW renders View as a DOM element at runtime.
    const el = ref.current as Element | null;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const watch = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin,
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref, rootMargin]);
  return inView;
}
