// Asking for the character before the app's code has arrived.
//
// On the web a cold visit to /character/:id used to request nothing about the
// character until ~940 KB of JavaScript had downloaded AND run — 1.8 s on a
// mid-range phone, all of it spent on a skeleton. The id is in the URL, so the
// HTML can ask straight away: `earlyHeroScript` is a small inline script in
// app/+html.tsx that sends the same read `getHeroById` would, and `useHeroRow`
// picks up the answer through `takeEarlyHeroRow` instead of sending its own.
//
// It also starts the portrait, which is the largest thing on the page and
// otherwise could not begin until the row had been fetched and rendered.
//
// Everything here is optional: if the script does not run, fails, or answers
// for a different character, the page does exactly what it did before.
import { HERO_ROW_SELECT } from './db/heroes/columns';
import type { HeroRow } from './db/heroes';

interface EarlyHero {
  id: string;
  /** Date.now() when the request was sent. */
  at: number;
  row: Promise<HeroRow | null>;
}

declare global {
  interface Window {
    __earlyHero?: EarlyHero;
  }
}

/** character/opening.ts BESIDE, which brings too much with it to be in the HTML. */
export const NO_PORTRAIT_FROM = 700;

/** An answer older than this is not "the page is loading" any more. */
const MAX_AGE_MS = 30_000;

/**
 * The inline script, as source text.
 *
 * The key goes in the query string rather than a header on purpose. It is the
 * publishable key that ships in the bundle anyway, and without a custom header
 * the browser sends the request directly instead of asking permission first
 * (a CORS preflight), which saves a whole round trip.
 */
export function earlyHeroScript(supabaseUrl: string, supabaseKey: string): string {
  const base =
    `${supabaseUrl}/rest/v1/heroes?select=${encodeURIComponent(HERO_ROW_SELECT)}` +
    `&apikey=${encodeURIComponent(supabaseKey)}&id=eq.`;
  // `<` is escaped so no value can close the <script> tag early.
  const baseLiteral = JSON.stringify(base).replace(/</g, '\\u003c');
  // Only Cloudinary portraits are preloaded: that is every hand-made portrait,
  // and the one address this can build without repeating heroImages.ts. The test
  // holds it to the exact URL heroImageSource produces, since a near miss would
  // download the portrait twice. On a wide screen the page stands them up out of
  // their painting instead, so there is no portrait to be early for.
  return `(function(){try{
var m=/^\\/character\\/([^\\/]+)\\/?$/.exec(location.pathname);
if(!m||!window.fetch)return;
var id=decodeURIComponent(m[1]);
var row=fetch(${baseLiteral}+encodeURIComponent(id),{headers:{Accept:'application/vnd.pgrst.object+json'}})
.then(function(r){return r.ok?r.json():null})
.catch(function(){return null});
window.__earlyHero={id:id,at:Date.now(),row:row};
row.then(function(h){
var u=h&&h.portrait_url,k='/image/upload/';
if(window.innerWidth>=${NO_PORTRAIT_FROM}||!u||u.indexOf('https://res.cloudinary.com/dgrsb5o4p'+k)!==0)return;
var i=u.indexOf(k)+k.length,l=document.createElement('link');
l.rel='preload';l.as='image';l.href=u.slice(0,i)+'f_auto,q_auto,w_900/'+u.slice(i);
l.setAttribute('fetchpriority','high');
document.head.appendChild(l);
}).catch(function(){});
}catch(e){}})();`;
}

/**
 * The row the HTML already asked for, or null when there is none to use.
 *
 * Can be taken once. A later refetch means something wants NEWER data — a
 * retry, or an edit that was just saved — and must reach the database.
 */
export async function takeEarlyHeroRow(id: string): Promise<HeroRow | null> {
  if (typeof window === 'undefined') return null;
  const early = window.__earlyHero;
  if (!early) return null;
  delete window.__earlyHero;
  if (early.id !== id || Date.now() - early.at > MAX_AGE_MS) return null;
  return early.row;
}
