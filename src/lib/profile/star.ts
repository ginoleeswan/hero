// Whoever is with you on your profile: who that is, who else it could be, and what they
// are painted on.
import faces from '../debate/faces.json';
import { TRIM } from '../debate/painting';
import { SQUADS, PLAIN_TINT } from '../clash/clash';
import { figureOf } from '../game/figures';

export interface Star {
  id: string;
  name: string;
  portrait_url?: string | null;
  image_url?: string | null;
}

/** Who somebody new is offered: everybody knows them, and no two paintings are alike. */
const FAMOUS = ['69', '638', '620', '720', '370', '490', '332', '423', '644', '589', '226', '275'];
const KNOWN = new Map(SQUADS.flatMap((s) => s.fighters).map((f) => [f.id, f]));
export const FAMOUS_STARS: Star[] = FAMOUS.flatMap((id) => {
  const f = KNOWN.get(id);
  return f ? [{ id, name: f.name, portrait_url: f.art }] : [];
});

/** Fewer than this in a row is a gap, not a line-up. */
const BENCH = { least: 8, most: 16 };

/**
 * Who is waiting in the row. The ones you have saved, then enough famous ones to
 * make a line-up of it. Whoever is with you is always in it, and never moves: the
 * line-up is the same whoever is picked from it.
 */
export function benchOf(saved: Star[], star: Star | null): Star[] {
  const seen = new Set<string>();
  const fresh = (s: Star) => !seen.has(s.id) && !!seen.add(s.id);
  const mine = saved.filter(fresh).slice(0, BENCH.most);
  const line = [
    ...mine,
    ...FAMOUS_STARS.filter(fresh).slice(0, Math.max(0, BENCH.least - mine.length)),
  ];
  return star && !line.some((s) => s.id === star.id) ? [star, ...line] : line;
}

type Face = [nose: number, eyes: number, size: number, shape: number, ground: string, x?: number, y?: number]; // prettier-ignore
const FACES = faces as unknown as Record<string, Face | undefined>;

/** What their painting is painted on, which is the colour of the light behind them. */
export const groundOf = (id: string | undefined): string =>
  (id && (FACES[id]?.[4] ?? figureOf(id)?.tint)) || PLAIN_TINT;

/**
 * Where a painting goes in a panel this size for its painted border, if it has one, to
 * be outside it. The top of it is what shows.
 */
export function panelArt(id: string, width: number) {
  const face = FACES[id];
  const x = (face?.[5] ?? 0) / 1000 || TRIM.x;
  const y = (face?.[6] ?? 0) / 1000 || TRIM.y;
  const across = Math.round(width / (1 - x * 2));
  const shape = face ? face[3] / 1000 : 0.75;
  return {
    left: Math.round((width - across) / 2),
    top: -Math.ceil((across / shape) * y),
    width: across,
  };
}
