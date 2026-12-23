// Whoever has been painted and has no icon: their head, cut out of the painting, for wherever
// it is icons that everybody else has. Made by scripts/art/kin-heads.mjs, which lists them.
import heads from './heads.json';

const HEADS = new Set<string>(heads);

/** Looking right, all of them. */
export const headOf = (id: string): string | null =>
  HEADS.has(id) ? `/backup/kin/${id}.avif` : null;
