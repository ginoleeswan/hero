// What the two halves of the fight builder say to each other: the stage, which
// shows who has been picked, and the deck, which is who there is to pick.
import type { Fighter } from '../clash/clash';

/** Somebody who has been picked: what the card they were tapped on already knew. */
export interface PickedHero {
  id: string;
  name: string;
  portrait_url?: string | null;
  image_url?: string | null;
  publisher?: string | null;
}

/** 'a' is yours, on the left and facing right. 'b' is who they are up against. */
export type Side = 'a' | 'b';

/** Fighters a side. */
export type Size = 1 | 2 | 3 | 4 | 5;

export interface Build {
  size: Size;
  a: PickedHero[];
  b: PickedHero[];
  /** Whose seat the next pick goes to. */
  turn: Side;
}

/** Where something is in the window, in points. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type DeckFilter = 'all' | 'heroes' | 'villains' | 'marvel' | 'dc' | 'more' | 'teams';

export interface DeckSection {
  key: string;
  /** "Batman's enemies". Null when it is simply everybody. */
  label: string | null;
  heroes: PickedHero[];
}

export interface FightBuilder {
  build: Build;
  /** Both sides seat by seat, `size` long: null is a seat nobody has. Somebody
   *  who is dropped leaves their own seat empty, and nobody else moves up. */
  seats: Record<Side, (Fighter | null)[]>;
  /** Every seat taken. */
  full: boolean;
  /** Somebody on each side, so there is a fight to be had. */
  ready: boolean;
  /** Where that fight is. Null until `ready`. */
  href: string | null;
  /** Restoring a link's line-ups: not empty, just not here yet. */
  restoring: boolean;
  /** Takes the next open seat. The turn passes on when a side fills up. */
  pick: (hero: PickedHero) => void;
  /** Gives the seat back, and the turn with it. */
  drop: (id: string) => void;
  setSize: (size: Size) => void;
  setTurn: (side: Side) => void;
  clear: () => void;
  /** A ready-made team, into the open seats of whoever's turn it is. */
  pickTeam: (squadId: string) => void;
  /** Who would fill every open seat: enemies across from allies. Changes nothing itself. */
  deal: () => Promise<{ a: PickedHero[]; b: PickedHero[] }>;
  /** Seats them all at once. */
  seat: (dealt: { a: PickedHero[]; b: PickedHero[] }) => void;
  deck: {
    query: string;
    setQuery: (q: string) => void;
    filter: DeckFilter;
    setFilter: (f: DeckFilter) => void;
    sections: DeckSection[];
    loading: boolean;
    /** Searched, and nobody is called that. */
    nobody: boolean;
    more: () => void;
  };
}
