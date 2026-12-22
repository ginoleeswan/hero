// Two teams somebody picked themselves, as squads the battle can be played with.
import { figureOf } from '../game/figures';
import { PLAIN_TINT, SQUADS, type Fighter, type Squad } from './clash';

export interface RosterHero {
  id: string;
  name: string;
  portrait_url?: string | null;
  image_url?: string | null;
  intelligence: number | null;
  strength: number | null;
  speed: number | null;
  durability: number | null;
  power: number | null;
  combat: number | null;
}

/**
 * A fighter's numbers in TESTS order. A number the catalogue does not have is
 * filled with the average of the ones it does, so it neither wins nor loses a
 * round on its own.
 */
export function statsOf(h: RosterHero): number[] {
  const raw = [h.strength, h.speed, h.intelligence, h.durability, h.power, h.combat];
  const known = raw.filter((n): n is number => n !== null);
  const middle = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 50;
  return raw.map((n) => Math.round(n ?? middle));
}

export function draftSquad(roster: RosterHero[]): Squad {
  const fighters = roster.map((h): Fighter => ({
    id: h.id,
    name: h.name,
    stats: statsOf(h),
    ...(figureOf(h.id) ?? { ar: null, tint: PLAIN_TINT }),
    art: h.portrait_url ?? h.image_url ?? null,
  }));
  const captain = roster[0]?.name ?? '';
  const known = SQUADS.find(
    (s) =>
      s.fighters.length === roster.length &&
      s.fighters.every((f) => roster.some((h) => h.id === f.id)),
  );
  return {
    id: roster.map((h) => h.id).join('.'),
    // "Team Wolverine": a bare captain's name would read like one against one.
    name: known?.name ?? (roster.length > 1 ? `Team ${captain}` : captain),
    fighters,
  };
}
