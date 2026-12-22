// How much of the bottom of the page a phone's keyboard covers. Safari lays it over the
// page and moves nothing, so whatever is at the bottom has to be lifted by hand.
import { useEffect, useState } from 'react';

export function useKeyboardInset(on: boolean): number {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const seen = window.visualViewport;
    if (!on || !seen) return;
    const measure = () => {
      const covered = window.innerHeight - seen.height - seen.offsetTop;
      // Less than this is the browser's own bars coming and going.
      setInset(covered > 80 ? Math.round(covered) : 0);
    };
    measure();
    seen.addEventListener('resize', measure);
    seen.addEventListener('scroll', measure);
    return () => {
      seen.removeEventListener('resize', measure);
      seen.removeEventListener('scroll', measure);
      setInset(0);
    };
  }, [on]);
  return inset;
}
