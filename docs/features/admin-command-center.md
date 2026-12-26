# Admin command center

> The operator console at `/admin/health`: how you get in, how the six lanes
> are organised, and the patterns (metric caching, alerts, run-log streaming)
> that every new admin surface must follow. Read this before adding an admin
> panel, a new lane, or anything that touches `src/components/admin/health/`.

## Mental model (read this first)

The command center is a **web-only, single-page cockpit** over the same
Supabase project the app reads. It is not a separate app: it's one expo-router
screen (`app/admin/health.web.tsx`, ~470 lines) that mounts a shell and six
lazily-queried lanes. Three consequences:

1. **Everything is a React Query** keyed so lanes share caches — switching
   lanes is instant because the overview already warmed the data.
2. **The client is never trusted.** The gate is optimistic UI only; every
   admin RPC re-verifies `is_admin` server-side (SECURITY DEFINER). A stale
   flag yields empty results and a redirect, never data.
3. **Heavy aggregates are precomputed.** Anything that scans the ~34k-hero
   catalog goes through the metric cache (below), not a live scan on render.

**Trap:** `app/admin/health.tsx` (native) is a 7-line `Redirect` stub to
`/explore`. It must exist — expo-router throws if a route has only a `.web`
half — but it is not the place to add anything.

## Getting in

Entry point is the **Admin section on `/settings`** (`app/settings.web.tsx`),
which renders only when `useCachedAdminFlag` says so. The gate has two tiers:

- `useIsAdmin` (`src/lib/query/heroDetailQueries.ts`) — the real check, a
  query on the profile's `is_admin` flag. Non-admins get bounced to
  `/explore`; unresolved gates show the `LogoLoader`.
- `readCachedAdminFlag` / `writeCachedAdminFlag`
  (`src/hooks/useCachedAdminFlag.ts`) — last-known state in localStorage
  (`mythique.is_admin`), so a **returning admin's data queries start
  immediately** instead of waiting on session-load → admin-check round trips,
  the settings entry renders on first paint, and **the console itself renders at
  once**. The real check still runs and still redirects a non-admin; what they
  could glimpse is an empty shell, because every RPC checks for itself. The
  `LogoLoader` is only for a browser that has never opened the console.

## The shell

`src/components/admin/health/CommandShell.tsx` draws three layouts: from 1100px a
sidebar that lists the lanes and, under the open one, its pages; from 760px a
narrow icon rail with the pages in a strip above the content; below that a bottom
tab bar with the same strip. Badges (catalog backlog, inbox count), the alert
stack and `NotificationBell` are in all three. A lane hands its pages to
`SubTabs`, which puts them where the layout wants them: `ShellSlots.ts` gives it
the sidebar, title and controls elements to draw into. **Every page needs a
`blurb`**, the one line under its title in the header. Tab state is **URL-persisted** via
`useUrlTabState` (`src/hooks/useUrlTabState.ts`): `?tab` selects the lane,
`?sub` the sub-tab, so a refresh restores where you were. Switching lanes
clears `?sub`; cross-lane deep jumps (`jumpTo`) land on a specific sub-tab —
e.g. Acquisition → "Build ad links" → Publish › Promote and back. Filters that a
jump sets live in the URL too: Coverage reads `?metric` and `?pub`.

**The header says what is loading.** `LoadStatus.tsx` watches the query cache and
`describeLoad.ts` (pure, tested) puts it in words: "Loading traffic and
members…", "Couldn't load traffic" with a retry, "Updating…", or "Updated
14:32" (the oldest figure on screen). A line under the header moves while
anything is in flight. **A new query key needs a name in `LABELS`** or it loads
without the header mentioning it; leave badge counts and pings out on purpose.

Only Overview locks to the window height: who is here (`LivePulse`), one figure
per lane (`VitalsCluster`), then what needs doing beside what has been happening. Every other lane scrolls, and its
panels are as tall as what is in them.

## The lanes

Six lanes, defined in `app/admin/health.web.tsx` and
`src/components/admin/health/format.ts` (`DomainKey`). Sub-tab components live
in `src/components/admin/health/domains/`.

| Lane (`?tab`) | Sub-tabs (`?sub`)                                           | Backing components                                                                                                                                                                                                                       |
| ------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `command`     | —                                                           | `CommandHome` — who is here, one figure per lane, needs attention, who the visitors were, live activity                                                                                                                                  |
| `catalog`     | coverage, distributions, hygiene, sources                   | `CatalogLane`, `SourcesDomain`, `IntegrityPanel`, `DuplicatesPanel`, `UniverseGapsPanel`                                                                                                                                                 |
| `pipelines`   | add, enrich, generate, signals, activity, runs, spend       | `PipelinesDomain`, `pipelines/EnrichTab`, `pipelines/GenerateTab`, `SignalsPanel`, `AddHeroesPanel`, `BuildBoard`, `RunHistory`, `CronList`, `SpendDomain`                                                                               |
| `inbox`       | reports, review, comicvine                                  | `InboxLane`, `ReportsDomain`, `ReviewDomain` (contribution review), `ComicvineReview`                                                                                                                                                    |
| `audience`    | traffic, visitors, activity, acquisition, community, errors | `AudienceLane`, `TrafficDomain`, `VisitorsDomain` (who/where/how/on-what + per-session drill-down), `ActivityHistoryDomain` (the full paged timeline), `AcquisitionDomain`, `CommunityDomain`, `ErrorsDomain` (the `client_errors` feed) |
| `publish`     | social, promote, insights, campaigns, debate, og            | `PublishLane`, `SocialDomain`, `PromotePanel`, `SocialInsightsDomain`, `CampaignsDomain`, `DebatePickerPanel`, `OgCardsDomain`                                                                                                           |

The old top-level tabs (Errors, Sources, Spend, OG cards, Reports…) were folded
into these lanes by the IA consolidation — don't add a seventh lane; find the
job it belongs to.

## Patterns every panel follows

- **Metric caching.** `catalog_health`, `enrichment_progress` and
  `get_source_coverage` count the whole `heroes` table, so they serve a saved
  row from `admin_metric_cache`, refilled by cron every six hours. They
  recompute live only if that row is over 13 hours old (two missed runs).
  - **They must be `SECURITY DEFINER`.** The cache table has RLS on and no
    policies, so an invoker function sees zero rows and silently recomputes on
    every call. Two of the three did exactly that for five months.
  - **The age limit must be longer than the cron interval.** It was 15 minutes
    against a six-hour cron, so the cache was refused about 96% of the time.
  - **Freshness is asked for, not computed on read.** `recountCatalog()`
    (`hooks.ts`) calls `admin_refresh_metrics`, which recounts and returns true,
    or returns false if someone did so moments ago. It runs 4s after the page
    opens if the totals are over an hour old, on the refresh button, after any
    action that changes the catalogue, and every 30s during a live run.
    Invalidating `['catalogHealth']` alone just reads the same saved row back.
- **Fetch counts for badges, lists for panels.** Anything mounted in
  `health.web.tsx` runs on every lane. The "needs a universe" badge used to
  download 300 heroes with full biographies (1.9 MB) to show a number; it is now
  a count, and Hygiene fetches the list when opened.
- **Look rows up, don't scan for them.** `admin_data_quality` and
  `find_duplicate_heroes` start from a few hundred indexed rows. As whole-table
  queries they took 13s and 45s against an 8s limit, so neither panel loaded.
- **Vitals ribbon.** `VitalsBar.tsx` — backlog + ETA, ComicVine API budget
  (colour-coded against the hourly cap), active run with a universal Stop that
  halts server drains _and_ the foreground `BuildBoard`, cron state. Shown on
  the pipelines lane. Its backlog and Overview's are the same number
  (`actionableBacklog`): heroes ComicVine or Wikidata has no entry for are not
  waiting for anything.
- **Alerts.** `buildAlerts` (`format.ts`) derives problems (API down, failed
  rows, open reports…) into the `AlertStack`; the same alerts publish to the
  global TopBar bell via `CommandAlertsContext` so mobile — which has no
  command band — still surfaces them. Cleared on unmount.
- A new report also emails whoever the `REPORT_ALERT_TO` function secret names
  (`report-alert`, on insert). With that or `BREVO_API_KEY` missing, no email goes
  out and the report is still filed.
- **Activity + run logs.** `useActivityLog` and `useRunLogStream`
  (`src/components/admin/health/hooks.ts`) — local action log with flash
  toasts, plus streaming of enrichment-run rows into it.
- **Activity history.** The overview's "Live activity" panel and Audience ›
  Activity both read `useActivityHistory` (`src/hooks/useActivityHistory.ts`),
  a cursor-paged `useInfiniteQuery` over the `admin_activity_feed` RPC
  (`src/lib/db/activityFeed.ts`): page views · favourites · votes ·
  contributions · enrichment runs in one newest-first timeline, 40 rows a page,
  keyset on `at`. The first page polls every 20s as the live tick; "Load older
  activity" appends in place. An error throws, so a timeout never reads as
  "quiet right now".
- **Audience enrichment.** `page_views` carries `country/region/city/timezone`
  (from `/api/geo`, which echoes Vercel's `x-vercel-ip-*` headers), `browser/os` (parsed client-side by `parseUserAgent` in
  `src/lib/visitorContext.ts`), `lang`, and `screen_w/h`. Geo is fetched once
  per browser and cached for a day; a slow first answer means the first row
  goes out without geo rather than delaying the write. Two admin RPCs read it
  (`src/lib/db/audience.ts`): `admin_audience_breakdown(p_days)` — countries,
  regions, cities, sources (first-touch UTM → referrer → direct), landings,
  referrers, devices, browsers, OS, languages, timezones, viewport buckets,
  hour-of-day and weekday — and `admin_audience_sessions(...)` — one row per
  browser session with the ordered page trail, filterable by country / device
  / browser / source and cursor-paged on `last_at`. In `VisitorsDomain` every
  breakdown row is a filter: tapping "Germany" narrows the sessions list to
  the people behind that bar. Rows recorded before the enrichment shipped show
  as `unknown`. "Avg minutes" is per _visit_ (a 30-minute gap starts a new
  one), not per browser id — a returning visitor's first→last view spans days.
  Migrations: `20260915141447` (schema + RPCs), `20260915144516` (union casts
  in the feed), `20260915144738` + `20260915144839` (per-visit minutes). The
  first three each shipped a bug the admin-context smoke test caught; run the
  RPC as an admin (`set_config('request.jwt.claims', …)`) after applying.
  `20261021203000` made the breakdown fit authenticated's **8s
  statement_timeout** (it had grown to ~18s after the 2026-09-15 crawl, so the
  tab never loaded): first-referrer and landing-page lookups are now one
  `DISTINCT ON` pass each instead of per-session correlated subqueries. Both
  audience RPCs also now **exclude `is_bot` rows** (flagged by
  `20260915152115`'s classifier); the breakdown reports the excluded count as
  `totals.botSessions`. A follow-up migration applies the same rule to
  `admin_traffic_overview` (every figure, including active-now and
  acquisition, which also drops sessions with no human views) and
  `admin_activity_feed`; the overview reports `bots.{views, sessions}` and
  Traffic's trend hint shows the count. Bot rows are only ever marked, never
  deleted — see "Bot traffic" below. Time new
  aggregates as the `authenticated` role with `statement_timeout = '8s'` —
  the CLI's default role has a 2-minute limit and hides this.
- **Bot traffic.** `page_views` rows are classified, never deleted. A BEFORE
  INSERT trigger stamps the request IP + user agent and flags declared bots,
  headless browsers and raw HTTP clients (`classify_user_agent`); the hourly
  `classify-bot-traffic` cron flags IPs that rotate sessions or request too
  fast; `purge-page-view-ips` clears IPs after 30 days. Every admin read path
  that counts page views filters `not is_bot`. Two gaps: a crawler only the
  hourly pass catches counts for up to an hour, and rows from before the
  2026-09-15 classifier have no user agent, so period-over-period deltas that
  reach back that far still include that crawl.
- **Who a visitor was.** A visitor is **not** an account: someone signed in counts
  once, a guest counts once per browser. `visitor_labels(p_since)` in the database
  puts each one in a group with a reason, and every audience figure reads it:
  - **People**: signed in, touched the page, or opened two or more pages.
  - **Can't tell**: one page and no sign of a person. Never counted as people.
  - **You**: the admin's own account, or a guest on the admin's connection that
    day (`note_own_sessions`, kept in `visitor_own_sessions` as session ids, since
    IPs are purged after 30 days).
  - **Bots and tests**: rows marked `is_bot`, including our own test tools and
    Claude's browser (`test-tool`).
  - "Touched" comes from `visitor_signals`: the first tap, key, wheel or finger
    drag sends one row holding the browser's random id and nothing else
    (`src/lib/visitorSignal.ts`). The table can be added to but not read by the site.
  - `domains/audience/who.ts` holds the words for groups and reasons. A new reason
    code in the database needs a line in `WHY`.
  - `who` and `groups` are null until the database has these functions; every
    panel then shows plain visitor counts and hides the group controls.
  - Visitors reads `?who` and shows only that group. It is not one of the page's
    filters: "Clear all" keeps it.
- **Readable colours on paper.** Small text on the cream cards uses `CC.muted`,
  and coloured text or icons go through `paperInk(tint)`. The plain palette
  (`COLORS.grey`, `yellow`, `green`…) is for fills there: as text it is about 2:1.
- **Visits that are never sent.** `isSomebody` (`src/lib/visitorContext.ts`) keeps local
  copies of the site, automated browsers and windows that are exactly square out of
  `page_views`. Local copies do not record errors either.
- **Audience atlas.** Visitors has `AudienceGlobe` — a three.js
  dot-matrix globe (`domains/audience/globeScene.ts`) where each land dot
  carries its country, so the countries breakdown colours land directly
  (log-scaled heat, spike per active country). Beacons pulse for sessions
  active in the last 5 minutes (an `['audienceLive']` sessions query polled
  every 30s). Hover shows a country's numbers; click (globe or list) sets the
  same `country` session filter as the Countries panel. The land field is
  generated, not hand-edited: `node scripts/admin/build-globe-dots.mjs`
  rewrites `globeDots.ts` from world-atlas 50m (~5.7k dots, 1.4° grid). On
  phones the globe stacks above the readout with fewer labels/rows.
- **Loading, empty and failed are three different things.** Each panel says which
  one it is in, so a page never shows a zero or "all clear" it hasn't earned.
  - Data functions behind a panel **throw on error**. `null` means "not an
    admin" and `[]` means there really are none. Returning `[]` or `0` on error
    is how a timeout used to read as "No reports" and "Nothing pending".
  - Panels draw their frame at once and wrap their contents in
    `<Loaded load={toLoad(query)} what="the run history" skeleton={…}>`
    (`ui/Loaded.tsx`): placeholder, then `LoadFailed` with a retry, then content.
    Pages that arrive in one request (Traffic, Community, Errors, Sources) use a
    whole-page skeleton from `skeletons/` instead.
  - Anything summarising several requests waits for all of them. Overview's
    "Needs attention" shows "Checking…" until its three answer, and says so if
    one failed.
- **Filters.** Use `PillGroup`; pass `busy` while the answer is on its way so
  every tap is acknowledged, and keep the old rows on screen, dimmed
  (`placeholderData: keepPreviousData`). Audience has **one** date range
  (`AudienceLane`), shared by Traffic, Visitors and Acquisition. Visitors'
  breakdown rows set filters for a list several screens below, so `FilterBar`
  floats over the page with the match count, a chip per filter and a jump to the
  list. "(none)" in the publisher breakdown means `publisher is null`
  (`NO_PUBLISHER`), never the text.
- **Mobile.** `usePullToRefresh` + `PullToRefreshIndicator` replace the
  desktop-only refresh button below 760px.

## The debate picker

`domains/DebatePickerPanel.tsx` (Publish › Debate) selects the daily matchup
debate, beside the next seven days (`getDebateSchedule`), where a day nobody has
set reads "Picked automatically". Writes go through the admin-gated `set_daily_debate` RPC via
`src/lib/db/dailyDebate.ts` — never insert into the table directly.

## Known gaps

- A crawler that opens two pages in a normal window, slowly, still counts as a
  person.

## History

Design docs under `docs/superpowers/` (historical; statuses may be stale):

- `docs/superpowers/specs/2026-06-14-mythique-command-center-design.md` — the original dashboard
- `docs/superpowers/specs/2026-06-14-command-center-engagement-domain-design.md` — community/engagement panels
- `docs/superpowers/specs/2026-06-17-command-center-traffic-domain-design.md` — traffic analytics
- `docs/superpowers/specs/2026-07-08-command-center-ia-consolidation-design.md` — the 11-tabs → 5-jobs consolidation. Marked "pre-implementation" but **it shipped**: the six-lane shell in the code is this spec realised.
- `docs/superpowers/specs/2026-07-11-matchup-takes-daily-debate-design.md` — the daily debate the picker serves
