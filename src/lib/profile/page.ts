// The small decisions the profile page makes about what to say and how to lay it out.
import type { TasteFacet } from '../db/taste';
import { fitLine } from '../game/fit';
import type { Badge } from './badges';

/** Each row's cards, by how wide they are next to each other. */
export type GalleryRow = number[];

const PATTERNS: Record<'narrow' | 'wide', GalleryRow[]> = {
  narrow: [
    [3, 2],
    [2, 3],
    [1, 1, 1],
  ],
  wide: [
    [3, 2, 2],
    [2, 2, 3],
    [1, 1, 1, 1],
  ],
};

/**
 * Everybody you have saved, as panels on a comic page: no two rows the same, and never
 * a hole at the end. A row that cannot be filled shares itself out evenly.
 */
export function galleryRows(count: number, wide: boolean): GalleryRow[] {
  const pattern = PATTERNS[wide ? 'wide' : 'narrow'];
  const rows: GalleryRow[] = [];
  for (let left = count, i = 0; left > 0; i += 1) {
    const row = pattern[i % pattern.length];
    rows.push(left >= row.length ? row : Array.from({ length: left }, () => 1));
    left -= row.length;
  }
  return rows;
}

/** The one with the least left to do. Not one that nobody can say how near you are to. */
export function nextBadge(badges: Badge[]): Badge | null {
  const left = ({ progress }: Badge) => (progress ? progress.target - progress.current : Infinity);
  return badges
    .filter((b) => !b.earned && b.progress)
    .reduce<Badge | null>((best, b) => (!best || left(b) < left(best) ? b : best), null);
}

/** What you like, in a sentence. `leans` is from dominantAlignment. */
export function tasteLine(leans: string | null, universe: string | null): string {
  const who = leans?.toLowerCase();
  if (who && universe) return `Mostly ${who}, and mostly from ${universe}.`;
  if (who) return `Mostly ${who}.`;
  return universe ? `Mostly from ${universe}.` : '';
}

/** The universe more than half of yours are from. Half and half is not from either. */
export function mainUniverse(facets: TasteFacet[], short: (name: string) => string) {
  const total = facets.reduce((sum, f) => sum + f.weight, 0);
  const most = facets.find((f) => f.weight * 2 > total);
  return most?.name ? short(most.name) : null;
}

/** The size a name goes at the bottom of a picture of them, this wide. */
export const captionSize = (name: string, width: number) =>
  Math.max(12, Math.min(18, Math.floor(fitLine(name, width - 22, 18))));

export interface TastePart {
  name: string;
  pct: number;
}

/** Your universes as shares of a whole. After the first few they are all “Other”. */
export function tasteParts(facets: TasteFacet[], short: (name: string) => string, most = 4) {
  const total = facets.reduce((sum, f) => sum + f.weight, 0);
  if (total <= 0) return [];
  const ranked = [...facets].sort((a, b) => b.weight - a.weight);
  const kept = ranked.length > most ? ranked.slice(0, most - 1) : ranked;
  const parts: TastePart[] = kept.map((f) => ({
    name: short(f.name),
    pct: Math.round((f.weight / total) * 100),
  }));
  const rest = 100 - parts.reduce((sum, p) => sum + p.pct, 0);
  if (kept.length < ranked.length && rest > 0) parts.push({ name: 'Other', pct: rest });
  return parts.filter((p) => p.pct > 0);
}
