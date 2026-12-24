// The page the new icons are looked at on, and kept or turned down. It is served from this
// computer to this computer, and closes when it has been answered.
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import sharp from 'sharp';
import { decide, iconFile, save, sheetFile, TRIES, type State, type Verdict } from './state.ts';
import { database, rowsOf } from './who.ts';
import { spot } from './sheet.ts';

const OUT = 'public/icons';

/** On the site it is a WebP. The pictures for shared links cannot read those, so a small PNG too. */
async function publish(id: string): Promise<void> {
  await mkdir(OUT, { recursive: true });
  const icon = await readFile(iconFile(id));
  await sharp(icon)
    .webp({ quality: 88, alphaQuality: 100 })
    .toFile(join(OUT, `${id}.webp`));
  await sharp(icon)
    .resize(128, 128)
    .png({ compressionLevel: 9 })
    .toFile(join(OUT, `${id}.png`));
}

const safe = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string); // prettier-ignore

interface One {
  id: string;
  name: string;
  flaw: string | null;
  last: boolean;
}

const card = ({ id, name, flaw, last }: One) => `
<fieldset class="one" data-id="${id}">
  <legend>${safe(name)}</legend>
  <div class="faces">
    <img class="icon" src="icon/${id}" alt="" width="200" height="200">
    <div class="beside">
      <img src="from/${id}" alt="What ${safe(name)} was drawn from" title="Drawn from this" width="72" height="72">
      <span class="dark"><img src="icon/${id}" alt="" width="44" height="44"></span>
    </div>
  </div>
  <p class="flaw">${flaw ? `${safe(flaw)}.` : ''}</p>
  <div class="say">
    <label><input type="radio" name="${id}" value="keep" ${flaw ? '' : 'checked'}><span>Keep</span></label>
    <label><input type="radio" name="${id}" value="again" ${flaw ? 'checked' : ''} ${last ? 'disabled' : ''}><span>Draw again</span></label>
    <label><input type="radio" name="${id}" value="out" ${flaw && last ? 'checked' : ''}><span>Leave out</span></label>
  </div>
</fieldset>`;

const html = (all: One[]) => `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>New icons</title>
<style>
@font-face{font-family:Flame;src:url(font)}
*{box-sizing:border-box;margin:0}
body{background:#f5ebdc;color:#0b1820;font:500 15px/1.5 Nunito,system-ui,sans-serif;padding:56px 24px 140px}
main{max-width:1120px;margin:auto}
h1{font:400 38px/1.22 Flame,serif}
.lead{margin-top:8px;max-width:58ch;color:#4b595e}
.all{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:56px 32px;margin-top:48px}
.one{border:0;padding:0;min-width:0}
legend{font:400 23px/1.3 Flame,serif;padding:0;margin-bottom:12px}
.faces{display:flex;gap:16px;align-items:flex-end}
.icon{transition:opacity .2s,filter .2s}
.beside{display:flex;flex-direction:column;gap:8px;align-items:center}
.beside>img{border-radius:12px;object-fit:cover;background:#8b9094}
.dark{display:grid;place-items:center;width:72px;height:72px;border-radius:12px;background:#0b1820}
.one:has([value=again]:checked) .icon,.one:has([value=out]:checked) .icon{opacity:.28;filter:grayscale(1)}
.flaw{min-height:23px;margin-top:8px;color:#a63c06;font-weight:700}
.say{display:flex;gap:4px;margin-top:4px}
.say label{cursor:pointer}
.say input{position:absolute;opacity:0}
.say span{display:block;padding:9px 14px;border-radius:999px;font-weight:700;color:#4b595e}
.say span:hover{background:#e9ddca}
.say input:checked+span{background:#0b1820;color:#f5ebdc}
.say input:focus-visible+span{outline:3px solid #e77333;outline-offset:2px}
.say input:disabled+span{opacity:.35;cursor:default}
footer{position:fixed;inset:auto 0 0;display:flex;gap:20px;align-items:center;justify-content:center;padding:16px 24px;background:#0b1820;color:#f5ebdc}
button{border:0;border-radius:999px;padding:13px 26px;background:#e77333;color:#0b1820;font:800 15px Nunito,system-ui,sans-serif;cursor:pointer}
button:focus-visible{outline:3px solid #f5ebdc;outline-offset:2px}
</style>
<main>
<h1>${all.length === 1 ? 'One new icon' : `${all.length} new icons`}</h1>
<p class="lead">Keep the ones that look like them and look like the rest of the set. Whoever you turn down is drawn again on a later sheet, up to ${TRIES} times.</p>
<form class="all">${all.map(card).join('')}</form>
</main>
<footer><span role="status"></span><button type="button">Save</button></footer>
<script>
const form=document.querySelector('form'),line=document.querySelector('[role=status]'),button=document.querySelector('button');
const said=()=>Object.fromEntries(new FormData(form));
const count=()=>{const all=Object.values(said()),n=(v)=>all.filter((x)=>x===v).length;
line.textContent=[[n('keep'),'to keep'],[n('again'),'to draw again'],[n('out'),'to leave out']].filter(([k])=>k).map((p)=>p.join(' ')).join(', ');};
form.addEventListener('change',count);count();
button.addEventListener('click',async()=>{button.disabled=true;
const res=await fetch('save',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(said())}).catch(()=>null);
if(res&&res.ok){button.remove();line.textContent='Saved. You can close this page.';form.inert=true;}
else{button.disabled=false;line.textContent='That was not saved. Is it still running in the terminal?';}});
</script></html>`;

async function body(req: IncomingMessage): Promise<Record<string, Verdict>> {
  const parts: Buffer[] = [];
  for await (const part of req) parts.push(part as Buffer);
  return JSON.parse(Buffer.concat(parts).toString('utf8'));
}

/** The head somebody was drawn from: their own corner of the sheet that was sent. */
async function drawnFrom(state: State, id: string): Promise<Buffer | null> {
  const sheet = state.sheets.findLast((s) => s.now === 'cut' && s.ids.includes(id));
  const file = sheet && sheetFile(sheet.n, 'heads.jpg');
  if (!sheet || !file || !existsSync(file)) return null;
  return sharp(file)
    .extract(spot(sheet.ids.indexOf(id)))
    .resize(144, 144)
    .jpeg()
    .toBuffer();
}

export async function check(state: State): Promise<void> {
  const ids = Object.keys(state.people).filter((id) => state.people[id].now === 'look');
  if (ids.length === 0) return console.log('There is nothing to look at.');
  const rows = await rowsOf(database('read'), ids);
  const names = new Map(rows.map((r) => [r.id, r.name]));
  const all = ids.map((id) => ({
    id,
    name: names.get(id) ?? id,
    flaw: state.people[id].flaw,
    last: state.people[id].tries >= TRIES,
  }));

  // Its address cannot be guessed, so no other page in the browser can answer for them.
  const secret = randomBytes(12).toString('hex');
  const known = new Set(ids);
  await new Promise<void>((done) => {
    const server = createServer(async (req, res) => {
      const [, first, what, id = ''] = (req.url ?? '').split('/');
      const send = (type: string, bytes: Buffer | string) => res.writeHead(200, { 'content-type': type }).end(bytes); // prettier-ignore
      try {
        if (first !== secret) return res.writeHead(404).end();
        if (what === '') return send('text/html; charset=utf-8', html(all));
        if (what === 'font') return send('font/ttf', await readFile('assets/fonts/Flame-Regular.ttf')); // prettier-ignore
        if (what === 'icon' && known.has(id))
          return send('image/png', await readFile(iconFile(id)));
        const from = what === 'from' && known.has(id) ? await drawnFrom(state, id) : null;
        if (from) return send('image/jpeg', from);
        if (what !== 'save' || req.method !== 'POST') return res.writeHead(404).end();
        const said = await body(req);
        const kept = ids.filter((one) => said[one] === 'keep');
        await Promise.all(kept.map(publish));
        for (const one of ids) if (said[one]) decide(state, one, said[one]);
        await save(state);
        res.writeHead(204).end();
        console.log(`Kept ${kept.length} of ${ids.length}, in ${OUT}.`);
        if (kept.length) console.log('Put those on the site, and then run: yarn icons link');
        server.close();
        server.closeAllConnections();
        done();
      } catch (error) {
        console.error(error);
        res.writeHead(500).end();
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const at = `http://127.0.0.1:${(server.address() as AddressInfo).port}/${secret}/`;
      console.log(`Look at them here: ${at}`);
      if (!process.env.ICONS_QUIET) execFile('open', [at]);
    });
  });
}
