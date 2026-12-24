# The landing page

> `/` on the web, for somebody who is not signed in: what it is for, what is on it and in what
> order, and what it remembers. In the app `/` goes to Explore. Signed-in visitors never see it.

It sells one idea: **every character from every universe is in here, with who they are, who
they are tied to, what they are in and who would win, and you can play with all of it.** It
shows that with one character, who never leaves the screen while you scroll, and it is somebody
else the next day. Then it hands the page over: type anybody, settle a fight, peel a packet. Nothing on it is a picture of a feature.

| Part              | Component       | What it is                                                                                                                        |
| ----------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| The story         | `Story`         | One stage that stays put for a little over eight screens of scrolling. See below                                                  |
| The names         | `Ribbon`        | Going by, the one flat strip of orange                                                                                            |
| Your turn         | `Connections`   | The connected scene again, for anybody: type a name, or tap somebody round whoever is in the middle, and keep going               |
| More than a wiki  | `Pitch`         | One sentence that lights up word by word as you read it                                                                           |
| The fight         | `LandingFight`  | Settle one, your favourite's first. It is the Arena's `FightStage`, and the vote counts. Silent until somebody picks              |
| Five against five | `Rally`         | Two teams come together, and "Play" is the team battle                                                                            |
| The packet        | `LandingPacket` | Peel the stickers off today's Guess the Hero for its clues. Naming whoever it is happens in the game, which carries on from there |
| Who's with you?   | `LandingYou`    | Type a name and choose a hero. Your favourite is already chosen                                                                   |

**Dark, paper, dark, paper, dark.** Dark is for what there is to watch or to settle: the story,
the fight and the teams, and the way in at the end. Paper (`SURFACE.paper`) is for what there is to
read and to try: "Your turn" with "More than a wiki", and the packet. The ribbon is stuck across
where the dark first ends (`RIBBON` is its height, and the paper starts half of that up behind
it); everywhere else it is a `PaperSheet`. The page was once dark from top to bottom, and
`LandingPage.test.tsx` fails if any part of it is on the wrong one.

All of them are in `src/components/landing/`, and what is in them is in `src/lib/landing/`.
`CHARACTERS` was taken from the database on 22 December 2026 and rounded down: take it again
when it is far out.

## The story

| Screens    | What happens                                                                                        |
| ---------- | --------------------------------------------------------------------------------------------------- |
| 0 to 0.7   | Two sides face each other (`Crowd`). They part, and the lead comes forward out of his               |
| 0.3 to 1.3 | His name goes by behind him and turns into his real one; his facts and numbers come up (`File`)     |
| 1.3 to 3.6 | The light runs from him to whoever he is tied to, one at a time, then all of them at once (`Web`)   |
| 3.6 to 4.7 | What he is in goes round him, behind and in front (`Films`)                                         |
| 4.7 to 5.6 | His family comes to stand with him (`Family`)                                                       |
| 5.6 to 7.5 | "And that's just one of them": into his eye, and back out until he is one of everybody (`Everyone`) |
| 7.5        | "48,000+", and a button                                                                             |

### Who it is about

It follows one of `LEADS` (`src/lib/landing/leads.ts`): Darth Vader, Batman, Magneto and
Superman. `leadFor` takes the UTC day, like everything else that is daily, so everybody gets the
same one and it is another one tomorrow. `/?lead=batman` (or `vader`, `magneto`, `superman`) is to
look at one of them.

A lead is a record and nothing else: both names, the lights, who they step out from, facts,
films, the four links of the chain, who they know, their family and its page. To add one they
need a cut-out that looks right, a place on the wall (`everyone.json`), seven people they know
with cut-outs, three for the family and a `/house/` page. `leads.test.ts` checks all of that and
`story.test.ts` lays every lead out on every size of screen. What it cannot check is whether what
the chain says is true: each of those was looked up. Spider-Man, Wonder Woman and Goku have no
family page yet. Superman was painted as Clark Kent, so his names go by the other way round.

`WHEN` (`src/lib/landing/story.ts`) is that table, in screens. Everything on the stage is given
its times from it, so moving a scene is one edit. `STOPS` is one picture of each.

**How it moves.** `Scrub.tsx` is the whole engine, and `src/lib/landing/scroll.ts` is its
arithmetic, tested. Nothing listens to the scroll and sets state.

- `Pinned` is the stage, `Passing` is a part that goes by, and `Move` is one thing on either. A
  `Move` has `keys`: `[at, pose, ease?]`, where `at` is screens of scroll and a pose is x, y,
  scale, turn and how visible. What a key leaves out stays as it was. `Draw` is a line that draws itself.
- **There are no eases to choose.** `framesOf` puts one curve through all of the keys
  (`src/lib/curve.ts`): slowly off, slowly home, and straight through whatever is in between at
  the speed it was going. An ease for each stretch is a stop at every key. `'linear'` is only for
  the first or last stretch of something that is already on its way.
- **Nothing should cross the screen at more than about twice the speed of the finger**, and
  nothing should swing to and fro by how far somebody has scrolled: it shakes when a thumb does.
- **Wherever somebody stops, there are words and there are people.** What a part says, its facts,
  its films and its family are in a `While`, which comes and goes by the clock when they get to that
  part (`STARTS` and `PART` in `story.ts`, `src/lib/landing/parts.ts`), and not by the scroll.
  Tied to the scroll there were gaps between one part and the next, and a flick that ended in one
  left a head on its own. Only what is going somewhere follows the scroll: the camera, the lead,
  the light along the threads, the posters going round. `parts.test.ts` checks it for every lead.
- **Further down, whoever is fast is met half way.** A scene that somebody flicked to skips to its
  middle and hurries (`FLICK`, `SKIP` and `FAST` in `clock.ts`). The fighters and the two teams are
  downloaded three screens ahead (`AHEAD` in `LandingFight.tsx`), since nobody is on that stage
  until both of them are in.
- `Uncover` shows more and more of a drawing with two layers going opposite ways. Don't animate a
  `clip-path`: Safari can only do it on the main thread, and it falls behind what is beside it.
- **Under a finger, only the stage follows the scroll.** Every `Passing` and `Halted` plays by the
  clock instead (`src/lib/landing/clock.ts`), once, when somebody gets to it. iPhone Safari draws
  the page under a finger ahead of whatever the page moves, so what is moved against the scroll
  shakes ([304189](https://bugs.webkit.org/show_bug.cgi?id=304189)).
- **What is pinned is never taller than what can be seen.** Safari 26 shifts a sticky box that is
  ([301616](https://bugs.webkit.org/show_bug.cgi?id=301616)), and its toolbar makes what can be seen
  shorter on the way up. So the box is `100svh`, with a `100lvh` stage hanging out of the bottom.
- The browser runs them, as animations on a `ViewTimeline`, off the main thread. Where there is
  no `ViewTimeline` one passive scroll listener sets their time instead. It looks the same.
- What cannot be seen is `visibility: hidden`, so it cannot be tapped or tabbed to.
- **With Reduce Motion on there is no pinned stage.** Each of `STOPS` is drawn once, one under
  another, as it is when it has settled.
- Never put a CSS `drop-shadow` on the same element as a mask: the mask cuts the shadow off in
  a straight line. The shadow goes on something round it.

**Judging it.** Look at rest and in between, at 320, 402, 768, 1440 and 1920. The middle of the
light on the screen (each point weighted by how bright it is) should be within about 5% of the
middle of the screen whenever it is at rest. Try it with a scrollbar showing as well.

## Lit people, not cards

There are no white cards and no flat bright fields. On the dark, whoever a scene is about has a
light behind them in their own colour (`lamp` in `landing/light.ts`, colours from
`src/lib/debate/light.ts`). On paper people are lit in the same way, but in a window.

- One light is nearly out before the next comes up. Blue and orange together are grey.
- `bloom` has run out by the edges of whatever it is on, so there is never an edge to it. It
  turns yellow to amber, because yellow over ink is olive.
- `GRAIN` goes over the light, or a gradient that long and dark shows its steps. It is laid on
  with `overlay`, so what is behind it needs a background colour or it turns grey.
- **People are cut out and placed by their faces** (`stand`, `src/lib/debate/stand.ts`), and
  everything round them is measured in heads. That is what keeps it balanced at any size.
  The back of most heads was cut off in a straight line when they were painted, so it is always
  in the dark, melted (`runOut`) or off the screen.
- `Bust` is one person on their own. Somebody with no cut-out has their painting instead, with
  soft edges and the bright colour behind them brought down to the colour of the light.
- `Framed` is a painting in a frame, for a small one: `hang` puts the eyes 42% of the way down and
  the head in the middle, from `faces.json`.
- The picture is our own copy (`public/backup`) wherever there is one, which costs nothing.
- `held.json` is ten people whose painting has somebody else's stamp on it, with the ordinary
  picture to show instead. Nobody in it can be on the wall, and a test says so.

## Everyone

The wall he turns out to be on is one picture, `public/landing/everyone.avif`, of small copies of
the paintings, with who is where in `everyone.json`. After changing who may be on it, in `scripts/landing/who.json`:

```sh
node scripts/landing/build-everyone.mjs
```

It is kept for a week by browsers (`vercel.json`), so give it a new name if it has to change at once.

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
- `webLayout` (`src/lib/landing/web.ts`) is where everybody goes: with them down one side in
  teal light, against them down the other in orange, all looking at whoever is in the middle, with
  room under each for a name. `fits` makes somebody with very tall hair a little smaller, so
  that it does not cover the name above.
- They are in a dark window on the paper, and the two at the top come up out of it. That shows
  the back of their heads against beige, so it is only for people painted with all of their head
  (`whole`, `src/lib/debate/stand.ts`); one of those is put at the top of each side when there is
  one. When there is not, the window grows to hold everybody (`sill` and `rises`).
- Tapping somebody moves them to the middle, and the lines are drawn again from there.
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
- Nothing makes a sound because somebody scrolled to it (`hushed` on `FightStage`). Starting the
  sound up also stops the page for about 140 ms.
- With Reduce Motion on nothing walks on, the ribbon is still, and everything is where it ends up.
- `overflowX: 'clip'` wherever a light is wider than the page.
- The width is the page's without its scrollbar (`useVisibleArea`). With it, everything in
  the middle is 8 points to the right on Windows.
