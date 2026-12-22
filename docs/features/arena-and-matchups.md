# Arena and matchups

> The live reference for everything "who would win?": matchup voting, takes,
> the daily debate, team battles, the battle builder, and the Versus hub. Read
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
`api/share-meta.ts`, `api/bot-page.ts`, and `scripts/social/lib.mjs`;
`api/og/index.tsx` and `api/battle.ts` are already on v2. If you migrate the v1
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

| Piece        | Where                                                                                                              | The rule                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Post/replace | `post_take` RPC via `src/lib/db/takes.ts`                                                                          | auth-only, 3–280 chars, **one take per user per pair** (re-post replaces and resets agreements), 20/day rate limit |
| Agree        | `toggle_take_agreement(take_id, voter_key)` + `take_agreements`                                                    | anon-capable — uid wins over voter key; recounts `agree_count`                                                     |
| Order        | `getTakes`                                                                                                         | `agree_count` desc, then newest                                                                                    |
| Moderation   | `set_take_status` (`20260712150000_take_moderation.sql`) + `reports` with `target_type='take'`                     | admin hide/remove lever                                                                                            |
| UI           | `src/components/takes/TakesSection.tsx`, `src/components/profile/MyTakes.tsx`, hook `src/hooks/useMatchupTakes.ts` | agree is optimistic `setQueryData`; agreed-state is session-only, the server owns the real toggle                  |

`matchup_takes.user_id` references `auth.users`, not `user_profiles`, so
PostgREST can't embed display names — `getTakes` does a second `in()` query.

**Blocking is a filter inside the takes SELECT policy, not a client concern.**
`matchup_takes`' RLS gained `AND NOT EXISTS (… blocked_users …)`
(`20260814120000_blocked_users.sql`) so a blocker never gets a blocked user's
take back from Postgres, on any read path. That matters because takes are read
straight from the table over PostgREST by seven different modules
(`TakesSection`, `MyTakes`, `useMatchupTakes`, `useProfileData`,
`useVersusHub`, `useNotificationInbox`, `LandingPage.dom`) and there is no read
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

| Piece                                     | What it does                                                                                             |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `src/lib/clash/squads.json`               | 32 squads of five, 42 pairings in running order, and each fighter's stats, tint and sticker shape        |
| `src/lib/clash/clash.ts`                  | The rules, all pure: today's pairing, `planClash` (tests and order of opponents), `lineups`, the score   |
| `src/lib/clash/clashLayout.ts`            | One function that places everything for a window size; its test checks ten sizes for overlap and balance |
| `src/components/clash/FighterSticker.tsx` | One element per fighter for the whole battle, moved by CSS transitions. Nobody is ever unmounted         |
| `src/lib/clash/draft.ts`                  | Turns two rosters from the builder into squads                                                           |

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
`tint` is the painting's background, darkened; `ar` is the sticker's width over
height. Each needs a sticker at `game-stickers/hero/<id>`
(`docs/features/dailies-and-streaks.md` says how those are made). `skip` names a
stat whose stored numbers would crown the wrong member. Then add its pairings to
`pairs` and run `yarn test __tests__/lib/clash`, which fails if one cannot be won.

Drafted battles (`/versus/team/draft?a=&b=`, `DraftClash`) are the same game
with rosters from the builder. They are reload-safe and shareable because the
ids live in the URL. Sides can be uneven: a short side goes round again, and
with three or fewer on each side the battle is three rounds. Anybody without a
die-cut sticker is shown as a framed picture. Only today's battle is saved and
counts towards the streak.

`cast_team_battle_vote`, `get_team_battle_tally`, `team_battle_votes`,
`get_team_roster`, `get_team_synergy` and `team_verdicts` are still in the
database from the version this replaced. No client calls them.

The builder itself is `/compare/pick` — `useBattleBuilder` over the pure
reducer helpers in `src/lib/battleBuilderState.ts` (`MAX_SIDE = 5`, N-vs-N,
sides need not match). It surfaces the active captain's teammates as
suggestions, and the 32 squads above as one-tap line-ups (`PresetRail`).

**`OpponentCard`'s scrim is a gradient on both platforms.** It exists to darken
a strip behind the hero's name; on web it always was a bottom-to-top gradient,
but the native branch of a `Platform.select` fell back to a flat
`rgba(20,30,34,0.34)` over the whole card — every portrait dimmed by a third,
face included, on screens whose job is picking a fighter by looking at them.
Both platforms now render the same `expo-linear-gradient` stops.

On native the screen is a **draft board**: a pinned tray (both sides as slot
rows, the armed side tinted with a "+" in its next open slot) above a dominant
catalogue grid. Four rules hold it together, each earned by the design it
replaced: the catalogue starts above the fold (no wall of "?" placeholders);
the tray never scrolls away (adding must visibly change the roster); picked
heroes stay in the grid marked `added` instead of being filtered out (no
reflow under your finger — and tapping an added card removes it); and the CTA
guides rather than scolds (a contextual next-step hint until the battle is
valid, then the Fight button). On paper the "→ Side A/B" destination cue is a
solid faction-tint pill with ink text — raw orange/blue _text_ on paper fails
contrast (see the design-system matrix). Its opponent grid renders at most `GRID_CAP` (120) cards, and **`onEndReached`
is capped to match**. A render cap without a matching pagination cap means the
list keeps fetching pages whose rows the `.slice()` immediately discards —
requests on the user's data for cards that can never appear. Any cap on what a
paginated list renders needs the same cap on what it fetches. The web
guided flow is `DuelStepper` / `MobileDuel` / `DuelDock` in
`src/components/versus/`. The 1-v-1 opponent picker is
`/compare/[hero]/pick` (`usePickOpponents`): rails of sworn rivals,
allies/teammates ("friendly fire"), family, and power-peers.

## The arena page and the hub

`/compare/[hero]/[opponent]` renders from `useCompareMatchup` — both heroes'
stats, the six-stat comparison (`src/lib/compare.ts`), and the AI verdict. The
verdict is cached in the `verdicts` table, written **only** by the
`generate-verdict` edge function; the client reads with `staleTime: Infinity`,
so a pair generates once, ever. Around it: `CommunityVotes` (the crowd split),
`TakesSection`, and a shareable poster via `src/hooks/useMatchupShareImage.tsx`.

The Versus hub (`app/(tabs)/versus.tsx` / `.web.tsx`) is fed by
`useVersusHub`: today's showdown plus its editorial hook line, the frozen
yesterday strip, curated rivalries (`get_top_rivalries`), the "Public Enemies"
villain board (`get_most_feared`, component `HallOfInfamy`), a fame-ranked
iconic pool for "Surprise me", and the featured team battle. Every query
degrades to a hidden section, never a broken hub. `useDiscoveryRows` derives
the discovery feed (dream matches, goliath fights, team matchups) client-side
from data the hub already fetched — no extra requests.

### The native hub is three acts, grouped by intent

Three people open this tab: the one keeping a **streak**, the one who wants a
**specific fight**, and the one who wants to be **handed** one. `versus.tsx`
answers those three in that order, and nothing appears twice.

1. **Today.** `ShowdownCards` (vote → reveal in place, via `useMatchupVote`),
   then `TodaysLedger`.
2. **Make a fight.** `MakeAFight` — a one-v-one / team toggle over two empty
   slots, then "Surprise me", then the rivalries rail.
3. **Fight a villain.** `HallOfInfamy`.

**It used to show two of the three dailies twice.** The chip card's _Daily
Debate_ called `openArena(matchup.heroA, matchup.heroB)` — the same destination
as the showdown directly above it — and its _Team Battle_ chip pushed the same
route as the featured card directly below it. Nobody needs a third way to reach
today's debate. Grouping by intent removed both duplicates and two whole
sections (the featured team-battle card, the standalone rivalries deck),
because their content moved to where the intent already lived.

**`TodaysLedger` is one row of three tiles.** As three full-width lines it spent
~165pt on three booleans and pushed "Make a fight" — the act this tab exists for
— most of a screen down. Side by side it reads as one glance ("two open, one
settled") rather than three sequential reads, and costs about 90pt less. The
per-line notes are the deliberate cost: a ~125pt tile cannot carry "Sinister Six
vs Young Avengers" legibly, and padding it out to fit would give back the space
the change exists to save. They survive in the accessibility label.

**`TodaysLedger` is state, not navigation.** Each daily is a line with its own
subject and an Open/Settled marker, plus the streak. The debate line records
what _you_ did rather than repeating a pairing shown a few hundred points above
it — an echo is not information.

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

**`MakeAFight` looks like the thing it makes.** Two empty slots canted at the
showdown's angle with the same VS medallion between them, so it reads as an
invitation rather than a control; the toggle swaps them for two squads, which
says without a word that one-v-one and team battle are siblings. Everything
that starts a fight lives in this one act, ordered by how much say you want:
build it, take one that's ready, or let the app choose. Those were three
separate sections serving a single intent — four, once the leftover "Build your
own" / "Surprise me" pair was removed from act one, which had survived the
restructure and shipped both actions twice on one screen.

**Both toggle modes open `/compare/pick`.** `/versus/team/draft` is the _result_
screen for a drafted clash and needs two rosters in its query string, so the
team-battle slots briefly pushed it bare and landed on an error page. The builder is already the same screen for both scales — each side
holds up to `MAX_SIDE`, and `resolveBattleRoute` sends a one-a-side result to
`/compare/[hero]/[opponent]` and anything larger to the team draft. Team mode
passes `?mode=team`, which only changes what the screen _says_ (its title, and a
hint naming the squad size instead of a single fighter); arriving from "Team
battle" to copy about picking two fighters would be the screen contradicting the
button that opened it.

**The rail is spread, not just ranked.** `get_top_rivalries` orders by the two
fighters' summed fame — a fine ranking and a poor sequence, because the single
most famous character appears in many of the top pairs and leads three or four
cards in a row, making twelve curated rivalries read as one hero versus a queue.
`spreadRivalries` (`src/lib/versus.ts`) greedily emits the highest-ranked pair
that shares no fighter with the card just emitted, falling back when every
candidate shares one. It is lossless — a rail of nothing but Batman rivalries
cannot be spread, and dropping cards to fake it would make the count beside the
rail a lie.

**Today's split needs a crowd before it is a split, on every surface.**
`crowdSplit` (`src/lib/home/matchupVote.ts`) is the single place the floor is
applied — FOUR surfaces drew this bar with their own copy of `tally.total > 0`
(the native and web daily-matchup cards, the web showdown stage, the native
showdown), so fixing one of them fixed exactly one of them. Route every crowd
bar through it. Below `CROWD_FLOOR` (10) votes the bar shows the pair's
all-time record. Below it the
bar shows the pair's all-time record, labelled as such, with the day's call count
underneath — one vote is usually your own, and reflecting it back as a full-width
100% bar is a verdict the app has no business claiming.

**One link into the arena, and it appears with the reveal.** The showdown block
used to carry "See full breakdown →" with the takes link directly beneath it —
two gold chevroned links, stacked, going to the same screen. It is now a single
chip inside `ShowdownCards`, rendered only once you have voted: a permanent line
inviting you to "add the first take" on a fight you had not called was the wrong
order, and it was one of three centred sentences competing for the same axis
under the cards. The ledger's Debate tile still reaches the arena before a vote.

**A tie is a tie, on both platforms.** `frozenResult`
(`src/lib/home/matchupVote.ts`) owns the rule, because the native and web
`YesterdayStrip`s each had their own `finalVotesA >= finalVotesB` and each
crowned whichever side sorted first — "Team Hulk won 50/50", a contradiction in
five words, on the outcome most likely to be read twice.

**The rivalries rail is spread on both platforms** — `versus.web.tsx` runs the
same `spreadRivalries` as the native hub.

**Yesterday is a ticket, not a sentence.** The split is drawn as a bar in the
fighters' accents with the loser's side faded, the winner is the only name
present, and "you called it" is a marker rather than a clause — left-aligned,
because a record reads from the left and the centred prose was competing with
the CTA above it.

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

`RivalriesRail` takes `headless` so a section that supplies its own label does
not get a second heading. The rail still brings its own inset and must sit
**outside** any padded wrapper — see the horizontal-rail rule in CLAUDE.md.

The takes link never opens with a zero: `0 takes — join the debate` advertises
that nobody bothered, so with none yet it reads _Be first to call it_.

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
(the showdown's `HoloCard`, the rivalry rail's split portraits) is portrait for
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
