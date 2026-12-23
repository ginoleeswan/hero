# Icons: the front-on faces

The small flat heads in the family tree, the web and everywhere else `heroes.avatar_url` is
shown. `yarn icons` makes more of them, nine to a picture, through Meshy.

## Making some

You need a Meshy key on a plan that allows Nano Banana Pro, in `.env.local`:
`MESHY_API_KEY=...`. It is only used on your own computer.

1. `yarn icons` says who is next and what it would cost. It is free.
2. `yarn icons make` gets the next nine ready and opens the picture that will be sent. It says
   what it costs and what you have, and **spends nothing until you type yes**. Type somebody's
   number to leave them out. `--sheets 3` does 27 at once, `--who 69,370` picks people by id.
3. A page opens with the new icons, each beside the head it was drawn from. Keep, draw again
   or leave out. What you keep is written to `public/icons`.
4. Commit `public/icons` and put it live.
5. `yarn icons link` checks which ones are really on the site, and points `avatar_url` at them.
   Nobody who has an icon already is touched.

Without a key, step 2 still leaves the picture and the words in `.icons/sheets`. Draw the
sheet on Meshy's own page and hand it back with `yarn icons take <number> <file>`.

## What it is careful about

- **It never pays twice.** A sheet is written down before it is sent. If the line drops, the
  next run asks Meshy whether it arrived before anything else happens.
- **A sheet costs 9 credits**, so an icon is about one. If one ever costs more, it stops there.
- **When Meshy will not draw somebody, that is the answer.** The words are never changed to get
  round it. Everybody on that sheet is set aside.
- **Nothing goes on Cloudinary.** Icons are files on our own site: a 400 px WebP, and a small
  PNG because the cards for shared links cannot draw a WebP.

## How it works

Everything is in `scripts/art/icons`. Work in progress is in `.icons`, which is not committed.

| File             | What it does                                                                 |
| ---------------- | ---------------------------------------------------------------------------- |
| `who.ts`         | Everybody in a family tree without an icon, best known and best placed first |
| `faces.ts`       | Finds the head to draw from: the painting's, or the face in their picture    |
| `style.md`       | What an icon looks like. **This is the prompt**: change the look here        |
| `sheet.ts`       | Lays out nine heads, four of our own icons as samples, and the words         |
| `meshy.ts`       | Sends it, waits, and fetches the result                                      |
| `cut.ts`         | Takes the background away and frames each head like the others               |
| `page.ts`        | The page they are looked at on                                               |
| `state.ts`       | What has been sent, kept and turned down                                     |
| `leave-out.json` | Who is never drawn, and why                                                  |

- The background is magenta, green or blue, whichever nobody on the sheet is wearing. It is
  never white: a lot of these people have white hair.
- No names are sent, because names get drawn. What the database knows about hair and eyes is.
- The style is our own, described in words. No artist is named, and none should be.

## Who is left out

`leave-out.json` has people whose only picture is **a photograph of an actor** (we do not draw
real people's faces), somebody else's face, or no face at all. To draw one of them anyway, put a
better picture in `.icons/given/<id>.png`.
