// Somebody without what was behind them. Ours is on the site already, and is big enough for
// most places. Past that it is one of the sizes the rest of the site asks for.
import { figureUrl } from '../../lib/game/figures';

export const cutout = (id: string) => `/backup/figure/${encodeURIComponent(id)}.avif`;
export const sized = (id: string, width: number) => (width > 230 ? figureUrl(id, width) : cutout(id)); // prettier-ignore
