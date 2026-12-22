# The landing page

> `/` on the web, for somebody who is not signed in: what it is for, the four scenes on it
> and what it remembers. In the app `/` goes to Explore. Signed-in visitors never see it.

It has two jobs: to show somebody new what this is by letting them do it, and to give
somebody who has been before a reason to carry on. Every scene can be used there and then.
Nothing on it is a picture of a feature.

| Scene         | Component       | What you do                                                                                                                                    |
| ------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| The two sides | `Crowd`         | Anybody can be tapped, for their page. "Pick a fight" goes to the next scene, or "Today's packet" to the game for somebody who has been before |
| The fight     | `LandingFight`  | Settle one. It is the Arena's `FightStage`, and the vote counts                                                                                |
| The packet    | `LandingPacket` | Open today's Guess the Hero                                                                                                                    |
| Who are you?  | `LandingYou`    | Type a name and choose a hero                                                                                                                  |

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
