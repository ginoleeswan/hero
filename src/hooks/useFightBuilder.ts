// Everything the fight builder knows. The rules of picking are in
// lib/matchmaker/builder, "Surprise me" is in lib/matchmaker/deal, and this is
// what ties them to the catalogue and to the address bar.
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { resolveBattleRoute } from '../lib/battleRoute';
import { findSquad, PLAIN_TINT, SQUADS, type Fighter } from '../lib/clash/clash';
import { getHeroesByIds, getRelatedHeroes, searchHeroes } from '../lib/db/heroes';
import type { AlignmentFilter, PublisherFilter } from '../lib/db/heroes/types';
import { figureOf } from '../lib/game/figures';
import {
  buildAddress,
  emptyTable,
  reduce,
  type Hint,
  type Seat,
  type Table,
} from '../lib/matchmaker/builder';
import { dealFight, FAMOUS } from '../lib/matchmaker/deal';
import { deckSections, rankCircle, type Shown } from '../lib/matchmaker/deck';
import type { DeckFilter, FightBuilder, PickedHero, Side, Size } from '../lib/matchmaker/types';
import { useHeroSearchInfinite } from '../lib/query/heroQueries';
import { flushWhenBlank, useDebouncedValue } from './useDebouncedValue';
import { useScreenFocused } from './useScreenFocused';

const HALF_HOUR = 1000 * 60 * 30;
/** After the last tap. Past the moment the router tidies the address itself. */
const WRITE_MS = 250;
const TYPING_MS = 200;
/** This page, whether it was opened empty or with somebody already on it. */
const HERE = /\/compare(\/[^/]+)?\/pick\/?$/;

const WHO: Record<DeckFilter, [PublisherFilter, AlignmentFilter]> = {
  all: ['All', 'All'],
  heroes: ['All', 'Heroes'],
  villains: ['All', 'Villains'],
  marvel: ['Marvel', 'All'],
  dc: ['DC', 'All'],
  more: ['Other', 'All'],
  // The deck shows its own list for these, and the roster waits underneath.
  teams: ['All', 'All'],
};

const picked = (f: Fighter): PickedHero => ({ id: f.id, name: f.name, portrait_url: f.art });
/** The famous people that ship with the app, for when the catalogue cannot be reached. */
const SPARE: PickedHero[] = [
  ...new Map(SQUADS.flatMap((s) => s.fighters).map((f) => [f.id, picked(f)])).values(),
];

/** The stage only draws somebody again if they are a different object, so the
 *  same pick is always the same fighter. */
const FIGHTERS = new WeakMap<PickedHero, Fighter>();
function fighterOf(seat: Seat): Fighter | null {
  if (!seat) return null;
  const known = FIGHTERS.get(seat);
  if (known) return known;
  const fighter: Fighter = {
    id: seat.id,
    name: seat.name,
    // Nothing on this page is decided on numbers. The fight looks them up itself.
    stats: [50, 50, 50, 50, 50, 50],
    ...(figureOf(seat.id) ?? { ar: null, tint: PLAIN_TINT }),
    art: seat.portrait_url ?? seat.image_url ?? null,
  };
  FIGHTERS.set(seat, fighter);
  return fighter;
}

const related = (id: string, kind: Hint['kind']) => ({
  queryKey: ['matchmaker', kind, id],
  staleTime: HALF_HOUR,
  queryFn: async () => {
    // Plenty of them, because the likely ones are not always the famous ones.
    const [people, [about]] = await Promise.all([
      getRelatedHeroes(id, kind, { limit: 60 }),
      getHeroesByIds([id]),
    ]);
    return rankCircle(kind, about, people);
  },
});

const famous = (client: QueryClient) =>
  client.fetchQuery({
    queryKey: ['matchmaker', 'famous'],
    staleTime: HALF_HOUR,
    queryFn: () => searchHeroes('', 'All', FAMOUS),
  });

export interface FightStart {
  size?: Size;
  a?: string[];
  b?: string[];
  turn?: Side;
}

/** Whoever this address named, while they are looked up. Read once, on arrival. */
function useRestored(start: FightStart, load: (heroes: PickedHero[]) => void): boolean {
  const [ids] = useState(() => [...(start.a ?? []), ...(start.b ?? [])]);
  const [restoring, setRestoring] = useState(ids.length > 0);
  const loadNow = useRef(load);
  useEffect(() => {
    if (ids.length === 0) return;
    let here = true;
    getHeroesByIds(ids)
      .then((heroes) => here && loadNow.current(heroes))
      .catch(() => undefined)
      .finally(() => here && setRestoring(false));
    return () => {
      here = false;
    };
  }, [ids]);
  return restoring;
}

/** Keeps the address in step with the table, on web, while this page is the one up. */
function useAddress(table: Table, quiet: boolean) {
  const focused = useScreenFocused();
  const address = buildAddress(table);
  // Whatever the page opened with is already in the address, or is a link that
  // could not be looked up just now, which is no reason to throw it away.
  const [opened, setOpened] = useState<string | null>(null);
  if (opened === null && !quiet) setOpened(address);
  const changed = useRef(false);
  useEffect(() => {
    if (Platform.OS !== 'web' || quiet || !focused || opened === null) return;
    if (address !== opened) changed.current = true;
    if (!changed.current) return;
    const timer = setTimeout(() => {
      const { location, history } = window;
      if (!HERE.test(location.pathname)) return;
      if (location.pathname + location.search === address) return;
      try {
        // The router finds its place by what is in `state`, so it is handed back.
        history.replaceState(history.state, '', address);
      } catch {
        // Safari allows a hundred of these every half a minute. The next one will do.
      }
    }, WRITE_MS);
    return () => clearTimeout(timer);
  }, [address, opened, quiet, focused]);
}

export function useFightBuilder(
  start: FightStart,
  /** For a test, or a daily fight that is the same for everybody. */
  random: () => number = Math.random,
): FightBuilder {
  const client = useQueryClient();
  const [table, dispatch] = useReducer(reduce, start, (s) =>
    emptyTable(s.size ?? 1, s.turn ?? 'a'),
  );
  const restoring = useRestored(start, (heroes) => {
    const known = new Map(heroes.map((h) => [h.id, h]));
    const side = (ids: string[] = []) => ids.flatMap((id) => known.get(id) ?? []);
    dispatch({
      type: 'load',
      size: start.size,
      a: side(start.a),
      b: side(start.b),
      turn: start.turn,
    });
  });
  useAddress(table, restoring);

  // ── the deck ──────────────────────────────────────────────────────────────
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DeckFilter>('all');
  const asked = useDebouncedValue(query, TYPING_MS, flushWhenBlank).trim();
  // A search is for anybody at all: a filter that is out of sight while typing
  // would only be a reason not to find somebody.
  const [publisher, alignment] = WHO[asked ? 'all' : filter];
  const roster = useHeroSearchInfinite(asked, publisher, alignment);

  /** What the list on screen is a list of, which trails what was asked for. */
  const [shown, setShown] = useState<Shown>({ query: '', filter: 'all' });
  if (!roster.isPlaceholderData && (shown.query !== asked || shown.filter !== filter)) {
    setShown({ query: asked, filter });
  }

  const { hint } = table;
  const near = useQuery({
    ...related(hint?.hero.id ?? '', hint?.kind ?? 'enemy'),
    enabled: hint !== null,
    placeholderData: keepPreviousData,
  });
  /** The last hint whose people are here. It stays up until the next one's are, so
   *  a heading is never over somebody else's friends. */
  const [ready, setReady] = useState<Hint | null>(null);
  if (ready !== hint && (hint === null || (near.isFetched && !near.isPlaceholderData))) {
    setReady(hint);
  }

  // Their enemies are wanted the moment the turn passes, so they are fetched as
  // soon as there is somebody to have enemies.
  const captain = table.a[0]?.id;
  useEffect(() => {
    if (captain) void client.prefetchQuery(related(captain, 'enemy'));
  }, [client, captain]);

  const { data, isError } = roster;
  const everybody = useMemo((): PickedHero[] => {
    if (data) return data.pages.flat();
    return isError && !shown.query && shown.filter === 'all' ? SPARE : [];
  }, [data, isError, shown]);
  const circle = near.data;
  const sections = useMemo(
    () => deckSections({ shown, everybody, hint: ready, circle: circle ?? [] }),
    [shown, everybody, ready, circle],
  );

  const { hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = roster;
  const more = useCallback(() => {
    if (isError && !data) void refetch();
    else if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [isError, data, refetch, hasNextPage, isFetchingNextPage, fetchNextPage]);

  // ── the fight ─────────────────────────────────────────────────────────────
  const { size, a, b, turn, seats } = table;
  const deal = useCallback(
    () =>
      dealFight(
        { size, a, b },
        {
          famous: () => famous(client),
          related: (id, kind) => client.fetchQuery(related(id, kind)),
          spare: SPARE,
          hasFigure: (id) => figureOf(id) !== null,
          random,
        },
      ),
    [client, size, a, b, random],
  );

  return {
    build: useMemo(() => ({ size, a, b, turn }), [size, a, b, turn]),
    seats: useMemo(() => ({ a: seats.a.map(fighterOf), b: seats.b.map(fighterOf) }), [seats]),
    full: a.length === size && b.length === size,
    ready: a.length > 0 && b.length > 0,
    href: useMemo(
      () =>
        resolveBattleRoute(
          a.map((h) => h.id),
          b.map((h) => h.id),
        ),
      [a, b],
    ),
    restoring,
    pick: useCallback((hero: PickedHero) => dispatch({ type: 'pick', hero }), []),
    drop: useCallback((id: string) => dispatch({ type: 'drop', id }), []),
    setSize: useCallback((next: Size) => dispatch({ type: 'size', size: next }), []),
    setTurn: useCallback((side: Side) => dispatch({ type: 'turn', side }), []),
    clear: useCallback(() => dispatch({ type: 'clear' }), []),
    pickTeam: useCallback((squadId: string) => {
      const squad = findSquad(squadId);
      if (squad) dispatch({ type: 'team', heroes: squad.fighters.map(picked) });
    }, []),
    deal,
    seat: useCallback(
      (dealt: { a: PickedHero[]; b: PickedHero[] }) => dispatch({ type: 'dealt', ...dealt }),
      [],
    ),
    deck: {
      query,
      setQuery,
      filter,
      setFilter,
      sections,
      loading: roster.isPending,
      nobody: shown.query !== '' && !roster.isPending && !isError && everybody.length === 0,
      more,
    },
  };
}
