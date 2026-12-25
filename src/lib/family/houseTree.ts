// Everybody in a house, once each, on the one tree. It is nobody's in particular, so it is the
// same tree whoever is looked for on it: a generation to a row from the first of them down,
// whoever had children together side by side, and their children under the two of them. What is
// written down is only ever what one of them is to another, so where they all go is worked out
// from that. Nothing is drawn through anybody: lines keep to the gaps between one and the next.
import { offsetOf } from './generations';

type Point = readonly [x: number, y: number];

export interface HouseLink {
  hero_id: string;
  related_hero_id: string;
  /** What the second of them is to the first. */
  relation: string;
  role: string | null;
  modifiers?: string[] | null;
}
export interface HouseSeat {
  id: string;
  /** The middle of their head, and how wide what it is on is. */
  x: number;
  y: number;
  w: number;
  /** What there is for their name. */
  room: number;
}
export interface HouseStrand {
  key: string;
  kind: 'born' | 'chosen' | 'wed' | 'side';
  path: Point[];
  /** Whoever it is between: one or both of their parents and them, or a couple. */
  of: string[];
  /** Whoever it comes down to, where it is one of them and not the other. */
  to?: string;
}
export interface HouseTree {
  height: number;
  seats: HouseSeat[];
  strands: HouseStrand[];
  /** Where each generation of the family starts, from the first, and who is in it. */
  rows: { y: number; from: number; ids: string[] }[];
}

const CHOSEN = /adopt|foster|step|guardian|\bward\b|raised/i;
/** A brother who does not have to have the same mother and father. */
const HALF = /half|in.law|honou?rary|clone/i;
const add = <K, V>(to: Map<K, V[]>, key: K, value: V) => {
  const all = to.get(key);
  if (!all) to.set(key, [value]);
  else if (!all.includes(value)) all.push(value);
};

/** Who is whose, once each, whichever of them it was written down for. */
export interface Ties {
  parents: Map<string, string[]>;
  children: Map<string, string[]>;
  /** Whoever they married, or had a child with. */
  partners: Map<string, string[]>;
  /** Whose husband or wife somebody is said to be, and not only who they had children with. */
  wed: Map<string, string[]>;
  siblings: Map<string, string[]>;
  /** Taken in, and not born to them: "child|parent", and "one|other" of a brother or a sister. */
  chosen: Set<string>;
  /** Whose parents are only known from who their brother or their sister is. */
  shared: Set<string>;
  /** For whole branches that nobody says how they are joined on: who to, and what they are. */
  loose: Map<string, { to: string; role: string; up: number }>;
}

/** Which of two things that are written down says the more about where somebody goes. */
const SAYS = ['aunt_uncle', 'niece_nephew', 'grandparent', 'grandchild', 'clone', 'cousin', 'ancestor', 'descendant', 'in_law', 'other']; // prettier-ignore

export function tiesOf(ids: string[], links: HouseLink[]): Ties {
  const known = new Set(ids);
  const [parents, children, partners, siblings, wed] = [1, 2, 3, 4, 5].map(() => new Map<string, string[]>()); // prettier-ignore
  const chosen = new Set<string>();
  /** Brothers and sisters who have the same mother and father. */
  const full = new Map<string, string[]>();
  /** "Father" or "mother", for whichever of them it says so about. */
  const said = new Map<string, string>();
  const real = links.filter((l) => l.hero_id !== l.related_hero_id && known.has(l.hero_id) && known.has(l.related_hero_id)); // prettier-ignore
  const born = (child: string, parent: string, l: HouseLink) => {
    // Nobody is their own grandfather, whatever has been written down.
    if (parents.get(parent)?.includes(child)) return;
    add(parents, child, parent);
    add(children, parent, child);
    if (l.relation === 'parent') said.set(`${child}|${parent}`, l.role ?? '');
    if (CHOSEN.test(`${l.role ?? ''} ${(l.modifiers ?? []).join(' ')}`)) chosen.add(`${child}|${parent}`); // prettier-ignore
  };
  const pair = (a: string, b: string) => {
    add(partners, a, b);
    add(partners, b, a);
  };
  for (const l of real) {
    const [a, b] = [l.hero_id, l.related_hero_id];
    if (l.relation === 'parent') born(a, b, l);
    else if (l.relation === 'child') born(b, a, l);
    else if (l.relation === 'spouse') {
      pair(a, b);
      if (!/\bex-|annulled/i.test(l.role ?? '')) {
        add(wed, a, b);
        add(wed, b, a);
      }
    } else if (l.relation === 'sibling') {
      add(siblings, a, b);
      add(siblings, b, a);
      const how = `${l.role ?? ''} ${(l.modifiers ?? []).join(' ')}`;
      if (CHOSEN.test(how)) for (const k of [`${a}|${b}`, `${b}|${a}`]) chosen.add(k);
      else if (!HALF.test(how)) for (const [x, y] of [[a, b], [b, a]]) add(full, x, y); // prettier-ignore
    }
  }
  const realOf = (id: string) => (parents.get(id) ?? []).filter((p) => !chosen.has(`${id}|${p}`));
  // Somebody's brother is born to whoever they were, if it is not written down who that is and
  // nobody says otherwise. Without it he is drawn beside them, as if the two had married.
  const shared = new Set<string>();
  for (const id of ids) {
    if (parents.has(id)) continue;
    const all = (full.get(id) ?? []).filter((s) => !shared.has(s)).map(realOf).filter((p) => p.length > 0); // prettier-ignore
    const [first, ...rest] = all.map((p) => [...p].sort().join('|'));
    if (!first || rest.some((p) => p !== first) || all[0].includes(id)) continue;
    for (const p of all[0]) {
      add(parents, id, p);
      add(children, p, id);
    }
    shared.add(id);
  }
  // "His father's father", where there is only the one of them it can be. Where it could be
  // either, the two of them are put together over both.
  const either = new Map<string, string[]>();
  for (const l of real) {
    if (l.relation !== 'grandparent') continue;
    const all = realOf(l.hero_id).filter((p) => p !== l.related_hero_id);
    if (all.some((p) => parents.get(p)?.includes(l.related_hero_id))) continue;
    const side = /paternal/i.test(l.role ?? '') ? /father/i : /maternal/i.test(l.role ?? '') ? /mother/i : null; // prettier-ignore
    const by = side ? all.filter((p) => side.test(said.get(`${l.hero_id}|${p}`) ?? '')) : all;
    if (by.length === 1) born(by[0], l.related_hero_id, { ...l, role: null, modifiers: null });
    else if (!side) add(either, l.hero_id, l.related_hero_id);
  }
  for (const both of either.values()) if (both.length === 2) pair(both[0], both[1]);
  for (const [id, all] of parents)
    for (const both of [realOf(id), all.filter((p) => chosen.has(`${id}|${p}`))])
      for (const [a, b] of both.flatMap((a, i) => both.slice(i + 1).map((b) => [a, b])))
        if (!parents.get(a)?.includes(b) && !parents.get(b)?.includes(a)) pair(a, b);

  // Whoever that leaves on their own, or with others who are on their own with them, is joined
  // on by whatever else there is: he is somebody's uncle, and nobody says by which of them.
  const loose: Ties['loose'] = new Map();
  const ties = { parents, children, partners, wed, siblings, chosen, shared, loose };
  const rank = (l: HouseLink) => SAYS.indexOf(l.relation) + (CHOSEN.test(`${l.role ?? ''} ${(l.modifiers ?? []).join(' ')}`) ? 20 : 0); // prettier-ignore
  const rest = real
    .filter((l) => SAYS.includes(l.relation))
    // Somebody's own uncle, before whoever took their cousin in.
    .sort((a, b) => rank(a) - rank(b));
  for (let found = true; found;) {
    found = false;
    const families = familiesOf(ids, ties);
    const at = new Map(families.flatMap((f, i) => f.map((id) => [id, i])));
    for (const l of rest) {
      const [a, b] = [at.get(l.hero_id)!, at.get(l.related_hero_id)!];
      if (a === b) continue;
      const down = offsetOf(l.relation, l.role) ?? (l.relation === 'clone' ? 1 : 0);
      // The smaller of the two is hung from the bigger.
      const [who, on] = a < b ? [l.related_hero_id, l.hero_id] : [l.hero_id, l.related_hero_id];
      if (loose.has(who)) continue;
      loose.set(who, { to: on, role: a < b ? (l.role ?? '') : '', up: a < b ? -down : down });
      found = true;
      break;
    }
  }
  return ties;
}

/** Everybody that can be got to from one another, the most of them first. */
export function familiesOf(ids: string[], ties: Ties): string[][] {
  const seen = new Set<string>();
  const next = (id: string): string[] => [
    ...[ties.parents, ties.children, ties.partners, ties.siblings].flatMap((m) => m.get(id) ?? []),
    ...(ties.loose.has(id) ? [ties.loose.get(id)!.to] : []),
    ...[...ties.loose].filter(([, l]) => l.to === id).map(([who]) => who),
  ];
  return ids
    .flatMap((id) => {
      if (seen.has(id)) return [];
      const all = [id];
      seen.add(id);
      for (const at of all)
        for (const to of next(at))
          if (!seen.has(to)) {
            seen.add(to);
            all.push(to);
          }
      return [ids.filter((i) => all.includes(i))];
    })
    .sort((a, b) => b.length - a.length);
}

/**
 * Which generation each of them is, from nought. A child is always after both of their parents,
 * whoever married is in the one row, and somebody with nobody before them is as near to their
 * children as they can be.
 */
export function generationsOf(ids: string[], ties: Ties): Map<string, number> {
  const level = new Map(ids.map((id) => [id, 0]));
  const at = (id: string) => level.get(id) ?? 0;
  const settle = () => {
    for (let turn = 0, moved = true; moved && turn < ids.length * 2; turn++) {
      moved = false;
      for (const id of ids) {
        const least = Math.max(
          at(id),
          ...(ties.parents.get(id) ?? []).map((p) => at(p) + 1),
          ...(ties.partners.get(id) ?? []).map(at),
          ...(ties.siblings.get(id) ?? []).filter((s) => !ties.parents.has(id) || !ties.parents.has(s)).map(at), // prettier-ignore
        );
        if (least > at(id) && least < ids.length) {
          level.set(id, least);
          moved = true;
        }
      }
    }
  };
  settle();
  // Down to just over whichever of their children comes first, and whoever they married with them.
  for (let turn = 0; turn < 6; turn++)
    for (const id of [...ids].sort((a, b) => at(b) - at(a))) {
      const group = [id];
      for (const g of group)
        for (const to of [...(ties.partners.get(g) ?? []), ...(ties.siblings.get(g) ?? [])])
          if (!group.includes(to)) group.push(to);
      if (group.some((g) => ties.parents.has(g))) continue;
      const first = Math.min(...group.flatMap((g) => (ties.children.get(g) ?? []).map(at)));
      if (Number.isFinite(first)) for (const g of group) level.set(g, Math.max(at(g), first - 1));
    }
  settle();
  // Whole branches at a time, once it is known where what they are hung from is.
  for (const [id, { to, up }] of ties.loose) {
    if (!level.has(id) || !level.has(to)) continue;
    const by = at(to) - up - at(id);
    if (by === 0) continue;
    const branch = [id];
    for (const g of branch)
      for (const m of [ties.parents, ties.children, ties.partners, ties.siblings])
        for (const n of m.get(g) ?? []) if (level.has(n) && !branch.includes(n)) branch.push(n);
    for (const [who, on] of ties.loose) if (branch.includes(on.to) && who !== id && !branch.includes(who)) branch.push(who); // prettier-ignore
    for (const g of branch) level.set(g, at(g) + by);
  }
  const first = Math.min(...level.values());
  for (const id of ids) level.set(id, at(id) - first);
  return level;
}

export interface HouseSizes {
  width: number;
  /** How many go across, at most. */
  across: number;
  /** How wide the head of each of them is. */
  sizeOf: (id: string) => number;
  /** How high what is written under them is. */
  under: (id: string, room: number) => number;
  /** How far apart two lines are that go the same way. */
  lane: number;
  /** Room for what each generation is called, over the top of it. */
  heading: number;
}

/** As near to where each of them wants to be as they go without being on top of one another. */
function settled(want: { at: number; wide: number }[], width: number): number[] {
  const groups: { sum: number; n: number; from: number; wide: number; items: number[] }[] = [];
  want.forEach(({ at, wide }, i) => {
    groups.push({ sum: at - wide / 2, n: 1, from: at - wide / 2, wide, items: [i] });
    for (;;) {
      const [a, b] = groups.slice(-2);
      if (!b || a.from + a.wide <= b.from + 0.01) break;
      groups.splice(-2, 2);
      const sum = a.sum + b.sum - b.n * a.wide;
      const n = a.n + b.n;
      groups.push({ sum, n, from: sum / n, wide: a.wide + b.wide, items: [...a.items, ...b.items] }); // prettier-ignore
    }
  });
  const out: number[] = [];
  // Off neither side of the page, and whoever that pushes up against pushed along with them.
  let least = 0;
  const from = groups.map((g) => {
    const x = Math.max(least, g.from);
    least = x + g.wide;
    return x;
  });
  let most = width;
  for (let g = groups.length - 1; g >= 0; g--) {
    from[g] = Math.min(from[g], most - groups[g].wide);
    most = from[g];
  }
  groups.forEach((g, k) => {
    let x = from[k];
    for (const i of g.items) {
      out[i] = x + want[i].wide / 2;
      x += want[i].wide;
    }
  });
  return out;
}

export function houseTreeOf(ids: string[], ties: Ties, sizes: HouseSizes): HouseTree {
  const { width, across, sizeOf, under, lane, heading } = sizes;
  const cell = width / across;
  const mean = (all: number[]) => all.reduce((sum, v) => sum + v, 0) / all.length;
  const room = cell - 10;
  const level = generationsOf(ids, ties);
  const here = new Set(ids);
  const of = (m: Map<string, string[]>, id: string) => (m.get(id) ?? []).filter((i) => here.has(i));

  // Whoever had children together, or married, next to one another.
  interface Unit {
    who: string[];
    x: number;
    row: number;
  }
  const unitOf = new Map<string, Unit>();
  const levels: Unit[][] = [];
  for (const id of ids) {
    if (unitOf.has(id)) continue;
    const beside = (a: string) => of(ties.partners, a).filter((b) => level.get(b) === level.get(id)); // prettier-ignore
    const all = [id];
    for (const a of all) for (const b of beside(a)) if (!all.includes(b)) all.push(b);
    // From whoever at one end of it only married the once.
    const who = [all.find((a) => beside(a).length === 1) ?? id];
    while (who.length < all.length) {
      const left = all.filter((a) => !who.includes(a));
      const next = left.filter((a) => beside(a).includes(who[who.length - 1])).sort((a, b) => beside(a).length - beside(b).length)[0]; // prettier-ignore
      who.push(next ?? left[0]);
    }
    const unit: Unit = { who, x: width / 2, row: 0 };
    for (const a of who) unitOf.set(a, unit);
    (levels[level.get(id)!] ??= []).push(unit);
  }
  const xOf = (id: string) => {
    const u = unitOf.get(id)!;
    return u.x + (u.who.indexOf(id) - (u.who.length - 1) / 2) * cell;
  };
  /**
   * Where the lines to somebody come down from: between the two of them, or from under each.
   * Whoever they were born to is one of those, and whoever took them in is another.
   */
  const rootsOf = (child: string): { ids: string[]; x: number }[] => {
    const all = of(ties.parents, child);
    const taken = (p: string) => ties.chosen.has(`${child}|${p}`);
    return [all.filter((p) => !taken(p)), all.filter(taken)].flatMap((some) => {
      const out: { ids: string[]; x: number }[] = [];
      const left = [...some];
      while (left.length > 0) {
        const a = left.shift()!;
        const u = unitOf.get(a)!;
        const k = left.findIndex((b) => unitOf.get(b) === u && Math.abs(u.who.indexOf(a) - u.who.indexOf(b)) === 1); // prettier-ignore
        const both = k >= 0 ? [a, left.splice(k, 1)[0]] : [a];
        out.push({ ids: both, x: mean(both.map(xOf)) });
      }
      return out;
    });
  };
  const wideOf = (u: Unit) => u.who.length * cell;
  const over = (u: Unit) => {
    const all = u.who.flatMap(
      (id) =>
      of(ties.parents, id).length > 0
        ? [rootsOf(id)[0].x]
        : [...of(ties.siblings, id).filter((s) => of(ties.parents, s).length > 0).map((s) => rootsOf(s)[0].x), ...(ties.loose.has(id) ? [xOf(ties.loose.get(id)!.to)] : [])], // prettier-ignore
    );
    return all.length > 0 ? mean(all) : null;
  };
  const below = (u: Unit) => {
    const all = [...new Set(u.who.flatMap((id) => of(ties.children, id)))];
    const own = (c: string) => rootsOf(c).find((r) => r.ids.some((id) => u.who.includes(id)))!.x;
    return all.length > 0 ? mean(all.map((c) => xOf(c) + u.x - own(c))) : null;
  };

  // One generation is as many rows as it takes, with whoever the family goes on from in the last.
  const rows: Unit[][] = [];
  const firstOf: number[] = [];
  levels.forEach((units, l) => {
    firstOf[l] = rows.length;
    const total = units.reduce((n, u) => n + u.who.length, 0);
    const lines = Math.ceil(total / across);
    const goesOn = (u: Unit) => u.who.some((id) => of(ties.children, id).length > 0);
    const from = (u: Unit) => u.who.flatMap((id) => of(ties.parents, id))[0] ?? '';
    const order = [...units].sort((a, b) => +goesOn(a) - +goesOn(b) || (from(a) < from(b) ? -1 : from(a) > from(b) ? 1 : 0)); // prettier-ignore
    let line: Unit[] = [];
    let left = total;
    const most = () => Math.min(across, Math.ceil(left / Math.max(1, lines - (rows.length - firstOf[l])))); // prettier-ignore
    let room_ = lines > 1 ? most() : across;
    for (const u of order) {
      const n = line.reduce((k, v) => k + v.who.length, 0);
      if (line.length > 0 && n + u.who.length > room_) {
        rows.push(line);
        left -= n;
        line = [];
        room_ = Math.max(most(), u.who.length);
      }
      line.push(u);
    }
    rows.push(line);
  });
  rows.forEach((row, r) => row.forEach((u) => (u.row = r)));
  const place = (row: Unit[], want: (u: Unit) => number | null, sort: boolean) => {
    const at = new Map(row.map((u) => [u, want(u) ?? u.x]));
    if (sort) row.sort((a, b) => at.get(a)! - at.get(b)!);
    // The same two the other way round, if that is the side what they come from is on.
    const xs = settled(row.map((u) => ({ at: at.get(u)!, wide: wideOf(u) })), width); // prettier-ignore
    row.forEach((u, i) => (u.x = xs[i]));
  };
  rows.forEach((row) => row.forEach((u, i) => (u.x = (i + 0.5) * (width / row.length))));
  for (let turn = 0; turn < 5; turn++) {
    rows.forEach((row) => {
      place(row, over, true);
      for (const u of row) {
        if (u.who.length < 2) continue;
        const wants = u.who.map((id) =>
          of(ties.parents, id).length > 0 ? rootsOf(id)[0].x : null,
        );
        const [a, b] = [wants[0], wants[wants.length - 1]];
        if ((a !== null && (b === null ? a > u.x : a > b)) || (a === null && b !== null && b < u.x)) u.who.reverse(); // prettier-ignore
      }
    });
    [...rows].reverse().forEach((row) => place(row, below, false));
  }
  // It leans whichever way the last of them were, unless it is stood up again.
  const upright = (u: Unit) => {
    const all = [over(u), below(u)].filter((x) => x !== null);
    return (all.length > 0 ? mean(all) : u.x) * 0.72 + (width / 2) * 0.28;
  };
  for (let turn = 0; turn < 3; turn++) rows.forEach((row) => place(row, upright, false));
  const sides = ids.map(xOf);
  const by = Math.max(cell / 2 - Math.min(...sides), Math.min(width - cell / 2 - Math.max(...sides), width / 2 - (Math.min(...sides) + Math.max(...sides)) / 2)); // prettier-ignore
  for (const row of rows) for (const u of row) u.x += by;

  // The lines, as far as which gap each goes down and along which space: how far down that is
  // comes after, when it is known how many of them there are in it.
  interface Run {
    key: string;
    kind: HouseStrand['kind'];
    of: string[];
    /** Whoever it comes down from, if that is anybody: brothers can be all that there is. */
    root: { x: number; ids: string[] };
    /** What it goes along with, in whichever space it is in. */
    whose: string;
    to: string;
    legs: { space: number; x: number; lane: number }[];
  }
  const runs: Run[] = [];
  /** Under each of the rows, after the one that is over the first of them. */
  const spaces: { from: number; to: number; whose: string }[][] = [[], ...rows.map(() => [])];
  const taken: number[][] = rows.map(() => []);
  const free = (x: number, r: number) =>
    x > 2 && x < width - 2 && rows[r].every((u) => u.who.every((id) => Math.abs(xOf(id) - x) >= cell / 2 - 3)); // prettier-ignore
  const passage = (r1: number, r2: number, from: number, to: number): number => {
    const crossed = rows.slice(r1, r2).map((_, i) => r1 + i);
    const at = crossed.flatMap((r) => rows[r].flatMap((u) => u.who.flatMap((id) => [-1, 1].map((s) => xOf(id) + (s * cell) / 2)))); // prettier-ignore
    const all = [from, to, ...at, 5, width - 5].filter((x) => crossed.every((r) => free(x, r)));
    const cost = (x: number) => Math.abs(x - from) + Math.abs(x - to) * 1.05 + (crossed.some((r) => taken[r].some((t) => Math.abs(t - x) < 5)) ? 9 : 0); // prettier-ignore
    const best = all.sort((a, b) => cost(a) - cost(b))[0] ?? from;
    const near = crossed.some((r) => taken[r].some((t) => Math.abs(t - best) < 4)) ? best + 5 : best; // prettier-ignore
    for (const r of crossed) taken[r].push(near);
    return near;
  };
  const families = new Map<string, { ids: string[]; x: number; row: number; kids: string[] }>();
  for (const id of ids)
    for (const { ids: from, x } of rootsOf(id)) {
      const key = [...from].sort().join('+');
      const f = families.get(key) ?? { ids: from, x, row: unitOf.get(from[0])!.row, kids: [] };
      f.kids.push(id);
      families.set(key, f);
    }
  const along = (space: number, whose: string, from: number, to: number) => {
    spaces[space + 1].push({ whose, from: Math.min(from, to), to: Math.max(from, to) });
    return { space, x: to, lane: 0 };
  };
  for (const [key, f] of families) {
    const byRow = new Map<number, string[]>();
    for (const k of f.kids) add(byRow, unitOf.get(k)!.row, k);
    for (const [row, kids] of byRow) {
      if (row <= f.row) continue;
      const way = row > f.row + 1 ? passage(f.row + 1, row, f.x, mean(kids.map(xOf))) : null;
      for (const kid of kids) {
        const legs = way === null
          ? [along(f.row, key, f.x, xOf(kid))]
          : [along(f.row, key, f.x, way), along(row - 1, key, way, xOf(kid))]; // prettier-ignore
        runs.push({
          key: `b:${kid}:${key}`,
          kind: f.ids.every((p) => ties.chosen.has(`${kid}|${p}`)) ? 'chosen' : 'born',
          of: [...f.ids, kid],
          root: { x: f.x, ids: f.ids },
          whose: key,
          to: kid,
          legs,
        });
      }
    }
  }
  // Brothers and sisters of whom nobody knows the parents are all on the one bough, over them.
  const boughs = new Set<string>();
  for (const id of ids) {
    if (boughs.has(id) || of(ties.parents, id).length > 0) continue;
    const all = [id];
    for (const a of all)
      for (const b of of(ties.siblings, a))
        if (!all.includes(b) && of(ties.parents, b).length === 0 && level.get(b) === level.get(id)) all.push(b); // prettier-ignore
    if (all.length < 2) continue;
    const key = `s:${[...all].sort().join('+')}`;
    const byRow = new Map<number, string[]>();
    for (const a of all) {
      boughs.add(a);
      add(byRow, unitOf.get(a)!.row, a);
    }
    const first = Math.min(...byRow.keys());
    const x = mean(byRow.get(first)!.map(xOf));
    for (const [row, some] of byRow) {
      const way = row > first ? passage(first, row, x, mean(some.map(xOf))) : null;
      for (const to of some) {
        const own = of(ties.siblings, to).filter((s) => all.includes(s));
        runs.push({
          key: `s:${to}`,
          kind: own.every((s) => ties.chosen.has(`${to}|${s}`)) ? 'chosen' : 'born',
          of: [to, ...all.filter((a) => a !== to)],
          root: { x, ids: [] },
          whose: key,
          to,
          legs: way === null ? [along(first - 1, key, x, xOf(to))] : [along(first - 1, key, x, way), along(row - 1, key, way, xOf(to))], // prettier-ignore
        });
      }
    }
  }
  // Which of the ones that would be over each other goes over which.
  const lanes = spaces.map((space) => {
    const whose = [...new Set(space.map((s) => s.whose))].map((w) => {
      const own = space.filter((s) => s.whose === w);
      return { w, from: Math.min(...own.map((s) => s.from)), to: Math.max(...own.map((s) => s.to)) }; // prettier-ignore
    });
    const ends: { from: number; to: number }[][] = [];
    const at = new Map<string, number>();
    for (const s of whose.sort((a, b) => a.to - a.from - (b.to - b.from))) {
      let k = ends.findIndex((l) => l.every((o) => o.to + 6 < s.from || s.to + 6 < o.from));
      if (k < 0) k = ends.push([]) - 1;
      ends[k].push(s);
      at.set(s.w, k);
    }
    return { at, n: ends.length };
  });
  for (const run of runs)
    for (const leg of run.legs) leg.lane = lanes[leg.space + 1].at.get(run.whose) ?? 0;

  // How far down it all is.
  const seats: HouseSeat[] = [];
  const seatOf = new Map<string, HouseSeat>();
  const feet: number[] = [];
  const heads: number[] = [];
  const out: HouseTree['rows'] = [];
  let y = lanes[0].n > 0 ? 4 + lane * (lanes[0].n + 1) : 0;
  rows.forEach((row, r) => {
    const who = row.flatMap((u) => u.who);
    const l = firstOf.indexOf(r);
    if (l >= 0) {
      out.push({ y: 0, from: y, ids: ids.filter((id) => level.get(id) === l) });
      y += heading;
    }
    heads[r] = y;
    y += Math.max(...who.map((id) => sizeOf(id) * 0.62));
    if (l >= 0) out[out.length - 1].y = y;
    for (const id of who) {
      const s = { id, x: xOf(id), y, w: sizeOf(id), room };
      seats.push(s);
      seatOf.set(id, s);
    }
    y += Math.max(...who.map((id) => sizeOf(id) / 2 + 8 + under(id, room)));
    feet[r] = y;
    y += r === rows.length - 1 ? 0 : 12 + lane * (lanes[r + 1].n + 1);
  });

  const strands: HouseStrand[] = [];
  const railOf = (space: number, k: number) => (space < 0 ? 0 : feet[space] + 10) + lane * (lanes[space + 1].n - k - 0.5); // prettier-ignore
  const wed = new Set<string>();
  for (const id of ids)
    for (const to of of(ties.partners, id)) {
      const key = [id, to].sort().join('+');
      const [a, b] = [seatOf.get(id)!, seatOf.get(to)!];
      if (wed.has(key) || a.y !== b.y || Math.abs(a.x - b.x) > cell * 1.1) continue;
      wed.add(key);
      for (const by of [-2.5, 2.5]) strands.push({ key: `w:${key}:${by}`, kind: 'wed', of: [id, to], path: [[a.x, a.y + by], [b.x, b.y + by]] }); // prettier-ignore
    }
  for (const { key, kind, root, to, legs, of: whose } of runs) {
    const end = seatOf.get(to)!;
    const path: Point[] = root.ids.length > 0 ? [[root.x, seatOf.get(root.ids[0])!.y]] : [];
    let x = root.x;
    for (const leg of legs) {
      const rail = railOf(leg.space, leg.lane);
      path.push([x, rail], [leg.x, rail]);
      x = leg.x;
    }
    strands.push({ key, kind, of: whose, to, path: [...path, [end.x, end.y]] });
  }
  // Somebody's half-brother, where it is only the parents of the one of them that are known.
  const said = new Set<string>();
  for (const id of ids) {
    if (of(ties.parents, id).length > 0) continue;
    for (const s of of(ties.siblings, id)) {
      if (boughs.has(id) && boughs.has(s)) continue;
      const key = [id, s].sort().join('+');
      if (said.has(key)) continue;
      said.add(key);
      const [a, b] = [seatOf.get(id)!, seatOf.get(s)!];
      const near = seats.some((o) => o.y === a.y && o !== a && o !== b && (o.x - a.x) * (o.x - b.x) < 0); // prettier-ignore
      if (a.y !== b.y) continue;
      const top = Math.min(a.y - a.w * 0.62, b.y - b.w * 0.62) - 10;
      strands.push({ key: `h:${key}`, kind: ties.chosen.has(`${id}|${s}`) ? 'chosen' : 'born', of: [id, s], path: near ? [[a.x, a.y], [a.x, top], [b.x, top], [b.x, b.y]] : [[a.x, a.y], [b.x, b.y]] }); // prettier-ignore
    }
  }
  for (const [id, { to, up }] of ties.loose) {
    const [a, b] = [seatOf.get(to), seatOf.get(id)];
    if (!a || !b) continue;
    const between = up === 2 ? rootsOf(to)[0] : undefined;
    if (between && between.ids.length === 2 && seatOf.get(between.ids[0])!.y > b.y) {
      // It is not known which of the two of them they are over, so it is both.
      const other = of(ties.partners, id).find((p) => seatOf.get(p)!.y === b.y);
      const x = other ? (b.x + seatOf.get(other)!.x) / 2 : b.x;
      const [row, end] = [unitOf.get(id)!.row, seatOf.get(between.ids[0])!.y];
      strands.push({ key: `l:${id}`, kind: 'born', of: [id, ...(other ? [other] : []), to], path: [[x, b.y], [x, feet[row] + 10], [between.x, feet[row] + 10], [between.x, end]] }); // prettier-ignore
      continue;
    }
    // Along over the row whichever of them is lower is in, and never behind anybody in between.
    const [hi, lo] = a.y <= b.y ? [a, b] : [b, a];
    const [r1, r2] = [unitOf.get(hi.id)!.row, unitOf.get(lo.id)!.row];
    if (r1 === r2) {
      const apart = Math.abs(a.x - b.x) > cell * 1.1;
      const top = heads[r1] - 6;
      strands.push({ key: `l:${id}`, kind: 'side', of: [to, id], path: apart ? [[a.x, a.y], [a.x, top], [b.x, top], [b.x, b.y]] : [[a.x, a.y], [b.x, b.y]] }); // prettier-ignore
      continue;
    }
    const way = r2 > r1 + 1 ? passage(r1 + 1, r2, hi.x, lo.x) : hi.x;
    const [first, last] = [feet[r1] + 8, feet[r2 - 1] + 8];
    strands.push({ key: `l:${id}`, kind: 'side', of: [to, id], path: [[hi.x, hi.y], [hi.x, first], [way, first], [way, last], [lo.x, last], [lo.x, lo.y]] }); // prettier-ignore
  }
  return { height: y, seats, strands, rows: out };
}
