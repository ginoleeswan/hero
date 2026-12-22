# The landing page

> `/` on the web, for somebody who is not signed in: what it is for, what is on it and in what
> order, and what it remembers. In the app `/` goes to Explore. Signed-in visitors never see it.

It sells one idea: **every character from every universe is in here, with who they are, who
they are tied to, what they are in and who would win, and you can play with all of it.** Then
it gives somebody who has been before a reason to carry on. Everything on it can be used there
and then, or opens the real thing. Nothing on it is a picture of a feature.

| Part                     | Component       | Ground | What it is                                                                                                                        |
| ------------------------ | --------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------- |
| The two sides            | `Crowd`         | ink    | Tap anybody and the connections are theirs. "Pick a fight" goes down to the fight, or "Today's packet" to the game for a regular  |
| How much there is        | `Counts`        | ink    | Four numbers, from `COUNTS` in `src/lib/landing/show.ts`                                                                          |
| The names                | `Ribbon`        | orange | Going by, stuck over the join between the dark and the paper                                                                      |
| How they're connected    | `Connections`   | paper  | Type any name, or tap anybody round whoever is in the middle, and keep going                                                      |
| The rest of what it does | `Features`      | paper  | A page of the encyclopedia, posters that open their title, a family tree, two teams of five                                       |
| The fight                | `LandingFight`  | ink    | Settle one, your favourite's first. It is the Arena's `FightStage`, and the vote counts                                           |
| The packet               | `LandingPacket` | ink    | Peel the stickers off today's Guess the Hero for its clues. Naming whoever it is happens in the game, which carries on from there |
| From every universe      | `Wall`          | paper  | Twenty-odd paintings, hung again with only the ones from yours                                                                    |
| Who's with you?          | `LandingYou`    | ink    | Type a name and choose a hero. Your favourite is already chosen                                                                   |

All of them are in `src/components/landing/`, and what is in them is in `src/lib/landing/show.ts`
and `wall.json`. The counts were taken from the database on 22 December 2026 and rounded down:
take them again when they are far out.

## Framed, not cut out

**A person on their own on this page is in a frame, in the background they were painted on**
(`Framed`). Only two people facing each other are cut out, in the first scene and the fight.
Fewer than two thirds of the people here have a cut-out, and a painting melted into the dark
with a light behind it looked broken for everybody else: a box with soft edges, and a glow that
ran out at the side of it.

- `hang` (`src/lib/landing/frame.ts`) puts the eyes 42% of the way down and the middle of the
  head in the middle, from `faces.json`, with any painted border outside the frame. A small face
  is enlarged, up to 1.75 times. Nobody measured: it fills the frame from the top.
- `closeUp` is the same for a small one, which is nearly all face.
- The picture is our own copy (`public/backup/painting`) wherever there is one, which costs
  nothing. `art` in `circles.json` is there only for people we have no copy of.
- `held.json` is ten people whose painting has somebody else's stamp on it, with the ordinary
  picture to show instead. Nobody in it can go on the wall or in `show.ts`, and a test says so.

## One stage, lit from the middle

The dark parts are the same stage (`SURFACE.ink`) with one lamp on it, and what changes is
the colour of the light (`lamp` in `landing/light.ts`, the colours in `src/lib/debate/light.ts`).
`bloom` is the light behind something framed: it has run out by the edges of whatever it is on,
at any size, so there is never an edge to it. It turns yellow to amber, because yellow over ink
is olive. There are no flat bright fields. `GRAIN` goes over the light, or a gradient that long and
dark shows its steps. It is laid on with `overlay`, so what is behind it needs a background
colour or it turns grey.

In the first scene people are placed by `stand` (`src/lib/debate/stand.ts`), by the nose and the eyes, and
everything round them is measured in heads. That is what keeps it balanced from 320 points
to 1920. `crowdLayout` (`src/lib/landing/crowd.ts`) is the first scene as numbers, and its
test checks nine sizes. **Whoever is last on each side goes off the screen**, because the
backs of most heads were cut off in a straight line when they were painted. So who can stand
where in `CAST` was measured on the pictures: look at it on a wide screen after changing it.

The names over the heads come up one after another, once, so that it is plain they can be
tapped on a phone, where nothing happens when you point at them.

## Connections

`useCircle` is who is in the middle and how you got there. Who is round them comes from
`src/lib/landing/circles.json`: 814 characters with up to three people on either side, and
what they are to each other. It is written by hand in `scripts/landing/circles.txt`, because
the relations table ranks by how often two people appear together, which is not who somebody
would name. After changing it:

```sh
node --env-file=.env.local scripts/landing/build-circles.mjs
```

It looks every name up, stops on a double, and lists anybody without a painting. Everybody else
in the catalogue works too: their neighbours are fetched (`getHeroNeighborhood`), which takes
a second or two.

- It is 70 KB sent, so it is loaded after the first scene. `circleData.ts` is there because
  Metro will not split off a bare JSON file.
- `webLayout` (`src/lib/landing/web.ts`) is where everybody goes: with them down one side and
  against them down the other, on a curve, with room under each for a name.
- Naming somebody, or tapping a head in the first scene, makes them your favourite for the
  rest of the page. Wandering on from them does not.
- Their fight (`fightOf`) is against one of their enemies, or whoever is nearest to them in
  all. Both have to be cut out for it.

## The packet

`useFirstPeels` plays the same game as `/play`, with the same rules and the same record on the
device (`src/lib/game/packetRecord.ts`), so what is peeled here is peeled there and counts.
Only peeling: the guess, the streak and the album are the game's. `PeelPacket` is pictures
and CSS, not the 3D scene, which is ten times the download.

## What it remembers

- `useBackAgain` reads what the daily game keeps on the device: whether they have played, their
  streak, and whether they have opened today's. The first scene and the packet say so.
- A different fight comes first each day (`packetNumber`), from `LANDING_FIGHTS`. Their numbers
  come with the team battles (`squads.json`), so there is nothing to fetch.
- The name and hero from the last part are kept (`useKeptName`, and the star the profile
  already keeps) and shown on the sign-up page by `YourStart`, on the same card (`YourCard`). `useProfile` puts them on the new
  account.
- `useNextPacket` is the countdown to the next packet. The end of the game uses it too.

## Rules

- There is one `h1`, and every word is real text. As on every page, it is drawn once the
  fonts are in, so the exported HTML holds only the loader; crawlers get the pages in `api/`.
- Pictures below the first scene are not fetched until they are nearly on the screen.
- With Reduce Motion on nothing walks on, no sparks rise, the ribbon and the counts are still, and
  everything is where it ends up.
- `overflowX: 'clip'` on the fight: the flash when the VS lands is wider than a phone.
