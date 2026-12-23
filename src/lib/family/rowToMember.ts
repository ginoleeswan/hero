// src/lib/family/rowToMember.ts
import { nodeDates, type LifeDates } from './lifespan';
import type { FamilyMember, FamilyRelation, RelativeStatus } from './types';
import type { BranchSide } from './resolveKinship';

/** What has to be asked for, for there to be a row of it. */
export const FAMILY_ROW =
  'id, name, alias, role, relation, tier, modifiers, status, position, tree_parent_id, ' +
  'branch_side, related:related_hero_id ( id, name, avatar_url, portrait_url, image_md_url, ' +
  'image_url, power, alignment, born, died, reign_start, reign_end )';

export interface FamilyRow {
  id: string;
  name: string;
  alias: string | null;
  role: string;
  relation: FamilyRelation;
  tier: number;
  modifiers: string[] | null;
  status: RelativeStatus;
  position: number;
  tree_parent_id: string | null;
  branch_side: BranchSide;
  related:
    | ({
        id: string;
        name?: string;
        avatar_url: string | null;
        portrait_url: string | null;
        image_md_url: string | null;
        image_url: string | null;
        power: number | null;
        alignment: string | null;
      } & LifeDates)
    | null;
}

export function rowToMember(row: FamilyRow): FamilyMember {
  return {
    id: row.id,
    name: row.name,
    alias: row.alias,
    role: row.role,
    relation: row.relation,
    tier: row.tier,
    modifiers: row.modifiers ?? [],
    status: row.status,
    position: row.position,
    heroId: row.related?.id ?? null,
    pageName: row.related?.name ?? null,
    heroImage: row.related
      ? (row.related.portrait_url ?? row.related.image_md_url ?? row.related.image_url ?? null)
      : null,
    painted: !!row.related?.portrait_url,
    heroAvatar: row.related?.avatar_url ?? null,
    heroPower: row.related?.power ?? null,
    heroAlignment: row.related?.alignment ?? null,
    treeParentId: row.tree_parent_id,
    branchSide: row.branch_side,
    dates: row.related ? nodeDates(row.related) : null,
  };
}
