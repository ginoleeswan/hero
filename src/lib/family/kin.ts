// What two people in a house are to each other, and who comes between them.
import {
  buildKinshipGraph,
  describeKinship,
  findKinshipPath,
  type KinshipDescription,
} from './kinshipPath';

export interface KinPerson {
  id: string;
  name: string;
  gender: 'm' | 'f' | null;
}
type Link = { hero_id: string; related_hero_id: string; relation: string; role: string | null };

export type Kin = KinshipDescription & { ids: string[] };

/** What anybody already knows about two people in the same family. */
const PLAIN = /^(husband|wife|spouse|son|daughter|child|father|mother|parent|brother|sister|sibling)$/; // prettier-ignore

/** Asks about any two of them, without working out who is joined to whom each time. */
export function kinIn(
  people: Map<string, KinPerson>,
  links: Link[],
  /** Whoever was taken in by whom: "child|parent". */
  chosen: ReadonlySet<string>,
) {
  const graph = buildKinshipGraph(links.map((l) => ({ from: l.hero_id, to: l.related_hero_id, relation: l.relation, role: l.role }))); // prettier-ignore
  const between = (a: string, b: string): Kin | null => {
    if (a === b || !people.has(a) || !people.has(b)) return null;
    const steps = findKinshipPath(graph, a, b);
    if (!steps || steps.length === 0) return null;
    const said = describeKinship(steps, a, (id) => people.get(id)?.name ?? '', (id) => ({ m: 'Male', f: 'Female' } as const)[people.get(id)?.gender as 'm' | 'f'] ?? null); // prettier-ignore
    const taken = steps.length === 1 && (chosen.has(`${a}|${b}`) ? 'adoptive ' : chosen.has(`${b}|${a}`) ? 'adopted ' : ''); // prettier-ignore
    return { ...said, relation: said.relation && `${taken || ''}${said.relation}`, ids: [a, ...steps.map((s) => s.toId)] }; // prettier-ignore
  };
  /** Somebody it is worth asking about them, the first of these there is. */
  const worth = (a: string, others: string[]): string | null => {
    const all = others.flatMap((b) => {
      const kin = between(a, b);
      return kin ? [{ b, kin }] : [];
    });
    const best = all.find(({ kin }) => kin.relation && !PLAIN.test(kin.relation)) ?? all.find(({ kin }) => kin.steps > 1) ?? all[0]; // prettier-ignore
    return best?.b ?? null;
  };
  /** Two of them to begin with, that anybody might not have known about. */
  const first = (some: string[]): { a: string; b: string } | null => {
    const known = some.slice(0, 7);
    for (const a of known)
      for (const b of known) {
        const kin = between(a, b);
        if (kin?.relation && !PLAIN.test(kin.relation) && !/adopt/.test(kin.relation)) return { a, b }; // prettier-ignore
      }
    const b = some.length > 0 ? worth(some[0], some.slice(1)) : null;
    return b ? { a: some[0], b } : null;
  };
  return { between, worth, first };
}
