// Where a painting stopped in the middle of somebody, their cut-out has a straight edge. In
// the dark it is better for them to run out of light there. Web only: it is a mask.
const BACK = 'linear-gradient(to right, transparent 1%, rgba(0,0,0,0.55) 14%, #000 38%)';
const TOP = 'linear-gradient(to bottom, transparent, rgba(0,0,0,0.6) 7%, #000 16%)';

/** Where theirs did: at the back of them, and at the top. */
interface Ends {
  cut: boolean;
  capped: boolean;
}

export function wornOf({ cut, capped }: Ends): object | null {
  if (!cut && !capped) return null;
  return {
    maskImage: [cut && BACK, capped && TOP].filter(Boolean).join(', '),
    maskComposite: 'intersect',
  };
}
