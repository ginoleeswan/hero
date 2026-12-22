# The landing page

> `/` on the web, for somebody who is not signed in: what it is for, the five scenes on it
> and what it remembers. In the app `/` goes to Explore. Signed-in visitors never see it.

It has two jobs: to show somebody new what this is by letting them do it, and to give
somebody who has been before a reason to carry on. Every scene can be used there and then.
Nothing on it is a picture of a feature.

| Scene                 | Component       | What you do                                                                                                                            |
| --------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| The two sides         | `Crowd`         | Tap anybody and the next scene is about them. "Pick a fight" goes down to the fight, or "Today's packet" to the game for a regular     |
| Who's your favourite? | `Favourite`     | Type any name. They step into the light with their family, friends and enemies round them, and tapping one of those is a step to them   |
| The fight             | `LandingFight`  | Settle one, your favourite's first. It is the Arena's `FightStage`, and the vote counts                                                |
| The packet            | `LandingPacket` | Peel the stickers off today's Guess the Hero for its clues. Naming whoever it is happens in the game, which carries on from there      |
| Who are you?          | `LandingYou`    | Type a name and choose a hero. Your favourite is already chosen                                                                        |

All of them are in `src/components/landing/`.

## One stage, lit from the middle

Every scene is the same dark stage (`SURFACE.ink`) with one lamp on it, and what changes is
the colour of the light (`lamp` in `landing/light.ts`, the colours in `src/lib/debate/light.ts`).
There are no flat bright fields. `GRAIN` goes over the light, or a gradient that long and
dark shows its steps. It is laid on with `overlay`, so what is behind it needs a background
colour or it turns grey.

People are placed by `stand` (`src/lib/debate/stand.ts`), by the nose and the eyes, and
everything round them is measured in heads. That is what keeps it balanced from 320 points
to 1920. `crowdLayout` (`src/lib/landing/crowd.ts`) is the first scene as numbers, and its
test checks nine sizes. **Whoever is last on each side goes off the screen**, because the
backs of most heads were cut off in a straight line when they were painted. So who can stand
where in `CAST` was measured on the pictures: look at it on a wide screen after changing it.

The names over the heads come up one after another, once, so that it is plain they can be
tapped on a phone, where nothing happens when you point at them.

## Your favourite

`useCircle` is who is on the stage and how you got there. Who is round them comes from
`src/lib/landing/circles.json`: 493 characters with up to three people on either side, and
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
- `circleLayout` puts the words so that they end where the field starts. A longer name grows
  upwards, and nothing that can be tapped ever moves.
- Naming somebody, or tapping a head in the first scene, makes them your favourite for the
  rest of the page. Wandering on from them does not.
- Their fight (`fightOf`) is against one of their enemies, or whoever is nearest to them in
  all. Both have to be cut out: a painting next to somebody standing in the light has edges.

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
- The name and hero from the last scene are kept (`useKeptName`, and the star the profile
  already keeps) and shown on the sign-up page by `YourStart`. `useProfile` puts them on the new
  account.
- `useNextPacket` is the countdown to the next packet. The end of the game uses it too.

## Rules

- There is one `h1`, and every word is real text. As on every page, it is drawn once the
  fonts are in, so the exported HTML holds only the loader; crawlers get the pages in `api/`.
- Pictures below the first scene are not fetched until they are nearly on the screen.
- With Reduce Motion on nothing walks on, no sparks rise, and everything is where it ends up.
- `overflowX: 'clip'` on the fight: the flash when the VS lands is wider than a phone.
