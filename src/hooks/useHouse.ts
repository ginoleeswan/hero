// src/hooks/useHouse.ts
// Everything the house page needs, in one call, shared by the web and native
// views so neither owns the fetching.
import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import {
  buildKinshipGraph,
  findKinshipPath,
  describeKinship,
  type KinshipDescription,
} from '../lib/family/kinshipPath';
import type { FamilyMember, FamilyRelation, RelativeStatus } from '../lib/family/types';
import type { BranchSide } from '../lib/family/resolveKinship';
import { nodeDates, recordedSpan } from '../lib/family/lifespan';
import { assignGenerations, type Generations } from '../lib/family/generations';

export interface House {
  slug: string;
  name: string;
  universe: string;
  words: string | null;
  seat: string | null;
  sigil_tint: string | null;
  blurb: string | null;
}

export interface HouseMember {
  id: string;
  name: string;
  portrait_url: string | null;
  avatar_url: string | null;
  image_url: string | null;
  image_md_url: string | null;
  alignment: string | null;
  gender: string | null;
  fame_score: number | null;
  summary: string | null;
  born: string | null;
  died: string | null;
  reign_start: string | null;
  reign_end: string | null;
  via: string;
}

export interface HouseEdge {
  hero_id: string;
  related_hero_id: string;
  relation: string;
  role: string | null;
  tier: number;
  branch_side: string | null;
  /**
   * The hero this row hangs off in the lineage chain. `hero_relatives` stores a
   * pointer to another ROW; `get_house` resolves it to that row's hero so it
   * survives the re-projection below, where row ids no longer exist.
   */
  tree_parent_hero_id: string | null;
  position: number;
  modifiers: string[] | null;
  status: string | null;
}

interface HousePayload {
  house: House;
  members: HouseMember[];
  edges: HouseEdge[];
}

const faceOf = (m: HouseMember) => ({
  heroImage: m.portrait_url ?? m.image_md_url ?? m.image_url,
  painted: !!m.portrait_url,
  heroAvatar: m.avatar_url,
  heroPower: null,
  heroAlignment: m.alignment,
});

/**
 * The relatives of one member, in the shape FamilyCanvas already speaks.
 *
 * The canvas is rooted on a person, so the house payload — which is a flat graph
 * — is re-projected around whoever is in focus. Doing it here rather than in the
 * view is what lets both platform views stay thin.
 */
export function relativesOf(payload: HousePayload, focusId: string): FamilyMember[] {
  const byId = new Map(payload.members.map((m) => [m.id, m]));
  const own = payload.edges.filter((e) => e.hero_id === focusId && byId.has(e.related_hero_id));
  // Ids in the projected list are edge-scoped, so a chain link only resolves if
  // the parent is also one of THIS person's relatives.
  const reachable = new Set(own.map((e) => e.related_hero_id));
  return own.map((e) => {
    const other = byId.get(e.related_hero_id)!;
    return {
      id: `${e.hero_id}:${e.related_hero_id}`,
      name: other.name,
      alias: null,
      role: e.role ?? e.relation,
      relation: e.relation as FamilyRelation,
      tier: e.tier,
      modifiers: e.modifiers ?? [],
      status: (e.status ?? null) as RelativeStatus,
      position: e.position,
      heroId: other.id,
      ...faceOf(other),
      // Remapped into this list's edge-scoped id space, so deep forebears
      // hang off the right ancestor instead of falling out of the chart into
      // the "generation unrecorded" list.
      treeParentId:
        e.tree_parent_hero_id && reachable.has(e.tree_parent_hero_id)
          ? `${e.hero_id}:${e.tree_parent_hero_id}`
          : null,
      branchSide: (e.branch_side ?? null) as BranchSide,
      dates: nodeDates(other),
    };
  });
}

/**
 * Who the house opens on: the most famous member who actually has kin inside it.
 *
 * Not simply the most famous. House Richards opens on Reed, whose one recorded
 * relative is Immortus — outside the house — so the page greeted everyone with
 * "has no recorded kin" while fifteen edges sat underneath it. Payload order is
 * already fame order, so this keeps it and skips past the kinless.
 */
export function openingFocus(
  members: { id: string }[],
  edges: { hero_id: string; related_hero_id: string }[],
): string | null {
  const known = new Set(members.map((m) => m.id));
  const hasKin = new Set(edges.filter((e) => known.has(e.related_hero_id)).map((e) => e.hero_id));
  return (members.find((m) => hasKin.has(m.id)) ?? members[0])?.id ?? null;
}

/**
 * What can only be said about the set. Derived from rows already loaded; null
 * where the catalogue records nothing, and the banner then omits it.
 */
export interface DynastyFacts {
  /** How many of them wore a crown. */
  crowned: number;
  /** Outer bounds of every date the house carries: "1–305 AC". */
  span: string | null;
}

/** The banner's worth of a house — everything but the graph. */
export interface HouseChrome extends House {
  memberCount: number;
}

export interface UseHouseResult {
  house: House | null;
  /**
   * The house's identity, which arrives well before its lineage does.
   *
   * `get_house` walks a graph and takes ~200ms plus the round trip; the eight
   * rows of `houses` come back almost immediately. Splitting them lets the page
   * open on a finished banner — crest, name, words, seat — with only the tree
   * and the roster still filling in, instead of holding the entire screen blank
   * behind the slowest thing on it.
   */
  chrome: HouseChrome | null;
  members: HouseMember[];
  /** House-level facts for the banner, derived from the members. */
  dynasty: DynastyFacts;
  /** Every member on one ladder — see `lib/family/generations`. */
  generations: Generations<HouseMember>;
  /** Relatives of the focused member, ready for FamilyCanvas. */
  relatives: FamilyMember[];
  /** The same for anybody else of the house, from what is here already. */
  relativesFrom: (id: string) => FamilyMember[];
  /** Everything there is written down about who is what to whom. */
  links: HouseEdge[];
  focusId: string | null;
  /** The kinship answer, when a second person is named. */
  kinship: KinshipDescription | null;
  /** Hero ids on the lit path, focus and target included. */
  pathIds: Set<string>;
  isLoading: boolean;
  error: Error | null;
  /** Re-run the house fetch. Paired with `error`. */
  retry: () => void;
}

/**
 * @param slug   house to load
 * @param focus  member the tree is rooted on; defaults to the most famous
 * @param withId second member, for "how are these two related?"
 */
export function useHouse(
  slug: string | undefined,
  focus?: string | null,
  withId?: string | null,
): UseHouseResult {
  // Runs beside the graph query, not after it — the point is to beat it.
  const { data: chrome } = useQuery({
    queryKey: ['houseChrome', slug],
    enabled: !!slug,
    staleTime: 60 * 60 * 1000,
    queryFn: async (): Promise<HouseChrome | null> => {
      const { data: row, error: chromeError } = await supabase
        .from('houses')
        .select('slug, name, universe, words, seat, sigil_tint, blurb, house_members(count)')
        .eq('slug', slug!)
        .maybeSingle();
      if (chromeError) throw new Error(chromeError.message);
      if (!row) return null;
      // PostgREST returns an embedded aggregate as a one-row array.
      const { house_members: counted, ...house } = row as House & {
        house_members: { count: number }[] | null;
      };
      return { ...house, memberCount: counted?.[0]?.count ?? 0 };
    },
  });

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['house', slug],
    enabled: !!slug,
    // The graph is small and never changes between deploys, so it is worth
    // holding: every re-root and pathfind after the first load is free.
    staleTime: 60 * 60 * 1000,
    queryFn: async (): Promise<HousePayload | null> => {
      const { data: payload, error: rpcError } = await supabase.rpc('get_house', {
        p_slug: slug!,
      });
      if (rpcError) throw new Error(rpcError.message);
      return (payload as unknown as HousePayload) ?? null;
    },
  });

  const retry = useCallback(() => void refetch(), [refetch]);

  return useMemo(() => {
    const empty: UseHouseResult = {
      house: null,
      chrome: chrome ?? null,
      members: [],
      dynasty: { crowned: 0, span: null },
      generations: { bands: [], unplaced: [] },
      relatives: [],
      relativesFrom: () => [],
      links: [],
      focusId: null,
      kinship: null,
      pathIds: new Set(),
      isLoading,
      error: (error as Error) ?? null,
      retry,
    };
    if (!data?.house) return empty;

    // An unknown ?focus is ignored rather than shown empty — a stale or hand-
    // edited link should still land on the house.
    const known = new Set(data.members.map((m) => m.id));
    const focusId =
      (focus && known.has(focus) ? focus : null) ?? openingFocus(data.members, data.edges);
    const generations = assignGenerations(data.members, data.edges);
    const dynasty: DynastyFacts = {
      crowned: data.members.filter((m) => m.reign_start).length,
      span: recordedSpan(data.members),
    };
    if (!focusId)
      return { ...empty, house: data.house, members: data.members, dynasty, generations };

    let kinship: KinshipDescription | null = null;
    const pathIds = new Set<string>();
    if (withId && known.has(withId) && withId !== focusId) {
      const graph = buildKinshipGraph(
        data.edges.map((e) => ({
          from: e.hero_id,
          to: e.related_hero_id,
          relation: e.relation,
          role: e.role,
        })),
      );
      const steps = findKinshipPath(graph, focusId, withId);
      if (steps) {
        const nameOf = (id: string) => data.members.find((m) => m.id === id)?.name ?? id;
        const genderOf = (id: string) =>
          data.members.find((m) => m.id === id)?.gender as 'Male' | 'Female' | null;
        kinship = describeKinship(steps, focusId, nameOf, genderOf);
        pathIds.add(focusId);
        for (const s of steps) pathIds.add(s.toId);
      }
    }

    return {
      house: data.house,
      chrome: chrome ?? null,
      members: data.members,
      dynasty,
      generations,
      relatives: relativesOf(data, focusId),
      relativesFrom: (id) => relativesOf(data, id),
      links: data.edges,
      focusId,
      kinship,
      pathIds,
      isLoading,
      error: (error as Error) ?? null,
      retry,
    };
  }, [data, chrome, focus, withId, isLoading, error, retry]);
}
