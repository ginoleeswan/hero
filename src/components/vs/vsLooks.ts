// What each VS is made of, for whatever has to match it.
import type { VsKind } from '../../lib/debate/vs';

/** The border round every one of them. */
export const VS_WHITE = '#fbf8ef';

/** The light it throws, and what splits it: its edge and its core. */
export const VS_LOOK: Record<VsKind, { glow: string; edge: string; core: string }> = {
  lava: { glow: '#ff8a3c', edge: '#ff6a1f', core: '#fff1cc' },
  steel: { glow: '#ffb45e', edge: '#ff9636', core: '#fff6df' },
  stone: { glow: '#f2c14e', edge: '#f0ab1c', core: '#fffbe0' },
  blade: { glow: '#cfe2ff', edge: '#8fa6bd', core: '#ffffff' },
  cosmic: { glow: '#d35cff', edge: '#c92de0', core: '#fff0ff' },
};
