// How far up each person's hair, horns or hat goes above their eyes, in heads, on the part
// of them that ends up under the words on the debate stage: from just in front of the nose
// to a head behind it. And how far a brow, a visor or a hat goes past their nose, level with
// the VS, because it is the front of somebody that has to be clear of it, whatever that is.
// Only whoever is taller than most, or goes out further than most, is written down.
//
//   node scripts/game/measure-crowns.mjs     (after cut-figures.mjs and `scripts/art/backup.mjs`)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const TALL = 1.2;
const PROUD = 0.05;
/** Level with the VS: from this far over their eyes to this far under, in heads. */
const LEVEL = [-0.75, 0.6];
const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
const faces = read('src/lib/debate/faces.json');
const cutouts = read('src/lib/debate/cutouts.json');
const picture = (id) => `public/backup/figure/${id}.avif`;

async function measure(id) {
  const { data, info } = await sharp(picture(id))
    .resize(150)
    .ensureAlpha()
    .extractChannel(3)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const [face, cut] = [faces[id], cutouts[id]];
  const leftward = face[0] < 0;
  const back = leftward ? 1000 - cut[0] - cut[2] : cut[0];
  const nose = (((leftward ? 1000 + face[0] : face[0]) - back) / cut[2]) * w;
  const head = (face[2] / cut[3]) * h;
  const eyes = ((face[1] - cut[1]) / cut[3]) * h;
  let top = h;
  for (let behind = -0.7; behind <= 1; behind += 0.02) {
    const at = Math.round(nose - behind * head);
    const x = leftward ? w - 1 - at : at;
    if (x < 0 || x >= w) continue;
    for (let y = 0; y < top; y++) if (data[y * w + x] > 140) top = y;
  }
  let front = 0;
  for (let y = Math.round(eyes + LEVEL[0] * head); y < eyes + LEVEL[1] * head; y++) {
    if (y < 0 || y >= h) continue;
    for (let at = w - 1; at > nose + front; at--) {
      if (data[y * w + (leftward ? w - 1 - at : at)] > 140) front = at - nose;
    }
  }
  const share = (px) => Math.round((px / head) * 100) / 100;
  return { crown: share(eyes - top), front: share(front) };
}

const [crowns, fronts] = [{}, {}];
for (const id of Object.keys(cutouts)) {
  if (!faces[id] || !existsSync(picture(id))) continue;
  const { crown, front } = await measure(id);
  if (crown > TALL) crowns[id] = crown;
  if (front > PROUD) fronts[id] = front;
}
for (const [name, all] of Object.entries({ crowns, fronts })) {
  writeFileSync(`src/lib/debate/${name}.json`, `${JSON.stringify(all, null, 2)}\n`);
  console.log(`${name}: ${Object.keys(all).length} of them more than most`);
}
