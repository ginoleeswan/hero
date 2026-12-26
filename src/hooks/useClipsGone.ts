// Which of these YouTube clips have been taken down since. YouTube answers for a clip it does
// not have with a small grey picture, so its size is what tells: nothing else can be asked from
// here without a key.
import { useEffect, useMemo, useState } from 'react';

const NOTHING = 130;
const NONE: ReadonlySet<string> = new Set();

export function useClipsGone(ids: readonly string[]): ReadonlySet<string> {
  const [gone, setGone] = useState(NONE);
  const all = ids.join(' ');
  const wanted = useMemo(() => all.split(' ').filter(Boolean), [all]);
  useEffect(() => {
    let left = false;
    // After everything there is to look at.
    const timer = setTimeout(() => {
      for (const id of wanted) {
        const it = new window.Image();
        it.onload = () => {
          if (!left && it.naturalWidth < NOTHING) setGone((was) => new Set(was).add(id));
        };
        it.src = `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
      }
    }, 1200);
    return () => {
      left = true;
      clearTimeout(timer);
    };
  }, [wanted]);
  return gone;
}
