// Everybody in a house as they are drawn on the one tree: who they are, what is written under
// them, and what they all are to one another in words, for whoever is pressed.
import { useMemo } from 'react';
import { familiesOf, tiesOf, type Ties } from '../lib/family/houseTree';
import { placeOf, whenOf } from '../lib/family/houseWords';
import { headShapeForRole, type HeadShape } from '../lib/family/kinshipGender';
import { headOf } from '../lib/family/heads';
import { nodeDates } from '../lib/family/lifespan';
import { treeDisplayName } from '../lib/family/displayName';
import type { FamilyMember } from '../lib/family/types';
import type { HouseEdge, HouseMember } from './useHouse';

/** With more of them than this they are drawn smaller, and dates say more than relations do. */
const MANY = 16;

export interface HousePerson extends FamilyMember {
  heroId: string;
  crowned: boolean;
  /** Their own name in full. */
  full: string;
  /** Somebody has drawn them, or painted them. */
  drawn: boolean;
  gender: 'm' | 'f' | null;
}
export interface HouseFamily {
  people: Map<string, HousePerson>;
  ties: Ties;
  /** Everybody who is joined to everybody else, the most of them first. */
  families: string[][];
  /** Whoever is of the house, with nobody saying what they are to any of it. */
  alone: string[];
  many: boolean;
}

/** "The Targaryens": whose surname nobody on their own tree needs. */
export const surnameOf = (house: string) => house.replace(/^House (of )?/, '');

export function useHouseTree(
  house: string | undefined,
  members: HouseMember[],
  links: HouseEdge[],
  focusId: string | null,
): HouseFamily {
  return useMemo(() => {
    const ids = members.map((m) => m.id);
    const ties = tiesOf(ids, links);
    const byId = new Map(members.map((m) => [m.id, m]));
    const many = members.length > MANY;
    const lasts = new Map<string, number>();
    for (const { name } of members) {
      const last = name.split(' ').slice(1).pop();
      if (last) lasts.set(last, (lasts.get(last) ?? 0) + 1);
    }
    const shown = (id: string) => treeDisplayName(byId.get(id)!.name.split(' / ')[0], `The ${surnameOf(house ?? '')}`); // prettier-ignore
    /** Shorter still, as somebody's father: there are nine Baratheons, and one Steffon. */
    const brief = (id: string) => {
      if (!byId.has(id)) return undefined;
      const words = byId.get(id)!.name.split(' / ')[0].split(' ');
      return words.length > 1 && lasts.get(words[words.length - 1])! > 1 ? words.slice(0, -1).join(' ') : shown(id); // prettier-ignore
    };
    const roles = new Map<string, string[]>();
    const dead = new Set<string>();
    for (const l of links) {
      if (l.role) roles.set(l.related_hero_id, [...(roles.get(l.related_hero_id) ?? []), l.role]);
      if (/deceased/i.test(`${l.status ?? ''} ${l.role ?? ''}`)) dead.add(l.related_hero_id);
    }
    const own = new Map(links.filter((l) => l.hero_id === focusId && l.role).map((l) => [l.related_hero_id, l.role!])); // prettier-ignore
    const people = new Map(
      members.map((m): [string, HousePerson] => {
        const known = /^[mf]/i.exec(m.gender ?? '')?.[0].toLowerCase();
        // Whoever is written down as somebody's father is a man, if nothing else says so.
        const read = roles
          .get(m.id)
          ?.map(headShapeForRole)
          .find((s) => s !== 'neutral');
        const gender = known === 'm' || known === 'f' ? known : read ? (read === 'masculine' ? 'm' : 'f') : null; // prettier-ignore
        const shape: HeadShape = gender === 'm' ? 'masculine' : gender === 'f' ? 'feminine' : 'neutral'; // prettier-ignore
        const crowned = !!m.reign_start;
        const when = crowned ? nodeDates(m) : many ? whenOf({ ...m, gender }) : null;
        const near = many ? undefined : own.get(m.id)?.replace(/\([^)]*\)/g, '').split(',')[0].trim(); // prettier-ignore
        // "Father" on its own does not say whose.
        const said = when ?? (near ? `${brief(focusId!)}’s ${near.toLowerCase()}` : placeOf({ ...m, gender }, ties, brief, !many)); // prettier-ignore
        return [
          m.id,
          {
            id: m.id,
            heroId: m.id,
            name: shown(m.id),
            full: m.name,
            alias: null,
            role: said.charAt(0).toUpperCase() + said.slice(1),
            relation: 'other',
            tier: 0,
            modifiers: [],
            // In three centuries of them everybody is, and saying so says nothing.
            status: !many && dead.has(m.id) ? 'deceased' : null,
            position: 0,
            heroImage: m.portrait_url ?? m.image_md_url ?? m.image_url,
            painted: !!m.portrait_url,
            heroAvatar: m.avatar_url,
            heroPower: null,
            heroAlignment: m.alignment,
            treeParentId: null,
            branchSide: null,
            dates: null,
            shape,
            crowned: many && crowned,
            drawn: !!m.avatar_url || headOf(m.id) !== null,
            gender,
          },
        ];
      }),
    );
    const all = familiesOf(ids, ties);
    return { people, ties, many, families: all.filter((f) => f.length > 1), alone: all.filter((f) => f.length === 1).flat() }; // prettier-ignore
  }, [house, members, links, focusId]);
}
