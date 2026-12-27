// Works out who is on the cover on which day, from the people in src/lib/cover/covers.json.
//   node scripts/cover/build-covers.mjs
// Add somebody to `people` (name, line, and the version of their icon or 0) and to `worlds` in
// worlds.json, run this, and they are in the order. Run it again with nobody new and nothing
// changes. `opening` is who goes first, in that order.
//
// Nobody is on the cover on the day they are in the packet, or the day before or after: the
// cover would give the game away. No two from the same world are next to each other, and the
// two big comic publishers are never more than two in five.
import { readFileSync, writeFileSync } from 'node:fs';
import prettier from 'prettier';

const WORLDS = new URL('./worlds.json', import.meta.url);
const FILE = new URL('../../src/lib/cover/covers.json', import.meta.url);
const PACKETS = new URL('../../src/lib/game/packets.json', import.meta.url);
const DAY = 86_400_000;
/** How far ahead the packets are looked at. After that the order has gone round too often. */
const AHEAD = 365;

const data = JSON.parse(readFileSync(FILE, 'utf8'));
const { opening, worlds } = JSON.parse(readFileSync(WORLDS, 'utf8'));
const packets = JSON.parse(readFileSync(PACKETS, 'utf8'));
const ids = Object.keys(data.people);
for (const id of ids)
  if (!worlds[id]) throw new Error(`Which world is ${data.people[id][0]} from?`);
const from = Math.round((Date.parse(data.first) - Date.parse(packets.first)) / DAY);
// The order is places in the list of heroes, not their ids.
const packetOn = (day) => packets.heroes[packets.order[(day + from) % packets.order.length]].id;

/** Whoever would be on it at this place in the order, on every date that comes to. */
const clashes = (id, at) => {
  for (let day = at; day < AHEAD; day += ids.length)
    for (const near of [-1, 0, 1])
      if (day + near + from >= 0 && packetOn(day + near) === id) return true;
  return false;
};
const world = (id) => worlds[id];
const BIG = new Set(['Marvel', 'DC']);

function fits(order, id) {
  const at = order.length;
  if (clashes(id, at)) return false;
  if (at > 0 && world(order[at - 1]) === world(id)) return false;
  if (BIG.has(world(id)) && order.slice(-4).filter((o) => world(o) === world(id)).length > 1)
    return false;
  return true;
}

// Whoever there are most of, for how many are left, goes next, or they are all at the end.
const order = [...opening];
const left = new Set(ids.filter((id) => !order.includes(id)));
while (left.size) {
  const many = {};
  for (const id of left) many[world(id)] = (many[world(id)] ?? 0) + 1;
  const next = [...left]
    .filter((id) => fits(order, id))
    .sort((a, b) => many[world(b)] - many[world(a)] || ids.indexOf(a) - ids.indexOf(b))[0];
  if (!next) {
    // Nobody left fits on the end, so they go in wherever they do.
    const id = [...left][0];
    let at = order.findIndex(
      (_, i) =>
        i > opening.length && world(order[i - 1]) !== world(id) && world(order[i]) !== world(id),
    );
    if (at < 0) at = order.length;
    order.splice(at, 0, id);
    left.delete(id);
    continue;
  }
  order.push(next);
  left.delete(next);
}
// Putting somebody in moves everybody after them, so what clashes now changes places.
for (let round = 0; round < 40; round++) {
  const bad = order.findIndex((id, i) => i >= opening.length && clashes(id, i));
  if (bad < 0) break;
  const swap = order.findIndex(
    (id, i) =>
      i >= opening.length &&
      i !== bad &&
      !clashes(id, bad) &&
      !clashes(order[bad], i) &&
      [i, bad].every((p) =>
        [p - 1, p + 1].every(
          (q) =>
            q === i ||
            q === bad ||
            !order[q] ||
            world(order[q]) !== world(p === i ? order[bad] : id),
        ),
      ),
  );
  if (swap < 0) throw new Error(`Nowhere for ${data.people[order[bad]][0]} to go`);
  [order[bad], order[swap]] = [order[swap], order[bad]];
}
data.order = order;
writeFileSync(
  FILE,
  await prettier.format(JSON.stringify(data), { parser: 'json', printWidth: 100 }),
);
console.log(`${order.length} covers, starting ${data.first}. First ten: ${order.slice(0, 10).map((id) => data.people[id][0]).join(', ')}`); // prettier-ignore
