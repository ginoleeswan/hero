# Arena and matchups

> The live reference for everything "who would win?": matchup voting, takes,
> the daily debate, team battles, the battle builder, and the Arena page. Read
> this before touching any vote/tally RPC, adding a surface that shows a crowd
> split, or wiring a new route into the arena — the identity model and the
> v1/v2 RPC split both have sharp edges that don't announce themselves.

## Mental model (read this first)

Everything in the arena hangs off **one primitive: the normalized pair**.
Every table and RPC stores `(hero_a_id, hero_b_id)` with `hero_a_id <=
hero_b_id`, normalizes server-side, and answers relative to the order the
caller passed. A-vs-B and B-vs-A are the same battle, the same tally, the same
takes thread — client caches key on the sorted pair for the same reason
(`queryKeys.takes` in `src/lib/query/keys.ts`).

The second axis is **who is voting**. There are two identities, resolved in
order:

1. A signed-in user — `auth.uid()`, rows in `matchup_votes`, feeds the battle
   record and profile history.
2. Anyone else — a per-device **voter key** (`src/lib/voterKey.ts`, a random
   `vk_*` string persisted in AsyncStorage), rows in `matchup_votes_anon`.

This is a dedup key for a fun poll, **not a security boundary** — the server
says so in the migration and caps anon writes at 60 votes/hour/key. The point
is product, not crypto: there is deliberately **no login wall at the vote
moment**. Votes and take-agreements work anonymously; posting a take, and the
battle record, require auth.

Third axis: **battle size**. A 1-v-1 goes to the proven single-pair arena at
`/compare/[hero]/[opponent]`; a curated team fight lives at
`/versus/team/[battleId]`; anything hand-built and larger than 1-v-1 becomes a
drafted battle at `/versus/team/draft?a=&b=` whose rosters travel in the URL.
`resolveBattleRoute` in `src/lib/battleRoute.ts` is the single place that
decision is made — route through it, don't re-derive it.

## The trap: v1 and v2 tallies disagree on purpose

`cast_matchup_vote` / `get_matchup_tally` (**v1**, auth-only) predate
anonymous voting. `cast_matchup_vote_v2` / `get_matchup_tally_v2` union authed
and anon votes and are granted to `anon` — **every client surface is on v2**
(`src/lib/db/matchupVotes.ts` exposes both).

The catch is `matchup_vote_seeds` (`20260618230000_matchup_vote_seeds.sql`): a
hand-tuned per-pair baseline added **inside the v1 SECURITY DEFINER tally** so
marquee matchups never unfurled with zero votes. The v2 tally
(`20260712120000_matchup_takes_daily_debate.sql`) does **not** join the seeds
— in-app counts are organic. So the two RPCs report different totals for the
same pair, and both are correct for their era. v1 still serves
`api/share-meta.ts` and `scripts/social/lib.mjs`; `api/og/index.tsx`,
`api/battle.ts` and `api/bot-page.ts` are on v2 (search engines must not be told
made-up votes are people). If you migrate the v1
stragglers, decide explicitly whether the seed baseline moves with them or
dies — don't let it vanish (or double-apply) as a side effect. The client
never touches the seeds table; RLS keeps it RPC-only.

## Voting: `useMatchupVote`

`src/hooks/useMatchupVote.ts` is the one vote hook, shared by the daily
matchup card and the compare arena so the surfaces can't drift. On a vote it:

1. reveals optimistically (state flips before the network),
2. mirrors the pick to AsyncStorage (`matchupVoteKey`) — instant reveal on
   return visits and an offline fallback,
3. fires `track('matchup_vote', { authed })`,
4. casts via `cast_matchup_vote_v2` with the voter key, and
5. calls `recordDebateCompletionIfDaily` — counts toward the daily streak
   only when the pair is today's daily debate (the guard lives in
   `src/lib/db/dailies.ts`, the hook votes on any pair).

On mount it reads the tally + `my_pick` (uid first, voter key second), falling
back to the local mirror. Re-voting the same pair switches the pick server-side
(upsert), but the hook itself no-ops after a pick — reveal is one-way per mount.

The signed-in aggregate is `get_my_battle_record` → `{total, agree, agreePct,
streak}` (`getBattleRecord` in `src/lib/db/matchupVotes.ts`), shown on the
profile. Auth-only by grant; anon votes never enter it.

## Takes and the daily debate

Takes are pick-a-side one-liners on a pair. Reads are plain RLS selects
(`status = 'visible'` or your own row); writes are RPC-only.

| Piece        | Where                                                                                                                 | The rule                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Post/replace | `post_take` RPC via `src/lib/db/takes.ts`                                                                             | auth-only, 3–280 chars, **one take per user per pair** (re-post replaces and resets agreements), 20/day rate limit |
| Agree        | `toggle_take_agreement(take_id, voter_key)` + `take_agreements`                                                       | anon-capable — uid wins over voter key; recounts `agree_count`                                                     |
| Order        | `getTakes`                                                                                                            | `agree_count` desc, then newest                                                                                    |
| Moderation   | `set_take_status` (`20260712150000_take_moderation.sql`) + `reports` with `target_type='take'`                        | admin hide/remove lever                                                                                            |
| UI           | `src/components/takes/TakesSection.tsx`, `src/components/profile/page/Takes.tsx`, hook `src/hooks/useMatchupTakes.ts` | agree is optimistic `setQueryData`; agreed-state is session-only, the server owns the real toggle                  |

`matchup_takes.user_id` references `auth.users`, not `user_profiles`, so
PostgREST can't embed display names — `getTakes` does a second `in()` query.

**Blocking is a filter inside the takes SELECT policy, not a client concern.**
`matchup_takes`' RLS gained `AND NOT EXISTS (… blocked_users …)`
(`20260814120000_blocked_users.sql`) so a blocker never gets a blocked user's
take back from Postgres, on any read path. That matters because takes are read
straight from the table over PostgREST by six different modules
(`TakesSection`, `page/Takes`, `useMatchupTakes`, `useProfileData`,
`useVersusHub`, `useNotificationInbox`) and there is no read
RPC — a client-side filter would have missed most of them and shipped the
blocked text to the device regardless. Anon is unaffected (`auth.uid()` is
null, so the `NOT EXISTS` is trivially true). **Do not add a client-side
filter for blocked authors, and do not assume a new takes read path needs
one** — RLS already covers it. See `docs/features/auth-and-identity.md` for
the block/unblock write path.

The **daily debate** (`daily_debate` table, same migration) is the
server-curated pair of the day: admin-set via `set_daily_debate` or auto-picked
(high-fame enemy pair, 90-day no-repeat) by `pick_daily_debate`. The
`daily-debate-roll` cron freezes yesterday's split and crowns its top take just
after midnight UTC — that frozen row powers the hub's yesterday strip.

## Team battles and the builder

A team battle is a game, not a poll: `/versus/team/[battleId]`, the same screen
on web and native (`src/components/clash/ClashGame.tsx` over
`src/hooks/useClash.ts`). Pick a side, and five rounds follow, each decided on
one stat ("Who's faster?"). The other squad's fighter turns up, you send one of
yours, and each of yours fights once — so the decision is what to spend whom on.
All five tests are on screen from the start; opponents are shown one at a time.

| Piece                                    | What it does                                                                                             |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `src/lib/clash/squads.json`              | 32 squads of five, 42 pairings in running order, and each fighter's stats, tint and figure shape         |
| `src/lib/clash/clash.ts`                 | The rules, all pure: today's pairing, `planClash` (tests and order of opponents), `lineups`, the score   |
| `src/lib/clash/clashLayout.ts`           | One function that places everything for a window size; its test checks ten sizes for overlap and balance |
| `src/components/clash/FighterFigure.tsx` | One element per fighter for the whole battle, moved by CSS transitions. Nobody is ever unmounted         |
| `src/lib/clash/draft.ts`                 | Turns two rosters from the builder into squads                                                           |

**Nothing is read from the database.** The `teams` table's rosters are ranked by
fame, which put Lois Lane in the Justice League and the Human Torch in the
X-Men, so the line-ups are a hand-checked local file. That also means no
loading, no login and the same battle for everybody on a UTC day. `/versus/team/today`
(or any slug that no longer exists) opens today's pairing; old team slugs are
mapped in `RENAMED`.

**`planClash` is what makes it a game.** Drawn at random, most battles are either
hopeless or won by matching each fighter's badge to its test. It draws 110 plans
from a seed (the slug), and keeps the one that can be won, that an unplanned
line-up wins about two rounds of, and that following the badges does not solve.
"Can be won" is a hard rule for the 42 pairings and is tested for both sides.

To add a squad, put it in `squads.json` with its five fighters: `stats` is
strength, speed, intelligence, durability, power, combat, copied from `heroes`;
`tint` is the painting's background, darkened; `ar` is the figure's width over
height. Each needs a figure cut out of their painting (`scripts/game/cut-figures.mjs`). `skip` names a
stat whose stored numbers would crown the wrong member. Then add its pairings to
`pairs` and run `yarn test __tests__/lib/clash`, which fails if one cannot be won.

Drafted battles (`/versus/team/draft?a=&b=`, `DraftClash`) are the same game
with rosters from the builder. They are reload-safe and shareable because the
ids live in the URL. Sides can be uneven: a short side goes round again, and
with three or fewer on each side the battle is three rounds. Anybody without a
cut-out figure is shown as a framed picture. Only today's battle is saved and
counts towards the streak.

`cast_team_battle_vote`, `get_team_battle_tally`, `team_battle_votes`,
`get_team_roster`, `get_team_synergy` and `team_verdicts` are still in the
database from the version this replaced. No client calls them.

### Building your own

`/compare/pick` is where you put a fight together, one against one up to five
against five. It is one screen with no steps, the same on web and native, and
`/compare/[hero]/pick` ("who does this one fight?") is the same screen with one
side already chosen.

The version this replaced walked you through "Your Squad > Challenger > Fight",
hid the fight you were making behind a dock, and broke names across lines in
small cards. Now the fight is always in view. The rules it is built on:

- **One sentence says what the next tap does** (`askFor` in `words.ts`), and it
  names whoever was just picked. There is no other instruction on the page.
- **The turn passes by itself.** Fill your side and the light swings to the
  other. Tapping a side takes the turn back, and there is no "next" button.
- **An empty seat is a person in shadow**, never a dashed box or a question mark.
- **Tapping anybody sends them home** and leaves their own seat open, so a swap
  is two taps and nobody else moves. That is why seats have holes in them.
- **Nothing leaves the roster when it is picked.** Cards are marked, not removed,
  so the grid never moves under a finger.
- **When the last seat is taken the roster drops away** and it is a poster, with
  the VS and one button. Shuffle deals new opponents without leaving it.

| Piece                                        | What it does                                                                           |
| -------------------------------------------- | -------------------------------------------------------------------------------------- |
| `src/hooks/useFightBuilder.ts`               | All the state: seats, the roster and its search, and the address                       |
| `src/lib/matchmaker/builder.ts`              | The rules of picking, pure: seats, whose turn, changing size                           |
| `src/lib/matchmaker/deal.ts`                 | "Surprise me": famous people first, and a real rival if there is one                   |
| `src/lib/matchmaker/layout.ts`               | Places everything for a window size. Its test checks seven sizes at every size of team |
| `src/components/matchmaker/FightBuilder.tsx` | The stage and what moves on it                                                         |
| `src/components/matchmaker/FighterDeck.tsx`  | The roster: search, filters, rivals and teammates first, whole squads                  |

The address holds the fight (`?size=&a=&b=`), so refresh, back and a shared link
all keep it. `?mode=team` still opens it at three a side. `resolveBattleRoute`
sends one against one to `/compare/[hero]/[opponent]` and anything larger to
`/versus/team/draft`; sides do not have to be even.

**Fighters are mounted once and told where to stand** (`FighterFigure`), so the
person who leaves the card is the one who lands on the stage. Do not give the
view around them a changing `key` to restart an animation: that loads every
figure on it again.

**The folder is not called `build`** because `.gitignore` ignores any folder of
that name, and the files would never have been committed.

## The fight page and the Arena

`/compare/[hero]/[opponent]` is any two people, settled. Both platforms are
`useFight` (`src/hooks/useFight.ts`) drawn by the same three parts: `FightStage`
(the Arena's debate stage, below), `OnPaper` (the fight round by round, with each
fighter's page and a way to swap them) and `TakesSection`.

- **You vote here.** The page used to be a read-only result, so somebody who
  arrived from a shuffle, a share or a search had nothing to do on it.
- **It does not give the answer away.** The write-up waits for your pick, because
  a phone shows the top of the paper under the stage.
- **"Next fight" is dealt and fetched ahead**, so it is there at once. It replaces
  the page rather than adding one: Back leaves the fights.
- **One `useMatchupVote` per page.** The page holds it and hands it to the stage,
  the takes and the share line, so none of them can disagree.
- A score of 0 means nobody has rated them (`contender` in
  `src/lib/debate/debate.ts`), so that test is left out. With none at all the
  page has no numbers section.

`useCompareMatchup` loads both heroes' stats, the six-stat comparison
(`src/lib/compare.ts`) and the AI verdict. The verdict is cached in the `verdicts` table, written **only** by the
`generate-verdict` edge function; the client reads with `staleTime: Infinity`,
so a pair generates once, ever. The shareable poster is
`src/hooks/useMatchupShareImage.tsx`.

The Arena (`app/(tabs)/versus.tsx` / `.web.tsx`) is fed by `useVersusHub`:
today's debate plus its editorial hook line, curated rivalries
(`get_top_rivalries`), the villains with the most enemies (`get_most_feared`,
`Villains` on the web, `HallOfInfamy` in the app) and a fame-ranked pool of famous heroes. Every query
degrades to a hidden section, never a broken page. `useDiscoveryRows` derives
the three kinds of fight in `PickAFight` from what the hub already fetched, each pair
once across all of them. `feedSettled` does not wait for the villains: they come last on the page.

`get_most_feared` serves a saved ranking: `section_cache` (key `most_feared`)
holds the top 60 ids and counts, refreshed at 04:20 after `nightly_maintenance()`
rebuilds the enemy links. Names, pictures and fame order are read fresh on every
request. It works the ranking out live (2-3 s cold) when the saved one is missing,
is over 50 hours old, or more than 40 are asked for.

### The debate stage

`FightStage` (`src/components/debate/FightStage.tsx`) is one component for web
and native, on the Arena (through `DebateStage`), on every fight page and on the landing
page. Two people are face to face on a dark stage with nothing round them. The VS is in
the space between, at the height of their eyes, and the light comes from there: each side
of it is the colour that one was painted on. Their names are under their heads, and half
the stage each is the button.

Picking votes, through `useMatchupVote`, and starts the fight. The VS parts along its slash and
the six tests come up where it was, one at a time, with what each of them scored on either
side of the line. The line gives way to whoever is ahead (`leadAfter`), and whoever loses
a round is in the dark for it. After the last one the winner comes in to the middle and
all of the light is theirs. It lasts about six seconds, and a tap anywhere goes straight to
the result.

**One thing at a time.** Before the pick there are two faces, two names and a question.
During a round there is one sticker, its two scores, what they measure ("Speed, out of
100") and a dot for each round. At the end there is the winner, the score in words and the
buttons. It used to show the six tests in a row from the start, which looked like buttons,
and to pin each sticker in a corner as it was won. Nothing belongs on the stage that is not
about the moment it is in; the detail is in `OnPaper`, under it.

- **Where everything goes** is `debateLayout` (`src/lib/debate/debateLayout.ts`),
  plain arithmetic tested on ten screen sizes. All of it is measured in heads (`head`, in
  points, from eyes to chin and back), so it is one composition at any size: heads the same
  size, eyes on one line, noses the same way back from the middle, and the VS behind both heads,
  where neither letter is covered more than the other. `DebateWaiting` uses the same numbers, so nothing moves when the debate
  arrives.
- **The names and buttons are in the same place whoever is on it.** Somebody with hair that
  would go up into the words (`crownOf`, from `crowns.json`) has them both stand a little
  further back instead. So does somebody whose brow, visor or hat goes past their nose
  (`frontOf`, from `fronts.json`), or they would cover their half of the VS.
  `scripts/game/measure-crowns.mjs` writes both files.
- **What it says afterwards** is `debateWords` (`src/lib/debate/debate.ts`): who won,
  by how many rounds, whether you called it, and the crowd's share once there is a crowd
  (`CROWD_FLOOR`, below). A dead heat goes to whoever you picked, and says so. The score under it is
  still level, and so are the poster and the write-up.
- **The numbers stay hidden until the fight is over** (`open` in `useFight`), because a
  phone shows the top of `OnPaper` under the stage.
- **Coming back** after voting shows the result as it is, without acting it out.
- **`useStageArea`** gives it the window's size and ignores a phone browser's
  toolbars, which would otherwise resize the stage as you scroll.
- **Before a pick there is something at the bottom too**: the button in `before` if the page
  gives one ("Another fight"), or the question's second line, moved down there.

What it is made of, back to front:

| Piece                                   | What it does                                                                                                                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `StageLight`                            | A lamp each side, the line between them, and the winner's light over all of it. The line is the slash of the VS, carried on to both edges of the stage at the same angle             |
| `StageFighter`                          | One of them: placed by `stand`, and in the light or out of it (`Stance`)                                                                                                             |
| `StageShade`                            | Ink along the bottom and down the sides. The page behind has to be `SURFACE.ink`, or its edge shows                                                                                  |
| `stand` (`src/lib/debate/stand.ts`)     | Where to put a cut-out for its nose and eyes to be exactly here with a head exactly this big. The landing page uses it too                                                           |
| `lightsFor` (`src/lib/debate/light.ts`) | The colours. Yellow becomes lamplight, a pure blue gets some sky in it, and two people painted on the same colour are lit differently, or they would look like they were on one side |

- **The backs of heads have to be in the dark.** Four in five portraits were painted with the
  back of the head cut off in a straight line. `StageFighter` melts that edge and `StageShade`
  covers it, so do not brighten either without looking at a wide screen.
- **Nobody is made see-through.** Losing takes the light off somebody (`brightness`), because
  a face with a bright light showing through it looks like a mistake.
- **Somebody with no cut-out** (about 60 of the painted ones, and everybody without a portrait)
  keeps their painting, with its edges melted into the dark.

### Faces, and the VS between them

On a card there is no room for a stage, so two paintings meet nose to nose along a slanted
edge instead. `FacingPair` draws them and `framePair` (`src/lib/debate/painting.ts`) decides
where they go. It works from the faces, not from the middle of the pictures: the heads are
the same size, the eyes are level, both noses are the same way back from the line, and
nobody's mouth is under the VS. The stage and the cards read the same files:

- `src/lib/debate/faces.json` is where each face is, any white border painted
  into the picture, and the colour behind them. `scripts/game/list-faces.mjs`
  writes it. A face it gets wrong goes in `BY_HAND` at the top of that script.
- `src/lib/debate/cutouts.json` is where each figure was cut from, which is how `stand`
  knows where the nose is on the cut-out. `scripts/game/cut-figures.mjs` writes it.
- Somebody in neither file fills their half of a card.

**Portraits are framed to one standard**: a head about 28% of the picture's height
from eyes to chin, eyes about 38% of the way down, nose about 88% across. 52 that
were too close, too far or too low have been moved towards it, never repainted, by
`scripts/game/frame-portraits.py`. The ones made smaller stand on the bottom of the
picture, so their eyes are still nearer half way down. They are hosted as `hero-portraits/framed/<id>`
and the originals are still there. `scripts/game/portraits-framed.json` is the undo
record: each one's address and blurhash before and after, and `moved`, which takes a
point (x, y) of the old painting to (ax·x + bx, ay·y + by) of the new. `faces.json`,
`cutouts.json` and the face boxes in `packets.json` went through those same numbers,
and the masks, hats and cartoons that were still off were read again by eye (`BY_HAND`).
The figures were not cut again, so a cut-out can be bigger than its painting. Running
`cut-figures.mjs` on the old cut-outs would write the old boxes back.

**The VS is one mark, drawn, not painted**: two heavy letters stepped either side of a slash,
in `src/constants/vsMark.ts` as three paths. It is the same mark everywhere, from a row in a list
to the size of a screen, in the app, on the web, on the share poster and on the link cards.

- `VsMark` is it, still, in any two colours. Use it for anything small.
- `VsClash` is it on a stage, behind the two heads: the two letters run into the line between
  them, each lit by the colour of the person on its side. It leans to whoever is pointed at,
  and the other one's letter drops off once a side is picked. How it arrives, sounds and is lit is
  one of five (`vsMoves.ts`, `vsLooks.ts`), which is what keeps it from being the same every time:
  `vsOrder` picks one that suits the two people and `nextVs` never gives the same one twice running.
- The line between the two sides is always its slash carried on, at its angle (`VsSeam`).
- Nothing goes round it: no circle, box or outline.
- `public/backup/versus/` is the painted one before it. Nothing here asks for it, but the
  versions of the app already on phones do, so it stays.

**A card about a fight uses `FaceOff`**, which is all of the above at the size of a
card: today's battle, the rivalry on the home page and, in the app, `PickAFight`. Give
it a height of about three quarters of its width, or chins go under the VS.

Under it, `TodayStrip` shows today's three games as the week's chart does, and
is told to look again when a vote lands so its trophy goes on.

### The web page

It goes from the least to choose to the most, and **it is dark for a fight and beige for
choosing one**: the debate and the pair you are dealt are on the stage, and everything you
look through is on a `PaperSheet` between them. All of it was dark for a while, and it lost
what the rest of the app looks like.

1. **The debate**, a little less than a screen tall (`PEEK`), so that what is next shows.
2. **`TodayStrip`**, at the top of the first sheet.
3. **`PickAFight`**: one row of choices and one of fights. The choices are the three kinds
   (`KINDS` in `src/lib/arena/board.ts`) and then people (`PEOPLE`). A person's fights are
   with their real enemies (`circleQuery`, the same list and cache as the fight builder),
   and the last card is anybody else against them. It is a grid of two rows from 760px and
   a rail below it.
4. **`DealtFight`**, on the dark again, "Any two you like": a pair dealt by `dealFight` from the battle
   squads, never team mates, never far apart in strength, and always two people who
   have been cut out (`stands`), or there would be nobody there. Tap either name to keep
   the other and choose somebody else.
5. **Five against five**, and "Build two teams", on the second sheet.
6. **`Villains`**, each in their own light. Tap one to choose who faces them.

**A small picture of a fight is `LitPair`** (`FightPicture` where somebody might not be cut
out): the big stage's two lights and two people at the size of a card, laid out by
`litPair`. Heads are the same size from one card to the next, except in David and Goliath,
where the first one is meant to be small. Room over their heads comes from `topOf`, the very
top of their cut-out, and not from `crownOf`: a stage has nothing for one thin wing to run
into, but a card would cut it off. Anybody taller than two heads fades out there
(`LitPair`'s `tall`), and so does a back or a crown that the painting itself stopped short
of (`wornOf`).

**On the beige a fight is a window on to that stage**, with the heads standing up out of the
top of it. `sill` is how far down the window starts, and `FightPicture`, `TeamCard`,
`Villains`, `FaceTab` and the film page's `PersonCard` all do it. Up there nothing is behind
anybody, so:

- the back of a head has to fit in the width of the window (`backOf`, from `backs.json`), or
  it is sliced down the side in mid-air;
- whoever's painting was itself cut off in a straight line, or whose hair never ends, is seen
  _through_ the window and not up out of it (`whole`);
- where a painting stopped is put at the side of the window, where it cannot be seen (`atSide`).

`node scripts/game/measure-crowns.mjs` measures `crowns.json`, `fronts.json` and `backs.json`
from the cut-outs. Run it after adding or replacing one.

`__tests__/components/arena/ArenaPage.test.tsx` holds everything the Arena offers, on both
platforms. If a new layout loses one of them, it fails.

### The native page is three acts, grouped by intent

Three people open this tab: the one keeping a **streak**, the one who wants a
**specific fight**, and the one who wants to be **handed** one. `versus.tsx`
answers those three in that order, and nothing appears twice.

1. **Today.** `DebateStage`, then `TodayStrip` on the beige.
2. **Make a fight.** On the same sheet, `PickAFight`, the same one as the web's, with
   `FaceOff`'s two paintings for its pictures because the light on the web's is all CSS.
   Then, on the dark, `MakeAFight`: a one-v-one / team toggle over two fighters and a shuffle.
3. **Fight a villain.** `HallOfInfamy`.

**`MakeAFight` arrives with a fight already in it.** The first version drew two
empty dashed slots reading "+ CHOOSE" — a screen and a half of placeholder
asking to be furnished before it would do anything, so the most prominent thing
in the act was the absence of content. The slots now come loaded with a real
clash from the iconic pool (`pickRandomPair`, dealt by the screen so it survives
the toggle), which turns three separate controls into one object acted on three
ways: **Fight** takes it as dealt, **shuffle** deals another, and tapping a
fighter replaces just that side via `/compare/[hero]/pick`, which keeps the
other. Shuffle replaced "Surprise me" — that button teleported you into a random
arena sight unseen; here the surprise happens on the card and you decide.

**`MakeAFight` looks like the thing it makes.** Two slots canted at an
angle with the same VS mark between them, so it reads as an
invitation rather than a control; the toggle swaps them for two squads, which
says without a word that one-v-one and team battle are siblings. Everything
that starts a fight lives in this one act, ordered by how much say you want:
build it, take one that's ready, or let the app choose. Those were three
separate sections serving a single intent — four, once the leftover "Build your
own" / "Surprise me" pair was removed from act one, which had survived the
restructure and shipped both actions twice on one screen.

**Both toggle modes open `/compare/pick`.** `/versus/team/draft` is the _result_
screen for a drafted battle and needs two rosters in its query string, so
opening it bare lands on an error page. Team mode passes `?mode=team`, which
opens the builder at three a side.

**The rivalries are spread, not just ranked.** `get_top_rivalries` orders by the two
fighters' summed fame — a fine ranking and a poor sequence, because the single
most famous character appears in many of the top pairs and leads three or four
cards in a row, making twelve curated rivalries read as one hero versus a queue.
`spreadRivalries` (`src/lib/versus.ts`) greedily emits the highest-ranked pair
that shares no fighter with the card just emitted, falling back when every
candidate shares one. It is lossless — a rail of nothing but Batman rivalries
cannot be spread. `fightsOf` runs it for both platforms.

**Rivals have met.** `mapRivalryRows` drops pairs from two different universes, which
the function returns because it ranks by fame. They belong in Marvel against DC.

**Today's split needs a crowd before it is a split, on every surface.**
`crowdSplit` (`src/lib/home/matchupVote.ts`) is the single place the floor is
applied. Four surfaces once drew this with their own copy of `tally.total > 0`,
so fixing one of them fixed exactly one of them. Route every crowd share
through it. Below `CROWD_FLOOR` (10) votes the
bar shows the pair's all-time record, labelled as such, with the day's call count
underneath — one vote is usually your own, and reflecting it back as a full-width
100% bar is a verdict the app has no business claiming.

**The mode control's track is a CHILD of the section inset, never merged with
it.** As `[styles.inset, styles.modes]` the two padding rules collided: the
longhand `paddingHorizontal: 16` beats the shorthand `padding: 3` on the
horizontal axis, so the control ended up with 16pt of _internal_ padding
left/right against 3pt top/bottom — and, because that inset was being spent
inside the track, no outer margin at all, leaving it flush to the screen edge
while the title and the fighter cards aligned at 16. Both halves of "not
optically balanced" came from that one line, and an earlier pass that only
retuned the numbers could not have fixed it.

**The mode control's thumb travels.** Two separately-backgrounded pills cannot
slide — the highlight vanishes from one segment and appears on the other, which
is a state change rendered as a cut. One absolutely-placed thumb, translated on
a spring, says the two options are one axis and carries the tap across into the
content that changed beneath it. The travel is measured from the track's layout
rather than expressed as a percentage, because RN transforms do not take
percentages and a thumb that stops a point short of its segment is worse than
one that never moved. Under Reduce Motion it still arrives — it is the only
thing showing which mode is live — just without the spring. The two modes'
content is keyed so the swap is a real mount and the new mode fades up with the
thumb instead of replacing the old one between frames.

**The mode control has one inset, not two.** It had `padding: 4` on the track
and `gap: 6` between the segments, so the selected thumb sat 4pt from the outer
edge and 3pt from the middle — a gutter wider than the inset it nested in, which
is what made it read as lopsided from any angle. A segmented control has no
gutter: the segments abut and the thumb's only margin is the track's padding.
With both fully rounded the curves are then concentric by construction (track
r = h/2, thumb r = (h − 2i)/2 = track r − i). The label carries an explicit
`lineHeight` because the thumb's height is padding plus that number, and leaving
it to the font's default makes the control's geometry a property of the font.

The button under a decided debate counts the takes only when there are some:
`0 takes` advertises that nobody bothered.

**Act three starts a fight too.** Its rows went to the character page — which
is what `HallOfInfamy` does on Explore, and exactly wrong on a tab that spends
two acts starting fights and then ends on a row that quietly stops. They now
open `/compare/[hero]/pick` with the villain held on one side ("who fights
Darkseid?"), which is the question the board was already asking. The component
takes an `eyebrow` prop so each surface names what tapping a card does.

**The fighter slots are portrait; the empty squad placeholders are not.** Hero
art is drawn portrait, so `cover` plus a top anchor inside a landscape box crops
it to a wide band across the top of the figure — on most of the catalogue,
somewhere between the hairline and the chin. Every other fighter card in the app
(the showdown's `HoloCard`) is portrait for
that reason; these were the exception. The squad placeholders stay short because
there is nothing in them to see.

## Tablets: one gutter, and cards that are cards

`versus.tsx` used to apply `PageColumn` per section, which stepped the left
edge between a 16pt inset and a centred column down the screen. It's now
hoisted once, around the whole stage's content, so the title, showdown and
ledger share a single measure — the gradient behind them stays full-bleed. The
battle-builder cards in `MakeAFight` (`src/components/versus/MakeAFight.tsx`)
moved off a window proportion onto `railCardWidth(width)` from
`src/constants/layout.ts`, so above the tablet threshold they're a fixed size
rather than a fraction of the window. Verified on an iPad Pro 13" landscape
(1376pt): builder cards render at 258pt (was ~840pt), sections share one edge
at ~329pt. **Known remainder:** "Make a fight" itself still sits at ~343pt, a
~14pt step against the sections above it — not yet fixed.

## History

Historical specs (status lines in them may be stale):
`docs/superpowers/specs/2026-04-06-compare-feature-v2-design.md`,
`docs/superpowers/specs/2026-06-03-vs-screen-redesign-design.md`,
`docs/superpowers/specs/2026-06-11-native-versus-tab-design.md`,
`docs/superpowers/specs/2026-06-18-matchup-og-unfurl-design.md`,
`docs/superpowers/specs/2026-06-22-team-battles-design.md`,
`docs/superpowers/specs/2026-06-23-battle-builder-draft-rails-design.md`,
`docs/superpowers/specs/2026-06-23-battle-builder-phase2b-design.md`,
`docs/superpowers/specs/2026-06-24-battle-builder-deck-stage-design.md`,
`docs/superpowers/specs/2026-06-24-battle-builder-mobile-guided-duel-design.md`,
`docs/superpowers/specs/2026-06-24-versus-battle-discovery-feed-design.md`,
`docs/superpowers/specs/2026-07-11-matchup-takes-daily-debate-design.md`,
`docs/superpowers/specs/2026-08-14-user-blocking-design.md`,
`docs/superpowers/specs/2026-08-15-tablet-adaptation-design.md` — one gutter,
sized builder cards.
