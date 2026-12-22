// The colour of the light each VS goes off with, for whatever has to match it.
import type { VsKind } from '../../lib/debate/vs';

/** What it is drawn in, and the line that carries on out of it. */
export const VS_WHITE = '#f7efe0';

/** That, this far into the colour of a light. */
export function vsTint(light: string, much = 0.5): string {
  const [a, b] = [VS_WHITE, light].map((hex) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
  );
  return `#${a
    .map((v, i) =>
      Math.round(v + (b[i] - v) * much)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** The light it throws, and what splits it: its edge and its core. */
export const VS_LOOK: Record<VsKind, { glow: string; edge: string; core: string }> = {
  lava: { glow: '#ff8a3c', edge: '#ff6a1f', core: '#fff1cc' },
  steel: { glow: '#ffb45e', edge: '#ff9636', core: '#fff6df' },
  stone: { glow: '#f2c14e', edge: '#f0ab1c', core: '#fffbe0' },
  blade: { glow: '#cfe2ff', edge: '#8fa6bd', core: '#ffffff' },
  cosmic: { glow: '#d35cff', edge: '#c92de0', core: '#fff0ff' },
};
