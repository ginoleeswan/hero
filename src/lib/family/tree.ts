// A family, however far back it goes: a generation to a row, and everybody under whoever they
// are really the child of. Who is above whom, and in what order, is worked out by
// lib/family/layoutFamily, the same as on the house pages. This has them where there is room for
// them on a page that is only ever as wide as the screen, with one line coming down through all
// of it to whoever it is about. Anybody who is not on the line is smaller, and to the side.
import { buildFamilyGraph } from './buildFamilyGraph';
import { HERO_ID, isLineal, layoutFamily } from './layoutFamily';
import { roleWords } from './seenFrom';
import { tierLabel } from './tierLabels';
import type { FamilyMember } from './types';

type Point = readonly [x: number, y: number];

export interface Seat {
  /** Nobody, for whoever the family belongs to. */
  member: FamilyMember | null;
  /** The middle of their head, and how wide what it is on is. */
  x: number;
  y: number;
  w: number;
  /** What there is for their name. */
  room: number;
}
export interface Strand {
  key: string;
  /** From nearer to them to further off, and the corners it goes round. */
  path: Point[];
  /** The one all of it comes off, born to, taken in by, married to, or not on the line at all. */
  kind: 'stem' | 'born' | 'chosen' | 'wed' | 'side';
}
export interface Tree {
  height: number;
  seats: Seat[];
  strands: Strand[];
  /** Each generation: what it is to them, from how far down to how far down it is, and how
   * far over the first of them is. */
  rows: { tier: number; label: string; y: number; from: number; to: number; left: number }[];
  /** Whoever is in it, with nobody saying what generation they are. */
  listed: FamilyMember[];
  /** How many generations are further off than was asked for. */
  deeper: number;
}
export interface TreeSizes {
  /** Across all of it. */
  width: number;
  wide: boolean;
  /** How many generations each way, if not all of them. */
  near?: number;
  /** On their own page: they are bigger, and the line comes in from over the top of it. */
  grand?: boolean;
}

const NAMES = { 2: 'Grandparents', 1: 'Parents', [-1]: 'Children', [-2]: 'Grandchildren' };
/** What each generation is is written down the side, and as much is left on the other. */
export const GUTTER = 108;
/** How far over the top of it the line comes in. */
export const INTO = 48;
/** How big somebody is who is not on the line. */
const LESS = 0.84;
/** How much of a head stands up out of what it is on. */
export const OVER = 0.1;
/** How big their name is, on the plate under them. */
export const plateOf = (w: number) => (w > 180 ? 23 : w > 130 ? 18 : 15);
/** How wide a corner is gone round. */
export const BEND = { wide: 36, narrow: 25 };
const CHOSEN = /adopt|foster|step|guardian|\bward\b|raised/;

export const kindOf = (m: FamilyMember) =>
  CHOSEN.test(`${m.modifiers.join(' ')} ${m.role}`.toLowerCase()) ? 'chosen' : 'born';

/** What they are to them, as anybody would say it. */
export function relationOf(m: FamilyMember): string {
  const said = roleWords(m);
  return said.charAt(0).toUpperCase() + said.slice(1);
}

/** As even as they go, with the longer ones first: five are three and two. */
function lines<T>(all: T[], most: number): T[][] {
  const n = Math.ceil(all.length / most);
  const out: T[][] = [];
  for (let i = 0, at = 0; i < n; i++) {
    const size = Math.ceil((all.length - at) / (n - i));
    out.push(all.slice(at, at + size));
    at += size;
  }
  return out;
}

export function treeOf(
  members: FamilyMember[],
  { width, wide, near = 99, grand = false }: TreeSizes,
): Tree {
  const w = wide ? 108 : 70;
  const his = wide ? (grand ? 208 : 152) : grand ? 132 : 104;
  const gap = wide ? 56 : Math.min(52, (width - w * 3) / 2);
  const BENT = wide ? BEND.wide : BEND.narrow;
  const between = wide ? 84 : 66;
  // Over the top of a row: how far up the rail they hang from is, and where their generation
  // starts. On a phone what it is called has to go in there, over the rail and not under it.
  const rise = wide ? 44 : 28;
  const edge = wide ? 44 : 60;
  const cx = width / 2;
  const across = wide
    ? Math.max(3, Math.min(7, Math.floor((width - 2 * GUTTER + gap) / (w + gap))))
    : 3;
  const side = wide ? Math.min(3, (across - 1) >> 1) : 1;

  const graph = buildFamilyGraph(members);
  const order = new Map(layoutFamily(graph).nodes.map((n) => [n.id, n.x]));
  const all = graph.tiers
    .flatMap((t) => t.nodes.map((n) => n.member))
    // "Wayne Family" is not somebody.
    .filter((m) => m.role || m.heroId || m.relation !== 'other')
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0) || a.position - b.position);
  const every = [...new Set(all.map((m) => m.tier))].sort((a, b) => b - a);
  const tiers = every.filter((t) => Math.abs(t) <= near);
  const listed = [...graph.unplaced, ...graph.asides, ...graph.footnotes];

  const seats: Seat[] = [];
  const strands: Strand[] = [];
  const rows: Tree['rows'] = [];
  const placed = new Map<string, Seat>();
  /** How far above the middle of somebody the row they are in starts. */
  const tops = new Map<Seat, number>();
  let y = 0;
  const seat = (member: FamilyMember | null, x: number, size: number, room: number): Seat => {
    const s = { member, x, y, w: size, room };
    seats.push(s);
    placed.set(member?.id ?? HERO_ID, s);
    return s;
  };
  const strand = (kind: Strand['kind'], path: Point[]) =>
    strands.push({ key: `${strands.length}`, kind, path });
  const sizeOf = (m: FamilyMember, close = isLineal(m.relation)) =>
    Math.round(w * (close ? 1 : LESS));
  const reach = (row: { member: FamilyMember | null; size: number }[]) => {
    const each = row.map(({ member, size }) => {
      const two = (words: string, letter: number) => words.length * letter > size + gap - 10;
      const words = member
        ? 8 + (two(member.name, 7.6) ? 36 : 18) + (two(member.role, 6.4) ? 32 : 16)
        : 8 + plateOf(his) * 1.34 + 10;
      return [size * (0.5 + OVER), size / 2 + words];
    });
    return [Math.max(...each.map((e) => e[0])), Math.max(...each.map((e) => e[1]))];
  };
  /** One row of them, at these places from the middle. */
  const row = (who: { member: FamilyMember; x: number }[]): Seat[] => {
    const [high, low] = reach(who.map(({ member }) => ({ member, size: sizeOf(member) })));
    y += high;
    const made = who.map(({ member, x }) => {
      const s = seat(member, cx + x, sizeOf(member), w + gap - 10);
      tops.set(s, high);
      return s;
    });
    y += low + between;
    return made;
  };
  const spread = (who: FamilyMember[]) => {
    const apart = who.length % 2 ? 0 : Math.max(0, BENT + (wide ? 6 : 12) - gap / 2);
    return who.map((member, i) => {
      const from = i - (who.length - 1) / 2;
      return { member, x: from * (w + gap) + Math.sign(from) * apart };
    });
  };
  /** Half to each side, so that the line goes down between them. */
  const sides = (who: FamilyMember[]) => {
    const half = Math.ceil(who.length / 2);
    const apart = Math.max(gap / 2, BENT + 6) + (w * LESS) / 2;
    return who.map((member, i) => ({
      member,
      x: i < half ? -apart - (half - 1 - i) * (w + gap) : apart + (i - half) * (w + gap),
    }));
  };
  /** Everybody since the last one of these is one generation. */
  const label = (tier: number, label: string, at: number) => {
    const from = rows.length > 0 ? rows[rows.length - 1].to : -edge;
    const left = Math.min(...seats.filter((s) => Math.abs(s.y - at) < 1).map((s) => s.x - s.w / 2));
    if (y > from) rows.push({ tier, label, y: at, from, to: y - edge, left });
  };

  // A sister-in-law is a wife's sister or a brother's wife, and it is not written down which: the
  // tree is told she is the wife's, and Crystal is not Vision's. So she is there, and on no branch.
  const above = (m: FamilyMember) =>
    m.treeParentId && !(m.relation === 'in_law' && m.tier === 0)
      ? placed.get(m.treeParentId)
      : undefined;
  /** From the side of somebody round into the line, or out of it round to them. */
  const join = (s: Seat, onto: 1 | -1) => {
    if (!s.member || Math.abs(s.x - cx) < 1) return;
    strand(kindOf(s.member), [[cx, s.y + onto * BENT * 2], [cx, s.y], [s.x, s.y]]); // prettier-ignore
  };

  /**
   * Out of the line at this height, along, and down to them. The further off somebody is the
   * higher up theirs starts, so that it goes over everybody else's and not through them.
   */
  const arch = (s: Seat, from: number, rail: number, start: number, kind = kindOf(s.member!)) => {
    const off = Math.abs(s.x - from) / (w + gap);
    const lift = Math.min(wide ? 27 : 12, Math.max(0, off - 1) * 13);
    strand(kind as Strand['kind'], [[from, Math.min(start, rail - lift - 8)], [from, rail - lift], [s.x, rail - lift + 5], [s.x, s.y]]); // prettier-ignore
  };
  const hang = (s: Seat, rail: number, kind?: 'side') => arch(s, cx, rail, rail - BENT, kind as ReturnType<typeof kindOf>); // prettier-ignore

  // Everybody who came before, from the furthest back.
  const ids = new Set(all.map((m) => m.id));
  const hung = (m: FamilyMember) => !!m.treeParentId && ids.has(m.treeParentId);
  let top: number | null = null;
  for (const tier of tiers.filter((t) => t > 0)) {
    const [line, rest] = [all.filter((m) => m.tier === tier && isLineal(m.relation)), all.filter((m) => m.tier === tier && !isLineal(m.relation))]; // prettier-ignore
    const made: Seat[] = [];
    // Where there is room they are in the one row, with whoever is on the line in the middle.
    const together = wide && line.length > 0 && line.length + rest.length <= across - (line.length % 2 ? 0 : 1); // prettier-ignore
    for (const who of together ? [] : lines(rest, wide ? across - (across % 2) : 2)) {
      const at = row(sides(who));
      made.push(...at);
      // They are off the line, and where it is not known what from it is off the line there is.
      for (const s of at) if (!hung(s.member!) && top !== null) strand('side', [[cx, s.y], [s.x, s.y]]); // prettier-ignore
    }
    for (const who of lines(line, wide ? across : line.length === 3 ? 3 : 2)) {
      const on = spread(who);
      const end = Math.max(...on.map((o) => o.x));
      const beside = together ? rest.map((member, i) => ({ member, x: (i % 2 ? 1 : -1) * (end + (w + gap) * ((i >> 1) + 1)) })) : []; // prettier-ignore
      const at = row([...on, ...beside]);
      made.push(...at);
      const rail = at[0].y - (tops.get(at[0]) ?? 0) - rise;
      // Whoever has the same mother and father as one of them comes off above them.
      for (const s of at.slice(on.length)) if (!hung(s.member!) && top !== null) hang(s, rail, 'side'); // prettier-ignore
      const own = at.slice(0, on.length).filter((s) => !hung(s.member!));
      if (own.length > 0) top ??= own[0].y + (own.some((s) => Math.abs(s.x - cx) < 1) ? 0 : BENT);
      own.forEach((s) => join(s, 1));
    }
    if (made.length > 0)
      label(tier, tier === 1 && rest.length > 0 ? 'Parents, aunts and uncles' : tierLabel(tier, NAMES), (made.find((s) => isLineal(s.member!.relation)) ?? made[0]).y); // prettier-ignore
  }

  // Them, with whoever they married, and their brothers and sisters.
  const level = all.filter((m) => m.tier === 0);
  const of = (relation: string) => level.filter((m) => m.relation === relation);
  const [spouses, siblings] = [of('spouse'), of('sibling')];
  const others = level.filter((m) => m.relation !== 'spouse' && m.relation !== 'sibling');
  const beside = siblings.slice(0, Math.max(0, side * 2 - Math.min(2, spouses.length)));
  const left = [...spouses.slice(1, 2), ...beside.slice(0, spouses.length ? side - +(spouses.length > 1) : Math.ceil(beside.length / 2))]; // prettier-ignore
  const right = [...spouses.slice(0, 1), ...beside.filter((m) => !left.includes(m))];
  // Whoever else there is goes where there is still room, before they have a row of their own.
  const more = [...spouses.slice(2), ...others];
  while (more.length > 0 && right.length < side) right.push(more.shift()!);
  while (more.length > 0 && left.length < side) left.push(more.shift()!);
  const over = siblings.filter((m) => !left.includes(m) && !right.includes(m));
  const born = top !== null;
  for (const who of lines(over, wide ? across - (across % 2) : 2)) {
    const at = row(sides(who));
    if (!born) top ??= at[0].y + BENT;
    at.forEach((s) => join(s, born ? -1 : 1));
  }
  const [high, low] = reach([
    { member: null, size: his },
    ...[...left, ...right].map((member) => ({ member, size: sizeOf(member, true) })),
  ]);
  const bar = y - rise;
  y += high;
  // As far off as leaves what they are called on the page.
  const first = Math.min(his / 2 + w / 2 + gap, cx - (w + gap - 10) / 2);
  const me = seat(null, cx, his, 2 * (first - (w + gap - 10) / 2) - 10);
  tops.set(me, high);
  const step = side > 1 ? Math.min(w + gap, (cx - first - w / 2) / (side - 1)) : 0;
  const place = (who: FamilyMember[], way: -1 | 1) =>
    who.forEach((m, i) => {
      const s = seat(m, cx + way * (first + i * step), sizeOf(m, true), w + gap - 10); // prettier-ignore
      tops.set(s, high);
      if (m.relation === 'spouse') {
        for (const by of [-2.5, 2.5])
          strand('wed', [
            [cx, me.y + by],
            [s.x, me.y + by],
          ]);
      } else if (m.relation === 'sibling') {
        if (born) hang(s, bar);
        else
          strand(kindOf(m), [
            [cx, me.y],
            [s.x, me.y],
          ]);
      }
    });
  place(left, -1);
  place(right, 1);
  y += low + between;
  for (const who of lines(more, wide ? across - (across % 2) : 2)) row(sides(who));

  label(0, siblings.length > 0 ? 'Brothers and sisters' : '', me.y);

  // Everybody who came after.
  let bottom = me.y;
  for (const tier of tiers.filter((t) => t < 0)) {
    const [line, rest] = [all.filter((m) => m.tier === tier && isLineal(m.relation)), all.filter((m) => m.tier === tier && !isLineal(m.relation))]; // prettier-ignore
    const made: Seat[] = [];
    // With more of them than go in a row, the line goes down between them to the next one, or
    // it would be the ones in the middle whose children those were.
    for (const who of lines(line, line.length > across ? across - (across % 2 || 2) : across)) {
      const at = row(spread(who));
      made.push(...at);
      const own = at.filter((s) => !hung(s.member!));
      if (own.length === 0) continue;
      // One rail over all of them, and a line down to each: who was born to them is not to
      // look as if it is by way of who was not.
      const rail = own[0].y - (tops.get(own[0]) ?? 0) - rise;
      const under = own.some((s) => Math.abs(s.x - cx) < 1);
      for (const s of own) if (Math.abs(s.x - cx) > 1) hang(s, rail); // prettier-ignore
      bottom = under && kindOf(own.find((s) => Math.abs(s.x - cx) < 1)!.member!) === 'born' ? own[0].y : rail - (under ? 0 : BENT); // prettier-ignore
      if (under && bottom < own[0].y)
        strand('chosen', [
          [cx, bottom - 40],
          [cx, own[0].y],
        ]);
    }
    for (const who of lines(rest, wide ? across - (across % 2) : 2)) made.push(...row(sides(who)));
    if (made.length > 0) label(tier, tierLabel(tier, NAMES), made[0].y);
  }

  // Whoever is known to be somebody's in particular: one line from between the two of them
  // down to their child, and one from a parent out to all of theirs.
  const groups = new Map<string, Seat[]>();
  for (const s of seats) {
    const to = s.member && above(s.member);
    if (!to || to === s) continue;
    const key = `${s.member!.treeParentId}|${s.y}|${isLineal(s.member!.relation)}`;
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  /** Straight down or up at this place, whether it is behind somebody it has nothing to do with. */
  const crosses = (x: number, a: number, b: number, but: Seat[]) =>
    seats.some(
      (s) =>
        !but.includes(s) &&
        Math.abs(s.x - x) < s.w * 0.55 &&
        s.y > Math.min(a, b) &&
        s.y < Math.max(a, b),
    );
  for (const group of groups.values()) {
    const to = above(group[0].member!)!;
    // It would look as if they were that one's. What they are is written under them.
    if (!isLineal(group[0].member!.relation) && crosses(to.x, to.y, group[0].y, [to, ...group])) continue; // prettier-ignore
    const kind = (s: Seat): Strand['kind'] => (isLineal(s.member!.relation) ? kindOf(s.member!) : 'side'); // prettier-ignore
    const y0 = group[0].y;
    if (Math.abs(y0 - to.y) < 1) {
      group.forEach((s) =>
        strand('side', [
          [to.x, s.y],
          [s.x, s.y],
        ]),
      );
    } else if (y0 < to.y) {
      const mid = (group[0].x + group[group.length - 1].x) / 2;
      const turn = to.y - (tops.get(to) ?? 0) - rise;
      for (const s of group) if (Math.abs(s.x - mid) > 1) strand(kind(s), [[mid, y0 + BENT * 2], [mid, y0], [s.x, y0]]); // prettier-ignore
      strand(kind(group[0]), [[to.x, to.y], [to.x, turn], [mid, turn], [mid, y0 + (group.length > 1 ? BENT : 0)]]); // prettier-ignore
    } else {
      const turn = y0 - (tops.get(group[0]) ?? 0) - rise;
      for (const s of group) arch(s, to.x, turn, to.y, kind(s) as ReturnType<typeof kindOf>); // prettier-ignore
    }
  }
  const start = top ?? me.y;
  if (start < me.y) strands.unshift({ key: 'up', kind: 'stem', path: [[cx, me.y], [cx, grand ? -INTO : start]] }); // prettier-ignore
  if (bottom > me.y) strands.unshift({ key: 'down', kind: 'stem', path: [[cx, me.y], [cx, bottom]] }); // prettier-ignore

  return {
    height: Math.round(y - between),
    seats: seats.length > 1 ? seats : [],
    strands,
    rows: rows.length > 1 ? rows : [],
    listed,
    deeper: every.length - tiers.length,
  };
}
