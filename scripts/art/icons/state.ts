// What has been asked for, what came back and what was thought of it. In .icons, which is
// not part of the repository: it is this computer's work in progress.
import { existsSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const WORK = '.icons';
const FILE = join(WORK, 'state.json');
/** Somebody who has been drawn this often and turned down is left alone. */
export const TRIES = 3;

export interface Sheet {
  n: number;
  ids: string[];
  /** Meshy's name for it. Without one it was never sent, or it is not known that it was. */
  task: string | null;
  now: 'ready' | 'drawing' | 'unsure' | 'refused' | 'cut';
  credits: number;
  why?: string;
}

export interface Drawn {
  now: 'look' | 'again' | 'kept' | 'out';
  tries: number;
  flaw: string | null;
}

export interface State {
  sheets: Sheet[];
  people: Record<string, Drawn>;
}

export const load = async (): Promise<State> =>
  existsSync(FILE)
    ? (JSON.parse(await readFile(FILE, 'utf8')) as State)
    : { sheets: [], people: {} };

/** Written beside and then moved, so that stopping half way loses nothing already paid for. */
export async function save(state: State): Promise<void> {
  await mkdir(WORK, { recursive: true });
  await writeFile(`${FILE}.new`, `${JSON.stringify(state, null, 2)}\n`);
  await rename(`${FILE}.new`, FILE);
}

export const sheetFile = (n: number, what: string) =>
  join(WORK, 'sheets', `${String(n).padStart(2, '0')}-${what}`);
export const iconFile = (id: string) => join(WORK, 'icons', `${id}.png`);

/** Everybody who is spoken for: on a sheet that is out, waiting to be looked at, or done. */
export function taken(state: State): Set<string> {
  const out = state.sheets.filter((s) => s.now === 'drawing' || s.now === 'unsure');
  return new Set([
    ...out.flatMap((s) => s.ids),
    ...Object.keys(state.people).filter((id) => state.people[id].now !== 'again'),
  ]);
}

/** Who goes on the next sheets: whoever was turned down first, and then as they come. */
export function queue<P extends { id: string }>(state: State, people: readonly P[]): P[] {
  const gone = taken(state);
  const left = people.filter((p) => !gone.has(p.id));
  const again = (p: P) => state.people[p.id]?.now === 'again';
  return [...left.filter(again), ...left.filter((p) => !again(p))];
}

export type Verdict = 'keep' | 'again' | 'out';

/** What was decided on the page. Being turned down for the third time is being left out. */
export function decide(state: State, id: string, verdict: Verdict): void {
  const one = state.people[id];
  if (!one || one.now !== 'look') return;
  if (verdict === 'keep') one.now = 'kept';
  else one.now = verdict === 'out' || one.tries >= TRIES ? 'out' : 'again';
}
