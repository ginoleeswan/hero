# Dailies and streaks

> The three daily surfaces — the Guess-the-Hero puzzle, the daily debate, and
> the daily team battle — and the server streak calendar that ties them
> together. Read this before adding a fourth surface, touching completion
> recording, or changing anything about how "today" is computed.

## Mental model (read this first)

There are three daily rituals, each with its own game loop, and **one shared
retention backbone**: a per-user completion calendar on the server. Completing
_any_ surface counts the day; the streak is computed from distinct days, not
per-surface. The surfaces know nothing about streaks — they each call one
fire-and-forget recorder and move on.

| Surface               | Key           | Where it lives                                                                                               | Daily selection                                                                      |
| --------------------- | ------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Guess-the-Hero puzzle | `puzzle`      | `/play` (`app/play.tsx` + `.web.tsx`) → `src/components/game/PacketGame.tsx` → `src/hooks/useDailyPacket.ts` | `src/lib/game/packets.json` — a fixed calendar of 462 heroes, shipped with the app   |
| Daily debate          | `debate`      | Today's Matchup on Explore; votes via `src/hooks/useMatchupVote.ts`                                          | `daily_debate` table row per date                                                    |
| Team battle           | `team_battle` | `/versus/team/today` → `src/components/clash/ClashGame.tsx` → `src/hooks/useClash.ts`                        | `clashFor` in `src/lib/clash/clash.ts` — a fixed running order, shipped with the app |

**Everything is anchored to the UTC calendar day.** The server stamps
`current_date` (UTC on Supabase), the debate roll runs at 00:05 UTC, and both
games look their day up by UTC date. Use local dates anywhere
in this system and "today" disagrees across timezones around midnight — that's
the trap.

## The puzzle

**"Who's inside?"** — a sealed foil sticker packet, one a day, the same one for
everyone. Five stickers are stuck to the front, and they do two jobs at once:

- **They are the clues.** Each is a true fact about the hero inside: era, home,
  origin, weakness, signature. Peel one and it reads itself out.
- **They are the lives.** A wrong guess costs a sticker too. With none left
  there is one last guess, or "Give up".

So there is one object, one action and one question, and the score is a thing you
can see: how many stickers are still on. Every lost sticker also tears a hole in
the foil, least telling part of the painting first; the face stays covered until
the packet opens. Name the hero and it bursts, the painting turns over and comes
back as a die-cut sticker for the album. More stickers left means a rarer finish
(five gold, three or four foil, otherwise plain).

### Where things live

| Piece                                                                | File                                                                                                                                    |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| The puzzles and their calendar                                       | `src/lib/game/packets.json`, read through `packets.ts` (lazily, via `packetData.ts`, because Metro will not serve bare JSON as a chunk) |
| Rules: moves, what a wrong guess proves, suggestions, finishes, copy | `src/lib/game/packetRules.ts`                                                                                                           |
| Where everything goes on any screen                                  | `src/lib/game/packetLayout.ts`                                                                                                          |
| Game state, saving, streak, stats, album, analytics                  | `src/hooks/useDailyPacket.ts`                                                                                                           |
| The screen: words, field, buttons                                    | `src/components/game/PacketGame.tsx` + `packet/`                                                                                        |
| The packet and stickers in 3D                                        | `src/components/game/packet/engine.ts` in `PacketScene.dom.tsx`                                                                         |
| The album                                                            | `src/lib/game/album.ts`, `src/hooks/useStickerAlbum.ts`, `src/components/game/StickerAlbum.tsx`, `/album`                               |
| Way in from Explore                                                  | `DailyChallengeBanner.tsx`, `src/hooks/useTodaysPacket.ts`                                                                              |

**The scene and the screen never measure each other.** Both are handed boxes by
`packetLayout`, a pure function of the window and the number of stickers gone.
It is tested on ten screen sizes for the things that make a layout look balanced
(centred, equal margins, nothing touching, 44px targets), so change a number
there and the tests say what broke.

**The scene is one implementation on three platforms**: a `'use dom'` component,
so web runs it in the page and native in a webview. It is exported from
`src/components/three/scenes` like every other three.js consumer. If WebGL is
missing or the download fails, `FlatPacket` plays the same game with pictures.
`assets/game/packet.webp` is a photograph of the empty packet from the live
scene. It holds the packet's place while the scene loads, and is the packet in
the album and on Explore; retake it if the foil's look changes.

### The puzzles are data in the repo

There is no puzzle table. `packets.json` ships with the app, which makes the game
work offline and signed out, and makes every past day playable for good. Like
Wordle, that means the answers are in the bundle. The game is honour-system and
the anonymous tally treats it that way.

`first` is the first date and `order` the running order, indexed by UTC day.
Mondays are easy and Sundays hard, a few dates are fixed (25 December is not a
coincidence), and it runs to **27 February 2028**, then starts over. The old
`get_daily_hero` RPC is still in the database for app versions that predate this.

Sticker art is on Cloudinary:

| What                                   | Where                              | Made by            | Longest side |
| -------------------------------------- | ---------------------------------- | ------------------ | ------------ |
| A character                            | `game-stickers/sharp/hero/<id>`    | `cut-stickers.mjs` | 932 to 1350  |
| Everything else                        | `game-stickers/sharp/clue/<name>`  | `cut-sheets.mjs`   | about 777    |
| A test's label, with no border of ours | `game-icons/sharp/<name>`          | `cut-sheets.mjs`   | 480          |
| The VS, torn in two                    | `game-stickers/versus/<kind>-<..>` | `cut-vs.mjs`       | 720          |
| A character with no border             | `game-figures/hero/<id>`           | `cut-figures.mjs`  | 900          |

The scripts are in `scripts/game/`, and `upload-stickers.mjs` puts all of them up.
`die-cut.mjs` draws the white border for both cutters, always the same share of the
sticker, so one from a big painting and one from a small one look alike side by side.
The folders without `sharp` are the smaller ones from before. Versions of the app
already on phones ask for them, so they stay.

**Say how big it is shown, in points.** `heroStickerUrl(id, points)`,
`clueStickerUrl(name, points)`, `figureUrl(id, points)` and the ones in `clashArt.ts`
work out the pixels from the screen (`src/lib/game/pictureSize.ts`: up to three to a
point and a quarter over, because a tilted picture needs more than just enough, rounded up to one of seven widths so the copies are shared). A width in pixels
at the place it is used is right on one screen and blurred on the next. Count the
biggest it gets: the VS is held up before it lands, and the half you pick grows.
`Sheen` takes the same `points` as the sticker under it, so both are one download. The
3D packet always gets the whole sticker (`clueTextureUrl`).

A sticker is never sharper than what it was cut from. Characters come from their
paintings at full size. The other paintings are nine to a sheet, 1024 wide, which is
under 400 pixels each, so the sheets were enlarged with Cloudinary's `e_upscale`
before they were cut. Nine were not: `clang`, `flawless`, `ko`, `outsmarted`, `slice`,
`smash`, `upset`, `zap` and `zoom` are still about 385 pixels, and soft when a round
of a team battle ends.

To add heroes: cut them out of their portraits, `cut-stickers.mjs`, then
`upload-stickers.mjs`, then `list-figures.mjs`, which adds them to
`src/lib/game/figures.json`: everyone who has been cut out, with their shape and the
colour of the light behind them. Ask it with `figureOf(id)`.

A sticker is something you win. Everywhere else a character is their painting, or
the figure cut from it with no border (`figureUrl`).

### What is saved

The landing page plays the first moves of the same game (`useFirstPeels`), through the same
`src/lib/game/packetRecord.ts`.

On the device, all in AsyncStorage: `dh_packet_v1_<date>` (the moves, replayed
through the rules on load), `dh_album_v1`, `dh_stats_v2`, `dh_streak_v1` (the
logged-out streak, and the original one), `dh_sound_v1`. **Only today's packet
counts** for the streak, the stats and the server; an older one fills its place
in the album and nothing else.

When today's packet ends:

- `record_daily_result` stores an anonymous tally, `guesses` being stickers lost
  plus one, so 1 is a perfect game. `get_daily_distribution` reads it back for
  the bars on the ending, shown once at least 20 people have won. Below that the
  bars are the player's own history.
- `buildShareGrid` (`src/lib/game/shareGrid.ts`) builds the spoiler-free text.

## The debate

`daily_debate` holds one public-read row per `debate_date`: the pair (stored
`a <= b`), an optional `hook_text` line, and — once resolved — yesterday's
frozen result. Writes are RPC-only:

| RPC                    | Who                                        | Does                                                                                                         |
| ---------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `set_daily_debate`     | admin (command-center `DebatePickerPanel`) | Upsert a curated pair for a date, clearing any prior resolution                                              |
| `pick_daily_debate`    | service role                               | Auto-pick when no one curated (real people excluded — `20260714140939_exclude_real_people_daily_debate.sql`) |
| `resolve_daily_debate` | service role                               | Freeze yesterday's `final_votes_a/b` and crown the top take                                                  |

The pg_cron job `daily-debate-roll` (00:05 UTC,
`20260712120000_matchup_takes_daily_debate.sql`) runs resolve then pick, so
yesterday closes and today opens in one pass. `getYesterdayResult`
(`src/lib/db/dailyDebate.ts`) reads the frozen split + top take.

**Trap:** the vote hook (`useMatchupVote`) serves _every_ matchup surface, and
compare pages vote on arbitrary pairs. That's why completion goes through
`recordDebateCompletionIfDaily` (`src/lib/db/dailies.ts`), which checks the
voted pair against today's `daily_debate` row — order-insensitively — before
counting the day.

## The team battle

Five rounds between two squads, the same pairing for everybody on a UTC day.
Finishing today's battle records the completion, won or lost; replaying it,
playing another pairing or playing teams from the builder does not. How it works:
[arena-and-matchups.md](arena-and-matchups.md#team-battles-and-the-builder).

## The streak calendar

`20260716090000_daily_streaks.sql` is the whole backbone:

| Piece                                            | What it is                                                              |
| ------------------------------------------------ | ----------------------------------------------------------------------- |
| `user_daily_completions (user_id, day, surface)` | The calendar. Own-row select only; writes are RPC-only                  |
| `record_daily_completion(p_surface)`             | Auth-required, always stamps the current UTC day — no backfilling       |
| `get_my_daily_streak()`                          | `{ current, longest, today: {puzzle, debate, team_battle} }`            |
| `get_streaks_at_risk(p_min)`                     | Service-role only — streaks ending exactly yesterday, nothing yet today |

`current` counts the consecutive-day island whose last day is today **or
yesterday** — the standard grace, because today isn't over yet.
`get_streaks_at_risk` feeds the "streak on the line" nudge in
`supabase/functions/send-daily-push/index.ts` (called with `p_min: 3`); it is
never client-visible.

A "perfect day" (all three surfaces) is **reserved in the migration comment
for a future badge — it is not built**. Don't invent UI for it.

Client plumbing (`src/lib/db/dailies.ts`) is deliberately fire-and-forget: the
server write in `recordDailyCompletion` silently no-ops when logged out or on
any failure. A missed write costs one day of streak; it must never throw into a
game or vote flow.

**Today's ticks are not gated on auth; the streak is.** Every completion also
writes a local, date-stamped mirror (`dailyDone:<surface>:<UTC date>`), and
`getMyDailyStreak` ORs it over the server response. Two reasons:

1. Voting is deliberately anon-friendly — no sign-up wall at the vote moment.
   Reading today's ticks from the signed-in RPC alone meant a logged-out player
   saw nothing done no matter what they played: the app refusing to acknowledge a
   vote it had just accepted.
2. The debate is voted **on** the Arena, which also shows today's three.
   `useWeek` reads on focus, so the page calls its `refresh` when a vote lands.

`DailyStreak.tracked` is false when logged out — today's ticks are real, but no
streak is being kept, so a surface can offer an account instead of showing a
zero that playing cannot move.

## Logged out, and the merge

There is no cross-surface anonymous identity (the debate's `voter_key` covers
votes only), so the server calendar starts at auth. Logged-out players keep
the local AsyncStorage puzzle streak. `useDailyStreak`
(`src/hooks/useDailyStreak.ts`) shows **`max(local, server)`** so a player
whose local history predates the server calendar never sees their number drop
on signing in. It refreshes on focus.

## Stickers on your profile

The profile has a board for the heroes you have named. `StickerCover`
(`src/components/profile/StickerCover.tsx`) lines up the newest album stickers
(9 on a phone, up to 17 with more room), and each can be dragged anywhere on it.
A tap opens the character. With an empty album it is not there: the packet itself is
at the top of the page (`TodayCard`).

- `src/lib/profile/cover.ts` is the pure part: the line-up, how far a sticker
  can be dragged, and what is saved. Positions are shares of the board, so an
  arrangement holds on any screen.
- `cover_v1` on the device holds what has been moved. Like the album, it is not
  tied to an account and does not sync.
- In the app a sticker is held for a moment before it lifts, because the page
  scrolls under the same finger. On the web it lifts at once.

Badges are stickers from the same set (`art` in `src/lib/profile/badges.ts`),
printed in faint ink until they are earned (`printed.ts`, shared with the week
chart).

## Where the dailies surface

- `DailyChallengeBanner` (`src/components/game/DailyChallengeBanner.tsx`) —
  the `daily` row on Explore, both platforms.
- `TodayStrip` (`src/components/debate/TodayStrip.tsx`): today's three on the
  **Arena** tab, both platforms, fed by `useWeek`.

## History

Historical specs and plans (status lines in them may be stale):

- `docs/superpowers/plans/2026-06-21-desktop-daily-game.md` and
  `docs/superpowers/specs/2026-06-21-desktop-daily-game-design.md` — the puzzle.
- `docs/superpowers/plans/2026-07-11-matchup-takes-daily-debate.md` and
  `docs/superpowers/specs/2026-07-11-matchup-takes-daily-debate-design.md` —
  takes, the debate table, and its crons.
- `docs/superpowers/plans/2026-06-22-team-battles-phase1.md` and
  `docs/superpowers/specs/2026-06-22-team-battles-design.md` — team battles.
- `docs/superpowers/specs/2026-07-15-web-push-daily-design.md` — the daily
  push and the streak-at-risk audience.
