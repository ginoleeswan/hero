/**
 * Make icons for the people who have none, nine to a picture.
 *
 *   yarn icons                     who is next, what it would cost, and what to do now
 *   yarn icons make [--sheets 3]   draw the next nine, or 27. It says what it costs first
 *   yarn icons make --who 69,370   draw these people
 *   yarn icons check               look at what came back, and keep what is good
 *   yarn icons take 4 sheet.png    use a sheet that was drawn by hand on Meshy's own page
 *   yarn icons link                once the new icons are on the site, show them everywhere
 *
 * How it works, and what it is careful about: docs/architecture/icons.md. The look of the
 * icons is all in style.md, beside this.
 */
import { execFile, execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import { readAllowance, weigh } from '../../cloudinary/allowance.ts';
import { BadSheet, cut } from './cut.ts';
import { canBe, headsOf } from './faces.ts';
import leaveOut from './leave-out.json' with { type: 'json' };
import * as meshy from './meshy.ts';
import { check } from './page.ts';
import { heads, PLACES, proof, samples, words } from './sheet.ts';
import { iconFile, load, queue, save, sheetFile, WORK, type Sheet, type State } from './state.ts';
import { database, personOf, rowsOf, whoIsNext, type Person } from './who.ts';

const say = (...lines: string[]) => console.log(lines.join('\n'));
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`; // prettier-ignore

/** The keys, here or in the main folder when this is one of its worktrees. */
const MAIN = join(
  dirname(
    resolve(execFileSync('git', ['rev-parse', '--git-common-dir'], { encoding: 'utf8' }).trim()),
  ),
  '.env.local',
);

const OUT = new Set(Object.values(leaveOut).flat());

/** Whether Cloudinary has room for this many paintings to be fetched. Not knowing is a no. */
const roomFor = (many: number): Promise<boolean> =>
  readAllowance().then(
    (now) => weigh(now, many * 2).ok,
    () => false,
  );

/** Everybody a sheet could be drawn from. `given` lets anybody in, whatever is said of them. */
function drawable(state: State, all: Person[], paintings: boolean): Person[] {
  const byHand = (id: string) => ['png', 'jpg', 'jpeg', 'webp', 'avif'].some((type) => existsSync(join(WORK, 'given', `${id}.${type}`))); // prettier-ignore
  return queue(state, all).filter((p) => byHand(p.id) || (!OUT.has(p.id) && canBe(p, paintings)));
}

const everybody = async (state: State, paintings: boolean): Promise<Person[]> =>
  drawable(state, await whoIsNext(database('read')), paintings);

const NO_KEY = [
  'There is no Meshy key yet.',
  '  1. Make one at https://www.meshy.ai/developers/keys',
  `  2. Add it as a line of its own, MESHY_API_KEY=..., to ${MAIN}`,
  '',
  "Or draw it by hand on Meshy's own page, with the picture and the words saved above,",
  'and give the result back with: yarn icons take <sheet number> <file>',
];

async function status(): Promise<void> {
  const state = await load();
  const [room, all] = await Promise.all([roomFor(PLACES), whoIsNext(database('read'))]);
  const next = drawable(state, all, room);
  const later = drawable(state, all, true).length - next.length;
  const count = (now: string) => Object.values(state.people).filter((p) => p.now === now).length;
  const sheets = Math.ceil(next.length / PLACES);
  say(
    `Up to ${plural(next.length, 'person', 'people')} to draw: ${plural(sheets, 'sheet')}, ${plural(sheets * meshy.PRICE, 'credit')} at most.`,
    'Whoever has no clear face in their picture is passed over, and costs nothing.',
    `Next: ${next.slice(0, PLACES).map((p) => p.name).join(', ') || 'nobody'}.`, // prettier-ignore
  );
  if (later) say(`${later.toLocaleString('en')} more can be drawn once Cloudinary has room for their paintings.`); // prettier-ignore
  if (meshy.hasKey()) say(`You have ${plural(await meshy.balance(), 'credit')}.`);
  if (count('kept')) say(`${count('kept')} kept so far, in public/icons.`);
  const open = state.sheets.filter((s) => s.now === 'drawing' || s.now === 'unsure');
  if (open.length) return say('', `${plural(open.length, 'sheet')} still out. Fetch with: yarn icons make`); // prettier-ignore
  if (count('look')) return say('', `${count('look')} waiting to be looked at: yarn icons check`);
  if (next.length) say('', `One sheet is ${meshy.PRICE} credits: yarn icons make`);
}

/** Heads for the next sheet: from the front of the queue, passing over whoever has no face. */
async function gather(line: Person[], many: number, paintings: boolean) {
  const got: { p: Person; file: string }[] = [];
  while (got.length < many && line.length > 0) {
    const some = line.splice(0, many - got.length);
    const found = await headsOf(WORK, some, paintings);
    for (const p of some) {
      const head = found.get(p.id);
      if (head && 'file' in head) got.push({ p, file: head.file });
      else say(`  Passing over ${p.name}: ${head?.why ?? 'nothing to go by'}.`);
    }
  }
  return got;
}

async function prepare(state: State, line: Person[], already: number, paintings: boolean) {
  const got = await gather(line, PLACES, paintings);
  if (got.length === 0) return null;
  const people = got.map((g) => g.p);
  const { image, key } = await heads(got.map((g) => g.file));
  const n = Math.max(0, ...state.sheets.map((s) => s.n)) + 1;
  const prompt = words(await readFile(join(import.meta.dirname, 'style.md'), 'utf8'), people, key);
  await mkdir(join(WORK, 'sheets'), { recursive: true });
  await writeFile(sheetFile(n, 'heads.jpg'), image);
  await writeFile(sheetFile(n, 'samples.png'), await samples(key));
  await writeFile(sheetFile(n, 'words.txt'), prompt);
  await writeFile(sheetFile(n, 'look.jpg'), await proof(image, people, already + 1));
  const sheet: Sheet = { n, ids: people.map((p) => p.id), task: null, now: 'ready', credits: 0 };
  state.sheets.push(sheet);
  return { sheet, people };
}

/** Whatever was sent and not heard of: Meshy has it, or it goes back in the queue. */
async function settle(state: State): Promise<void> {
  for (const sheet of state.sheets.filter((s) => s.now === 'unsure')) {
    const task = await meshy.lookFor(await readFile(sheetFile(sheet.n, 'words.txt'), 'utf8'));
    if (task) Object.assign(sheet, { task: task.id, now: 'drawing' });
    else Object.assign(sheet, { now: 'refused', why: 'It never got there' });
    say(`Sheet ${sheet.n}, which I lost touch with, ${task ? 'did get there' : 'never got there, and was not paid for'}.`); // prettier-ignore
    await save(state);
  }
}

/** Meshy will not draw this sheet. If it never will, whoever is on it is left alone. */
function refused(state: State, sheet: Sheet, error: meshy.Refused): void {
  sheet.now = 'refused';
  sheet.why = error.message;
  say(`Meshy would not draw sheet ${sheet.n}: ${error.message}`, 'Nothing was paid for it, and I have not asked again.'); // prettier-ignore
  if (!error.forGood) return;
  for (const id of sheet.ids) state.people[id] = { now: 'out', tries: 0, flaw: null };
  say('Everybody on it is set aside. To try some of them: yarn icons make --who <ids>', `  ${sheet.ids.join(',')}`); // prettier-ignore
}

/** Fetch every sheet that is out, and cut it up. Nothing here costs anything. */
async function collect(state: State): Promise<number> {
  const out = state.sheets.filter((s) => s.now === 'drawing');
  if (out.length === 0) return 0;
  say(`Waiting for ${plural(out.length, 'sheet')}. This takes a minute or two.`);
  let cutUp = 0;
  await Promise.all(
    out.map(async (sheet) => {
      try {
        const { image, credits } = await meshy.finished(sheet.task as string);
        sheet.credits = credits;
        await writeFile(sheetFile(sheet.n, 'drawn.png'), image);
        cutUp += await cutSheet(state, sheet, image);
      } catch (error) {
        if (error instanceof meshy.Refused) refused(state, sheet, error);
        else say(`Sheet ${sheet.n}: ${error instanceof Error ? error.message : String(error)}`);
      }
      await save(state);
    }),
  );
  return cutUp;
}

async function cutSheet(state: State, sheet: Sheet, image: Buffer): Promise<number> {
  await mkdir(join(WORK, 'icons'), { recursive: true });
  let icons;
  try {
    icons = await cut(image, sheet.ids.length);
  } catch (error) {
    if (!(error instanceof BadSheet)) throw error;
    say(`Sheet ${sheet.n} is no use: ${error.message} It is at ${sheetFile(sheet.n, 'drawn.png')}`);
    sheet.now = 'cut';
    for (const id of sheet.ids)
      state.people[id] = { now: 'again', tries: (state.people[id]?.tries ?? 0) + 1, flaw: null };
    return 0;
  }
  for (const { at, icon, flaw } of icons) {
    const id = sheet.ids[at];
    const tries = (state.people[id]?.tries ?? 0) + 1;
    if (icon) await writeFile(iconFile(id), icon);
    state.people[id] = { now: icon ? 'look' : 'again', tries, flaw };
  }
  sheet.now = 'cut';
  return icons.filter((i) => i.icon).length;
}

async function make(sheets: number, who: string[] | null): Promise<void> {
  const state = await load();
  // Whatever was got ready and never sent is got ready afresh.
  state.sheets = state.sheets.filter((s) => s.now !== 'ready' || existsSync(sheetFile(s.n, 'drawn.png'))); // prettier-ignore
  if (meshy.hasKey()) {
    await settle(state);
    if ((await collect(state)) > 0) return check(state);
  }

  const room = await roomFor((who?.length ?? sheets * PLACES) * 2);
  let line = who ? (await rowsOf(database('read'), who)).map(personOf) : await everybody(state, room); // prettier-ignore
  const wanted = who ? Math.ceil(line.length / PLACES) : sheets;
  const before = state.sheets.length;
  for (;;) {
    const rest = [...line];
    state.sheets.length = before;
    const ready = [];
    for (let i = 0; i < wanted; i++) {
      const one = await prepare(state, rest, i * PLACES, room);
      if (one) ready.push(one);
    }
    if (ready.length === 0) return say('There is nobody left to draw.');
    const people = ready.flatMap((r) => r.people);
    const cost = ready.length * meshy.PRICE;
    say('', ...people.map((p, i) => `  ${String(i + 1).padStart(2)}  ${p.name}`), '');
    const looks = ready.map((r) => sheetFile(r.sheet.n, 'look.jpg'));
    say(`The heads they will be drawn from: ${looks.join(', ')}`);
    if (!process.stdin.isTTY) return say('Run this in a terminal to go on: it asks before it spends anything.'); // prettier-ignore
    execFile('open', looks);
    if (!meshy.hasKey()) {
      await save(state);
      return say('', ...NO_KEY);
    }
    const have = await meshy.balance();
    say('', `This costs ${plural(cost, 'credit')}. You have ${plural(have, 'credit')}, and would have ${(have - cost).toLocaleString('en')} left.`); // prettier-ignore
    if (cost > have) return say('That is not enough.');
    const terminal = createInterface({ input: process.stdin, output: process.stdout });
    const answer = (await terminal.question('Type yes to draw them, or the numbers of anybody to leave out: ')).trim(); // prettier-ignore
    terminal.close();
    const numbers = answer.split(/[\s,]+/).map(Number);
    if (answer && numbers.every((n) => people[n - 1])) {
      for (const n of numbers) {
        const { id } = people[n - 1];
        line = line.filter((p) => p.id !== id);
        if (!who) state.people[id] = { now: 'out', tries: 0, flaw: null };
      }
      continue;
    }
    if (answer.toLowerCase() !== 'yes') return say('Nothing was sent, and nothing was spent.');
    await send(state, ready.map((r) => r.sheet)); // prettier-ignore
    if ((await collect(state)) > 0) await check(state);
    return;
  }
}

/** One after another, so that if one costs more than it should, that is the only one. */
async function send(state: State, sheets: Sheet[]): Promise<void> {
  for (const sheet of sheets) {
    const [image, sample, prompt] = await Promise.all([
      readFile(sheetFile(sheet.n, 'heads.jpg')),
      readFile(sheetFile(sheet.n, 'samples.png')),
      readFile(sheetFile(sheet.n, 'words.txt'), 'utf8'),
    ]);
    // Written down before it is sent. If this stops half way, it is known what is not known.
    sheet.now = 'unsure';
    await save(state);
    try {
      const task = await meshy.draw(prompt, image, sample);
      Object.assign(sheet, { task: task.id, now: 'drawing', credits: task.consumed_credits ?? 0 });
      await save(state);
      if (sheet.credits > meshy.PRICE) {
        say(`Sheet ${sheet.n} cost ${sheet.credits} credits and not ${meshy.PRICE}, so I have stopped there.`); // prettier-ignore
        break;
      }
    } catch (error) {
      if (error instanceof meshy.Refused) refused(state, sheet, error);
      else {
        sheet.why = error instanceof Error ? error.message : String(error);
        say(`I lost touch with Meshy on sheet ${sheet.n} (${sheet.why}).`, 'It may have been paid for, so I have not sent it again. Run yarn icons make later: it looks for it first.'); // prettier-ignore
      }
      break;
    }
  }
  // Anything that was not reached goes back in the queue.
  state.sheets = state.sheets.filter((s) => s.now !== 'ready');
  await save(state);
}

async function take(n: number, file: string): Promise<void> {
  const state = await load();
  const sheet = state.sheets.find((s) => s.n === n);
  if (!sheet) throw new Error(`There is no sheet ${n}.`);
  if (sheet.now === 'cut') throw new Error(`Sheet ${n} has been cut up already.`);
  const image = await readFile(file);
  await writeFile(sheetFile(n, 'drawn.png'), image);
  const many = await cutSheet(state, sheet, image);
  await save(state);
  if (many > 0) await check(state);
}

const SITE = 'https://mythique.app';

/** Show the new icons everywhere. Only the ones that are really on the site by now. */
async function link(): Promise<void> {
  const state = await load();
  const kept = Object.keys(state.people).filter((id) => state.people[id].now === 'kept');
  const db = database('read');
  const waiting = (await rowsOf(db, kept)).filter((r) => !r.avatar_url);
  if (waiting.length === 0) return say('There are no new icons to show.');
  const live: typeof waiting = [];
  for (let i = 0; i < waiting.length; i += 12) {
    const some = waiting.slice(i, i + 12);
    const there = await Promise.all(
      some.map(async ({ id }) => {
        const res = await fetch(`${SITE}/icons/${id}.webp`, { method: 'HEAD' }).catch(() => null);
        // The site answers everything it does not know with its own page.
        return res?.ok && res.headers.get('content-type')?.startsWith('image/');
      }),
    );
    live.push(...some.filter((_, k) => there[k]));
  }
  const not = waiting.length - live.length;
  if (not > 0) say(`${plural(not, 'icon is', 'icons are')} not on the site yet: they go up with public/icons.`); // prettier-ignore
  if (live.length === 0) return;
  say(`${live.map((r) => r.name).join(', ')}.`);
  if (!process.stdin.isTTY)
    return say('Run this in a terminal to go on: it changes the live site.');
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await terminal.question(`Type yes to show ${plural(live.length, 'this icon', 'these icons')} on the live site: `); // prettier-ignore
  terminal.close();
  if (answer.trim().toLowerCase() !== 'yes') return say('Nothing was changed.');
  const write = database('write');
  let done = 0;
  for (const { id, name } of live) {
    // Only where there is still none: somebody may have been given one in the meantime.
    const { error } = await write
      .from('heroes')
      .update({ avatar_url: `${SITE}/icons/${id}.webp` })
      .eq('id', id)
      .is('avatar_url', null);
    if (error) say(`${name}: ${error.message}`);
    else done++;
  }
  say(`${plural(done, 'icon is', 'icons are')} on the site now.`);
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { sheets: { type: 'string', default: '1' }, who: { type: 'string' } },
});
const [command = 'status', ...rest] = positionals;
// What is set first stays, so this folder's own comes before the other.
for (const file of ['.env.local', MAIN]) if (existsSync(file)) process.loadEnvFile(file);
try {
  const sheets = Number(values.sheets);
  if (command === 'status') await status();
  else if (command === 'make' && sheets >= 1 && Number.isInteger(sheets))
    await make(sheets, values.who?.split(',').map((id) => id.trim()) ?? null);
  else if (command === 'check') await check(await load());
  else if (command === 'take' && rest.length === 2) await take(Number(rest[0]), rest[1]);
  else if (command === 'link') await link();
  else say('yarn icons, or yarn icons make | check | take | link. See scripts/art/icons/index.ts');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
