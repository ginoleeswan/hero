# Images and Cloudinary

All of the artwork is on Cloudinary, on the free plan: portraits, avatars, the games'
stickers and figures, and the social cards. Other pictures of characters are served by
the sites they came from.

## The allowance

25 credits. One credit is any of these:

| What                    | Counted               |
| ----------------------- | --------------------- |
| 1,000 conversions       | over the last 30 days |
| 1 GB sent               | over the last 30 days |
| 1 GB stored, copies too | what is there now     |

An account that stays over is warned several times and then switched off, and every
picture in the app goes with it. `yarn cloudinary:usage` prints where it stands.

A **conversion** is not a view. It is:

- **1** for every upload, including uploading over a picture that is already there.
- **1** for every new size of a picture, the first time anybody asks for it. After that
  the copy is kept and costs nothing.
- **1 more for every format**, so `f_auto` can cost three for one size.
- **100** for every use of `e_upscale` on a picture of 0.25 to 4.2 megapixels, and 10
  below that. Other AI effects have their own prices.

In December 2026 this went from 5 credits to 28 in three days. Hardly any of it was
visitors: enlarging 21 sticker sheets there was about 16, and tests asking for new sizes
were most of another 4.

## The rules

1. **No AI work on Cloudinary.** Enlarge, cut out and clean up on your own machine and
   upload the finished file. If there is ever a reason to, do one, read the usage, and
   only then do the rest.
2. **Scripts stop at 80%.** Anything that sends many pictures calls `askForRoom` from
   `scripts/cloudinary/allowance.ts` first, and sends nothing if it would go past. The
   rest is for visitors. `--over-allowance` is for a person to decide. The daily social
   scripts do not ask, because they send a handful and have a schedule to keep.
3. **Tests keep their pictures.** A browser script that opens the app should serve
   Cloudinary's pictures from a folder after the first time:
   `scripts/cloudinary/keep-pictures.mjs`.
4. **Ask for a size that is already in use.** Take a width from `pictureSize.ts` or
   `heroImages.ts`, never one worked out from the layout, or every window size makes its
   own copy.
5. **Changing an address costs.** A new width, format or folder makes every picture
   again. Do it for new pictures, or when there is room for all of them.

## If Cloudinary is switched off

Every picture there has somewhere else to come from. `src/lib/pictureBackup.ts` has the
list, and nothing is asked for until the real picture has failed.

| What                                  | What is shown instead                             |
| ------------------------------------- | ------------------------------------------------- |
| Figures, stickers and stat icons      | A small copy in `public/backup`                   |
| Heads for the family tree and the web | `public/backup/kin`, and nowhere else             |
| Painted portraits of about 500 heroes | The same                                          |
| Every other painted portrait          | The hero's ordinary picture, from ComicVine       |
| Avatars and social cards              | Nothing: whatever that screen has for neither     |
| Icons made with `yarn icons`          | They are on our own site ([`icons.md`](icons.md)) |

- **On the web** one inline script in `app/+html.tsx` swaps every `<img>` that fails, so
  no component has to know. A picture drawn into a canvas or a 3D scene never joins the
  page: whoever loads one asks
  `pictureBackupInScene` itself.
- **In the app** `metro.config.js` hands `src/components/ui/BackedImage.tsx` to every
  `import { Image } from 'expo-image'` in our own code. It reads the copies from the site.
- **A portrait** goes through `/api/picture?id=`, which sends the browser to our copy or
  looks up the ordinary picture.

The copies are made on your own machine by `node scripts/art/backup.mjs <dir>`, about
25 MB in all. **New games' art needs one too**: without it the picture is just missing.

To see it work, open the site with every request to `res.cloudinary.com` answered `401`.

## Not done yet

Each of these makes pictures again, so they wait until the December use is more than 30
days old, about 20 January 2027:

- One list of about four widths in place of the lists in `heroImages.ts`,
  `pictureSize.ts` and `painting.ts`, and one format in place of `f_auto`.
- Smaller originals. The portraits are 3 GB and the avatars 650 MB, mostly far larger
  than anything shows them.
