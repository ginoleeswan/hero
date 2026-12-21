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
in a single render once *all* have settled — applying each as it landed made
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

| Source | Fetcher | Backing |
| --- | --- | --- |
| Favourites | `getUserFavouriteHeroes` — `src/lib/db/favourites.ts` | `user_favourites` |
| Battle record | `getBattleRecord` — `src/lib/db/matchupVotes.ts` | `get_my_battle_record` RPC |
| Contributions | `getMyContributions` — `src/lib/db/contributions.ts` | `get_my_contributions` RPC |
| Taste | `getTasteProfile` — `src/lib/db/taste.ts` | `get_my_taste_profile` RPC |
| Takes | `getMyTakes` — `src/lib/db/takes.ts` | matchup takes |

Signed-out users get `GuestProfileScreen` (defined inside
`app/(tabs)/profile.tsx`). Remember the app's split: matchup votes are
anon-friendly, but favourites, takes, contributions, and profile edits require
auth — check `useAuth().user` and route to `/(auth)/login`.

## Web file map

The web route (`app/(tabs)/profile.web.tsx`) is a composition layer. It calls
`useAuth`, `useProfile` and `useProfileData`, derives the page's values (taste
lines, badges, fan tier, stats, onboarding steps), owns every piece of UI state
and the modals, and assembles one `ProfilePageModel`
(`src/components/web/profile/types.ts`) that the sections receive as props. Each
section declares the slice it reads with `Pick<ProfilePageModel, …>`. There is
no context. Signed-out visitors get `GuestProfile` instead, after every hook has
run.

Everything lives in `src/components/web/profile/`, scroll order:

| File | What it renders |
| --- | --- |
| `ProfileCover.tsx` | `MobileCover` / `DesktopCover`, plus the read-only guest covers |
| `MobileSheet.tsx` | composes everything below the mobile cover, in order |
| `DesktopColumns.tsx` | composes the sticky sidebar and the main column |
| `MobileIdentity.tsx`, `DesktopIdentity.tsx` | avatar, upload error, name, stats, share button |
| `FanTier.tsx` | `TierPill`, `TierProgress` — shared by both layouts |
| `YourUniverse.tsx` | `MobileUniverse` / `DesktopUniverse` — the taste section |
| `Collection.tsx` | `MobileCollection` / `DesktopCollection` — favourites grid, empty state, skeletons |
| `BadgeWall.tsx` | `MobileBadges` / `DesktopBadges` |
| `AccountCards.tsx` | Settings and Ko-fi rows, disclaimer; the mobile Ko-fi row also serves the guest page |
| `GuestProfile.tsx` | the signed-out page, both layouts |
| `pageStyles.tsx` | styles used by more than one file: `root`, `scroll`, `shellGutter`, `contentOuter` |

Each file owns the `StyleSheet` for the JSX it renders. Mobile and desktop
versions of a section sit side by side and stay separate where their sizes or
hover states differ; only blocks identical in markup and styles are shared.

### Confirmations on web

`Alert.alert` is an empty function in react-native-web, so a confirmation built on
it silently does nothing. Web screens hold a `ConfirmRequest | null` in state and
render `src/components/ui/ConfirmSheet.tsx`; Profile uses it for removing the
photo, cover, a favourite or a take, and Settings for deleting the account.
`__tests__/webAlert.test.ts` fails if a web-only file calls `Alert.alert`. Native
screens keep the system alert.

Removing a favourite is a long press on its card. The handler belongs on
`WebHeroCard` itself: the card claims the touch, so a wrapper never sees it.

## Tablets: the content column is capped

Both `app/(tabs)/profile.tsx` and `app/(tabs)/profile.web.tsx` wrap the
scrolling content — signed-in and `GuestProfileScreen` alike — in
`PageColumn` (`src/components/ui/PageColumn.tsx`). Below its 900pt cap it's a
no-op by construction, so phones are unchanged; above it, rows and buttons
stop stretching edge to edge on a landscape iPad. The cover image and any
full-bleed chrome stay outside the column. See
`docs/features/platform-and-motion.md` for the general rule this follows.

## Taste — "Your Universe"

`get_my_taste_profile` (migration `20260617140000_taste_profile_rpc.sql`)
blends favourites at **3×** weight with view history at 1× into top
publishers, alignment split, and tag chips. The profile renders it as the
"Your Universe" section via `TasteMixBar`
(`src/components/profile/TasteMixBar.tsx`); `dominantAlignment()` in
`src/lib/db/taste.ts` names the leaning. This is why favouriting matters
three times as much as browsing.

## Badges, fan tier, stat strip

`src/lib/profile/badges.ts` — `computeBadges()` returns eight badges, earned
first, locked ones carrying `progress` toward their target:

| Badge | Earned by |
| --- | --- |
| Supporter | `is_supporter` (the one stored flag) |
| Day One | having an account |
| Veteran | 180 days tenure |
| Curator / Archivist | 10 / 50 favourites |
| Oracle | 10 matchup votes |
| On Fire | 3-day voting streak |
| Loyalist ("Marvel Loyalist" etc.) | a top publisher + 5 favourites |

`src/lib/profile/fanTier.ts` — `fanScore = saves + votes + contributions +
badges × 3`, mapped onto five tiers (Newcomer 0 / Fan 10 / Collector 40 /
Curator 100 / Legend 200); `tierProgress()` powers the "N points to Curator"
hint. `src/lib/profile/stats.ts` builds the at-a-glance strip (Saved,
Battles, Streak, Badges) — all-zero states render no strip at all.

## Onboarding

`GettingStartedCard` (`src/components/ui/GettingStartedCard.tsx`) is the
app's **entire onboarding**: a four-step checklist (save a character, call a
daily battle, add a profile photo, set a display name) shown to signed-in
users and rendered as nothing once complete. Steps are wired in the profile
views.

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

| Concern | Tables | RPCs |
| --- | --- | --- |
| Contributions | `contributions`, `contributor_stats` | `submit_contribution`, `get_my_contributions`, `admin_review_queue`, `admin_review_contribution`, `admin_edit_hero` |
| Reports | `reports` | `submit_report` (sole insert path) |

Reports have three entry contexts — `page`, `image`, `take` — each with its
own reason list (`REPORT_REASONS` in `src/lib/db/reports.ts`, mirrored by a
check constraint in `20260701120000_reports_backbone.sql`). Reward copy after
a submission is `rewardLine()` in `src/lib/contribute/reward.ts` — the reward
is deferred (review pending), so it celebrates the act and the tally, never a
live change. The profile lists your contributions with status via
`ContributionsList`; takes via `MyTakes` (both `src/components/profile/`).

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
