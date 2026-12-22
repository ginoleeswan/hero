// What somebody has added to the encyclopedia, put together so that the same thing done
// to thirty characters is said once, with the thirty of them under it.
import {
  describeContribution,
  parsePgArrayLiteral,
  type MyContribution,
} from '../db/contributions';

export interface AddedGroup {
  key: string;
  title: string;
  line: string;
  /** Everybody it was done to, once each. */
  heroes: { id: string; name: string }[];
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** As a person would write it: a list is kept as `{a,b}`. */
function plain(raw: string | null): string {
  const v = (raw ?? '').trim();
  return v.startsWith('{') && v.endsWith('}') ? parsePgArrayLiteral(v).join(', ') : v;
}

const STATE: Record<MyContribution['status'], string> = {
  pending: 'Waiting to be checked',
  approved: '',
  rejected: 'Not used',
  superseded: 'Replaced by a newer edit',
};
const ORDER = Object.keys(STATE) as MyContribution['status'][];

/** Longer than this is a paragraph, and no use as a heading. */
const SHORT = 40;

export function groupAdded(list: MyContribution[]): AddedGroup[] {
  const what = (c: MyContribution) => `${c.status}|${c.kind}|${c.target_field ?? ''}`;
  const value = (c: MyContribution) => (c.kind === 'field' ? plain(c.new_value) : '');
  // A value is only worth a heading of its own if more than one character was given it.
  const given = new Map<string, Set<string>>();
  for (const c of list) {
    const key = `${what(c)}|${value(c)}`;
    given.set(key, (given.get(key) ?? new Set()).add(c.hero_id));
  }
  const groups = new Map<string, { first: MyContribution; shared: string; heroes: Map<string, string> }>(); // prettier-ignore
  for (const c of list) {
    const v = value(c);
    const shared = v && v.length <= SHORT && given.get(`${what(c)}|${v}`)!.size > 1 ? v : '';
    const key = `${what(c)}|${shared}`;
    const group = groups.get(key) ?? { first: c, shared, heroes: new Map() };
    group.heroes.set(c.hero_id, c.hero_name);
    groups.set(key, group);
  }
  return [...groups]
    .map(([key, { first, shared, heroes }]) => {
      const label = capital(describeContribution(first));
      const many = heroes.size === 1 ? '1 character' : `${heroes.size} characters`;
      const done = shared ? `${label} of ${many}` : `For ${many}`;
      return {
        key,
        title: shared || label,
        line: [done, STATE[first.status]].filter(Boolean).join(' · '),
        heroes: [...heroes].map(([id, name]) => ({ id, name })),
        rank: ORDER.indexOf(first.status),
      };
    })
    .sort((a, b) => a.rank - b.rank || b.heroes.length - a.heroes.length)
    .map(({ rank: _, ...group }) => group);
}

/** Everything that is in the encyclopedia now because of them. */
export function addedLine(list: MyContribution[]): string {
  const n = list.filter((c) => c.status === 'approved').length;
  if (n === 0) return 'Every edit is checked before it goes in.';
  return n === 1
    ? '1 edit of yours is in the encyclopedia.'
    : `${n} edits of yours are in the encyclopedia.`;
}
