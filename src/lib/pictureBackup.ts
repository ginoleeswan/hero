// What the site shows when Cloudinary cannot. All the painted art is there, and an
// account that goes over its allowance is switched off: every picture in the app with
// it. So each one has somewhere else to come from:
//
//   the games' art     a small copy in public/backup, made by scripts/art/backup.mjs
//   a painted portrait the same if it is in the fights or the daily game, and if not
//                      the character's ordinary picture: api/picture.ts looks it up
//
// On the web one inline script in app/+html.tsx does this for every <img> there is, so
// no component has to know. A picture drawn into a canvas or a 3D scene never joins the
// page, so whoever loads one of those asks `pictureBackupInScene` itself. In the app,
// components/ui/BackedImage.tsx stands in for expo-image and does the same.

import { SITE_URL } from '../constants/site';

/** Where a picture is on Cloudinary, and what to put before and after its name instead. */
const RULES: readonly (readonly [folder: string, before: string, after: string])[] = [
  ['/game-figures/hero/', '/backup/figure/', '.avif'],
  ['/game-stickers/sharp/hero/', '/backup/sticker/', '.avif'],
  ['/game-stickers/sharp/clue/', '/backup/clue/', '.avif'],
  ['/game-stickers/versus/', '/backup/versus/', '.avif'],
  ['/game-icons/sharp/', '/backup/icon/', '.avif'],
  // The longer one first: the other is the start of it.
  ['/hero-portraits/framed/', '/api/picture?id=', ''],
  ['/hero-portraits/', '/api/picture?id=', ''],
];
const HOST = 'https://res.cloudinary.com/';

/** Where else to get this picture, or null if it is not one of ours or has nowhere. */
export function pictureBackup(url: string): string | null {
  if (!url.startsWith(HOST)) return null;
  for (const [folder, before, after] of RULES) {
    const at = url.indexOf(folder);
    if (at < 0) continue;
    const name = url.slice(at + folder.length).replace(/[?#].*$/, '');
    return before + name.replace(/\.[a-z]+$/, '') + after;
  }
  return null;
}

/**
 * The same, for a picture loaded by hand in a canvas or a 3D scene. In the app those run
 * in a page that is a file on the phone, so the copy has to be asked for by its full
 * address.
 */
export function pictureBackupInScene(url: string): string | null {
  const other = pictureBackup(url);
  if (!other || location.protocol.startsWith('http')) return other;
  return SITE_URL + other;
}

/**
 * The inline script, as source text. It hears about a failed picture before the
 * component that drew it does, puts the other one in its place, and says nothing. If
 * that fails too, the component is told, and shows whatever it has for no picture.
 */
export function pictureBackupScript(): string {
  return `(function(){
var rules=${JSON.stringify(RULES)};
function backup(url){
if(url.indexOf(${JSON.stringify(HOST)})!==0)return null;
for(var i=0;i<rules.length;i++){
var at=url.indexOf(rules[i][0]);
if(at<0)continue;
var name=url.slice(at+rules[i][0].length).replace(/[?#].*$/,'');
return rules[i][1]+name.replace(/\\.[a-z]+$/,'')+rules[i][2];
}
return null;
}
window.addEventListener('error',function(e){
var img=e.target;
if(!img||img.tagName!=='IMG')return;
var other=backup(img.currentSrc||img.src||'');
if(!other)return;
e.stopImmediatePropagation();
img.removeAttribute('srcset');
img.src=other;
},true);
})();`;
}
