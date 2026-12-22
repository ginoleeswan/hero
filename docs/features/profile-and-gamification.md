# Profile and gamification

> The as-shipped reference for the Profile tab and everything that makes an
> account worth having: favourites, taste, badges, fan tiers, contributions,
> reports, onboarding, presence, and the donation nudge. Read this before
> touching `app/(tabs)/profile.tsx` / `.web.tsx` or anything in
> `src/lib/profile/`. Note the relationship to
> `docs/profiles-and-contributions.md`: that file is the **original proposal**
> (now banner-marked as historical) — most of its Layer 1 (identity) and
> Layer 2 (stewardship) has since shipped, and this doc describes what
> actually exists.

## Mental model (read this first)

Almost everything on the profile is **derived, not stored**. Badges, fan tier,
the stat strip, and the taste profile are all pure functions over data the app
already collects (favourites, votes, contributions, account age). There is
exactly **one stored gamification flag**: `user_profiles.is_supporter`, set by
an admin from Ko-fi receipts via the `admin_set_supporter` RPC. Supporter is
recognition only — it unlocks a badge and suppresses ads/donation prompts,
never features. Everything else can be re-tuned by editing a pure function in
`src/lib/profile/` and its tests.

The second thing to internalise: the screen loads as **one snapshot**.
`src/hooks/useProfileData.ts` fires five sources in parallel and applies them
in a single render once _all_ have settled — applying each as it landed made
sections pop in one after another. **Trap:** gate any full-picture logic (fan
tier, milestone detection) on the `settled` flag, not `loading`; `loading`
flips false on the first snapshot but `settled` is the "every source resolved"
signal, so reading before it risks acting on a partial picture.

That snapshot is a **single React Query key** (`queryKeys.profileData(userId)`)
whose `queryFn` does the `Promise.allSettled` internally. Splitting the five
sources into five queries would be the obvious refactor and would reintroduce
exactly the layout stagger the snapshot exists to prevent — don't. Keeping one
key preserves the reveal while gaining caching, retry, request dedup and
offline pausing. A rejected source still degrades to its empty default, so one
dead endpoint can't blank the profile.

Two consequences of the move worth knowing:

- **`setFavourites` / `setTakes` write to the cache, not to local state.** They
  keep their `Dispatch<SetStateAction<…>>` shape so the views are unchanged, but
  an optimistic un-favourite now survives the screen unmounting — under the old
  `useState` version, switching tabs and back silently resurrected a hero the
  user had just removed.
- **`refetch` goes through `queryClient.refetchQueries`, not `query.refetch`.**
  The query object is a new reference every render, so a `refetch` closed over
  it would be too — and both views put it in a `useFocusEffect` dependency
  array, where an unstable identity means refetching on every render instead of
  every focus.

| Source        | Fetcher                                               | Backing                    |
| ------------- | ----------------------------------------------------- | -------------------------- |
| Favourites    | `getUserFavouriteHeroes` — `src/lib/db/favourites.ts` | `user_favourites`          |
| Battle record | `getBattleRecord` — `src/lib/db/matchupVotes.ts`      | `get_my_battle_record` RPC |
| Contributions | `getMyContributions` — `src/lib/db/contributions.ts`  | `get_my_contributions` RPC |
| Taste         | `getTasteProfile` — `src/lib/db/taste.ts`             | `get_my_taste_profile` RPC |
| Takes         | `getMyTakes` — `src/lib/db/takes.ts`                  | matchup takes              |

Signed-out users see the same page with less on it. Remember the app's split:
matchup votes are anon-friendly, but favourites, takes, contributions, and
profile edits require auth — check `useAuth().user` and route to
`/(auth)/login`.

## The page: a cover, then the paper

Both screens (`app/(tabs)/profile.tsx`, `.web.tsx`) are only what the page
scrolls in. What it knows and does is `src/hooks/useProfilePage.ts`; what it
shows is `src/components/profile/page/ProfilePage.tsx`, which is the same code
in the app, on a phone and on a desktop (`wide` from 900px).

| File                                        | What it is                                                          |
| ------------------------------------------- | ------------------------------------------------------------------- |
| `cover/ProfileCover.tsx`                    | the cover: stage, words, and the line-up along the bottom           |
| `cover/StarStage.tsx`                       | the layers — light, painting, your name, the cut-out in front of it |
| `cover/Bench.tsx`, `cover/StarPicker.tsx`   | who else it could be: one tap, or a search                          |
| `cover/CoverLines.tsx`                      | rank, numbers, who that is, sign-in                                 |
| `page/Characters.tsx`                       | favourites as comic panels (`galleryRows`), with Edit to remove     |
| `page/Offered.tsx`                          | twelve famous characters to save with one tap                       |
| `page/Taste.tsx`, `Badges.tsx`, `Takes.tsx` | the rest, each a `Section`                                          |

**The cover star.** Anybody can be on it. The pick is one id: on the device
under `cover_star_v1`, and for a signed-in user also in the account's
`user_metadata.cover_star` (`src/lib/db/coverStar.ts`). There is no table: only
its owner ever reads it, and it arrives with the session. Order: picked just
now, account, device, latest favourite, nobody. Somebody who picks while signed
out keeps the pick when they sign up. Picking does **not** save them as a
favourite; the cover offers that beside their name.

**Where they stand** is worked out in `src/lib/profile/star.ts` from the
measurements the fights already use (`faces.json`, `cutouts.json`). Heads are
one size. Traps:

- Ears, horns and hair are in front of the name, so how far up it they reach is
  the same for everybody (`BEHIND`). Raise it and names stop being readable.
- A name is woven through the head: letters that turn into another one without
  their lower part (y into v, E into F) are drawn again in front of it (`woven`).
  Both copies have to be laid out the same, so only the colour differs.
- A chin is never lost under the words below it. Everybody is shown from the top
  of their hair to `COLLAR`, 87% of the way down their painting, because every
  chin in every painting is above that. Do not use the eyes in `faces.json` for
  this: some are wrong, and those people lost their chins.
- The light (`cover/Halo.tsx`) is one oval in front of the face, and it is dark behind
  the head. Four in five were painted off that side, so there is a straight edge there.
  Faded over a light they looked like ghosts; in the dark it reads as shadow.
- The painting over the light is cut to an oval of its own. Fading it along its four
  sides instead leaves a straight edge beside the face, where its background stops.
- That shadow is curved, round the back of a head (`InShadow`), and tall, so the top
  of the head stays solid: the name is behind it and would show through.
- The middle of what you see of a head is under the middle of the name, on every
  screen (`NOSE`). They are not stood against the side they were painted off, even
  though that hides it: the name is centred, so it left one half of a phone empty.
- `radial-gradient` sizes are in px. Chrome refuses `max()` there, and the whole
  declaration is dropped without a word.
- A bright yellow light fades to olive on ink, so `tintOf` turns it to amber.

**Nothing on it moves with a finger.** With a mouse the layers drift apart as the
page scrolls. On a phone scrolling is not done where scripts run, so anything a
script moves arrives a frame late and shakes: there the page only scrolls.

**What you have added** (`page/Added.tsx`) says the same edit to many characters
once, over their portraits (`src/lib/profile/added.ts`): "The Muppets, Publisher of
31 characters". A rail on a phone, rows of six on a desktop.

**Nobody saved anything yet** is the usual case (17 of 29 accounts when this was
built), so it is designed for. The cover shows a different shape every couple of
seconds, and `Offered` stays for the whole visit once shown, so that saving
somebody does not move the others from under a thumb.

There is no cover photo upload any more: no account had ever used it. The
`cover_url` column is still there.

### Confirmations on web

`Alert.alert` is an empty function in react-native-web, so a confirmation built on
it silently does nothing. Web screens hold a `ConfirmRequest | null` in state and
render `src/components/ui/ConfirmSheet.tsx`; Profile uses it for removing the
photo, a favourite or a take, and Settings for deleting the account.
`__tests__/webAlert.test.ts` fails if a web-only file calls `Alert.alert`. Native
screens keep the system alert.

Removing a favourite is Edit, then a tap, or a long press on it. Profile uses
`ConfirmSheet` in the app as well.

## Taste

`get_my_taste_profile` (migration `20260617140000_taste_profile_rpc.sql`)
blends favourites at **3×** weight with view history at 1× into top
publishers, alignment split, and tag chips. The profile draws each
universe as wide as its share (`page/Taste.tsx`); `dominantAlignment()` in
`src/lib/db/taste.ts` names the leaning, and a universe is only named in the
sentence with more than half (`mainUniverse`). This is why favouriting matters
three times as much as browsing.

## Badges, fan tier, stat strip

`src/lib/profile/badges.ts` — `computeBadges()` returns eight badges, earned
first, locked ones carrying `progress` toward their target:

| Badge                             | Earned by                            |
| --------------------------------- | ------------------------------------ |
| Supporter                         | `is_supporter` (the one stored flag) |
| Day One                           | having an account                    |
| Veteran                           | 180 days tenure                      |
| Curator / Archivist               | 10 / 50 favourites                   |
| Oracle                            | 10 matchup votes                     |
| On Fire                           | 3-day voting streak                  |
| Loyalist ("Marvel Loyalist" etc.) | a top publisher + 5 favourites       |

`src/lib/profile/fanTier.ts` — `fanScore = saves + votes + contributions +
badges × 3`, mapped onto five tiers (Newcomer 0 / Fan 10 / Collector 40 /
Curator 100 / Legend 200); `tierProgress()` powers the "N points to Curator"
hint. `src/lib/profile/stats.ts` builds the at-a-glance strip (Saved,
Battles, Streak, Badges) — all-zero states render no strip at all.

## Onboarding

The `steps` of `useProfilePage` are the app's **entire onboarding**: save a
character, call a fight, add a photo, choose a name. Only the next one is shown
(`NextStep`), with how many are done, and nothing once all four are. Saving a
character is not shown there while `Offered` is on the page asking for the same.

## Favourites

Plain CRUD in `src/lib/db/favourites.ts` on `user_favourites` — no RPC layer.
Consumers: the profile grid, Explore's "Your Favourites" rail (React Query key
`exploreKeys.favourites`, invalidated by the character page's toggle), and the
taste profile at 3× weight. **Discrepancy to know:** the animated burst
`src/components/HeartButton.tsx` (from the 2026-04-04 spec) is currently
imported nowhere — the character page's heart is a plain Ionicons toggle with
haptics. Revive it or delete it, but don't assume it's live.

## Contributions and reports

Both systems are RPC-only writes (SECURITY DEFINER), admin-vetted, with no
auto-approve. The editable-field allow-list (`EDITABLE_FIELDS` in
`src/lib/db/contributions.ts`) is shared with the server's
`_contrib_field_type` — keep them in sync.

| Concern       | Tables                               | RPCs                                                                                                                |
| ------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Contributions | `contributions`, `contributor_stats` | `submit_contribution`, `get_my_contributions`, `admin_review_queue`, `admin_review_contribution`, `admin_edit_hero` |
| Reports       | `reports`                            | `submit_report` (sole insert path)                                                                                  |

Reports have three entry contexts — `page`, `image`, `take` — each with its
own reason list (`REPORT_REASONS` in `src/lib/db/reports.ts`, mirrored by a
check constraint in `20260701120000_reports_backbone.sql`). Reward copy after
a submission is `rewardLine()` in `src/lib/contribute/reward.ts` — the reward
is deferred (review pending), so it celebrates the act and the tally, never a
live change. The profile lists your contributions with status via
`ContributionsList`; takes via `page/Takes.tsx` (both under `src/components/profile/`).

## Media, sharing, nudges, presence

- **Avatar / cover** — `useProfile` (`src/hooks/useProfile.ts`) uploads to the
  `user-media` storage bucket (`src/lib/db/profiles.ts`), with optimistic
  swap-and-rollback. Google sign-in autofills name/avatar from
  `user_metadata` in `src/hooks/useAuth.ts` — but never overwrites an avatar
  the user uploaded themselves.
- **Share** — `useUniverseShareImage` renders `ShareableUniverseCard`
  off-screen and snapshots it to a PNG for the OS/browser share sheet.
- **Donation nudge** — `useDonationNudge` + pure logic in
  `src/lib/support/donationPrompt.ts`: peak-moment only (post-share, or a
  `detectMilestone` hit), 30 days between shows, 90-day backoff after an
  action, suppressed entirely for supporters. `SponsorSlot` is likewise
  supporter-suppressed.
- **Presence** — `usePresenceHeartbeat` (mounted in both root layouts) calls
  the `touch_last_seen()` RPC every 60 s while foregrounded; fire-and-forget,
  no-op for anon. It exists solely to feed the admin Community domain
  (`src/components/admin/health/domains/CommunityDomain.tsx`).

## History

The founding document is `docs/profiles-and-contributions.md` (root `docs/`,
banner-marked historical). Related specs under `docs/superpowers/` (historical;
status lines may be stale):

- `docs/superpowers/specs/2026-04-04-profile-redesign.md`
- `docs/superpowers/specs/2026-04-04-heart-animation-design.md`
- `docs/superpowers/specs/2026-04-11-google-signin-design.md`
- `docs/superpowers/specs/2026-04-11-profile-photos-design.md`
- `docs/superpowers/specs/2026-07-05-profile-reorganize-elevate-design.md`
- `docs/superpowers/specs/2026-07-01-hero-reporting-and-moderation-design.md`
- `docs/superpowers/specs/2026-07-11-matchup-takes-daily-debate-design.md`
- `docs/superpowers/specs/2026-04-21-donation-row-design.md` and `2026-07-06-donation-surfacing-design.md`
- `docs/superpowers/specs/2026-07-16-monetization-options.md`
- `docs/superpowers/specs/2026-08-15-tablet-adaptation-design.md` — Profile
  through `PageColumn`.
