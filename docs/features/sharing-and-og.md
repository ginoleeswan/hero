# Sharing and the crawler surface

> How a Mythique moment leaves the app: the in-app share posters, the emoji
> grid for the daily game, and the Vercel `api/` layer that makes pasted links
> unfurl for social crawlers and read cleanly for AI/search bots. Read this
> before touching anything in `api/`, `vercel.json`, or a share button — the
> crawler half has already broken silently in production once.

## Mental model

Sharing is two entirely separate systems that happen to produce similar-looking
cards:

1. **In-app shares** are client-side snapshots. A hidden RN view is rendered
   off-screen, captured to a PNG with react-native-view-shot, and handed to the
   OS/browser share sheet. They run inside the app bundle, are covered by the
   normal build, and fail loudly.
2. **The crawler surface** is server-side, in `api/` at the repo root — Vercel
   serverless functions that only crawlers ever see, routed there by user-agent
   rewrites in `vercel.json`. It is **not** part of the Expo build, has its own
   module system, and fails invisibly (a human browsing mythique.app never
   exercises it).

When a link unfurl looks wrong, start at system 2; when the "Share image"
button misbehaves, start at system 1. They share brand tokens
(`src/constants/colors.ts`, `brandMark.ts`, `cardTexture.ts`) but no runtime.

## In-app share images

| Artefact                       | Hook / lib                                                                              | Card component                                     |
| ------------------------------ | --------------------------------------------------------------------------------------- | -------------------------------------------------- |
| VS poster (matchup)            | `src/hooks/useMatchupShareImage.tsx` → `src/lib/shareMatchupImage[.web].ts`             | `src/components/compare/ShareableMatchupCard.tsx`  |
| "My Universe" poster (profile) | `src/hooks/useUniverseShareImage.tsx` → `src/lib/shareUniverseImage[.web].ts`           | `src/components/profile/ShareableUniverseCard.tsx` |
| Daily-game emoji grid          | `buildShareGrid` in `src/lib/game/shareGrid.ts`, wired by `src/hooks/useDailyPacket.ts` | (text only — Wordle-style spoiler-free row)        |

Two decisions worth keeping: the VS poster's split uses the **stat scorecard**
(`winsA`/`winsB`), not the live crowd tally — a freshly shared matchup has ~1
vote and "100% · 1 fan voted" makes a poor poster. And on web the poster is
**drawn from data**, not DOM-snapshotted (the snapshot path renders blank);
native snapshots the rendered card via the ref. Share copy AND share links are
pure string logic in `src/lib/share.ts`, shared with the bot-facing meta.

### Every share carries a link

This is a rule now because it was not one, and almost nothing obeyed it. The
character page — the flagship, and the most-shared surface in the app — sent
`Check out <name> on Hero`: no URL, so the character card `api/og` already
rendered had nothing to unfurl from, and "Hero" is the repo slug rather than the
product. The arena's text fallback and the daily game's emoji grid were linkless
too; the grid is a Wordle format whose entire growth loop IS the third line.

So: **`shareLink.*` for the URL, a `*ShareLine` for the copy, `nativeShare()` to
compose the payload.** That last one matters — iOS takes `message` and `url` as
two activity items (Messages renders the sentence and unfurls the link), while
Android has no `url` field at all and silently drops it, which is half of why
these shares were empty. `ShareHeaderButton` wraps the whole pattern for the
house/event/title headers so there is one call site, not three.

## The crawler surface (`api/`)

`vercel.json` rewrites by user-agent: **social link-preview crawlers**
(Facebook, Twitter, WhatsApp, Slack, Discord, Telegram…) on `/character/:id`,
`/social-web/:id`, `/house/:slug`, `/event/:slug`, `/title/:id` and
`/compare/:a/:b` go to `api/share-meta.ts`; **AI and
search bots** (Googlebot, Bingbot, PerplexityBot…) on
character/title/team/compare/category/universe/franchise/house/event routes go to
`api/bot-page.ts`. Everyone else falls through to the SPA shell.

| Function            | Runtime  | Does                                                                                                                                                                                                                                         |
| ------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `api/share-meta.ts` | Node     | Page-specific OG tags (character / universe / vs / debate / house / event / title, with live tally via `get_matchup_tally`); humans get a meta-refresh to the real page                                                                      |
| `api/bot-page.ts`   | Node     | Server-rendered HTML for AI/search bots (`api/_lib/botPage.ts`)                                                                                                                                                                              |
| `api/og/index.tsx`  | **Edge** | 1200×630 `@vercel/og` card renderer: character, VS, universe poster, daily-debate, house, event, title, brand card; any failure redirects to static `public/og.png`                                                                          |
| `api/battle.ts`     | Node     | `/battle/:a/:b` — instant-paint ad-landing vote page (`api/_lib/battlePage.ts`): portraits, live tally via anon `get_matchup_tally_v2`, vote buttons, CTA into `/compare` with UTM tags passed through; any failure 302s to the compare page |
| `api/health.ts`     | Node     | Zero-import liveness probe (asserted by `yarn smoke`) — see its header comment for why it exists                                                                                                                                             |

**Not every bot gets a function.** In Nov 2026 a crawl burst (Nov 16–19, no
matching bump in Vercel Analytics, so not people) used 8h 24m of Fluid Active
CPU against the Hobby 4h limit, all of it `mythique`, and paused the whole team
until Dec 20. Scrapers and training crawlers that send nothing back (Bytespider,
Amazonbot, CCBot, Meta-ExternalAgent, PetalBot, Diffbot, SeznamBot, YouBot, and
the AI training crawlers GPTBot, ClaudeBot and anthropic-ai; the AI _search_ bots
OAI-SearchBot, ChatGPT-User, PerplexityBot, Perplexity-User and Claude-User stay) are
therefore **absent from the `vercel.json` bot-page regexes** — they fall through
to the static SPA shell, which costs no function time — and are also
`Disallow`ed in the generated `robots.txt`, which carries `Crawl-delay: 10` for
everyone else. The rewrite is what actually stops the cost (Bytespider ignores
robots.txt). Before adding a UA back to those regexes, ask what it sends in
return.

**A bot page says what the page says, and leads with what is ours.** The character page used to
hand search engines up to 4,000 characters of ComicVine's article, which people only see at
`/biography`: to Google that is a copy of a much bigger site. It now gives our summary (or one
paragraph), then the things nobody else has in one place: trivia, what each power does, enemies,
allies, the family and its tree, films, matchups. `metaDescription` is built from those by name, so
no two read the same. Relations ask for the character's own universe, as the page does. A new
section on the character page is worth a line here too (`fetchExtras` in `api/bot-page.ts`).

**Search engines are told real votes only.** `get_matchup_tally` adds `matchup_vote_seeds`, a
made-up starting score, and the versus page reports its number as people taking part
(`InteractionCounter`). So `bot-page` reads `get_matchup_tally_v2`, and leads with the verdict and
the power stats until a fight has 20 votes. `share-meta` still reads the seeded one.

**The sitemap lists what is worth finding, not everything.** `scripts/sitemap/worthFinding.cjs`
keeps somebody with a painting, stats, some fame, twenty comics, or enough to read: about 19,500 of
50,000. Titles need an overview and teams three members. The rest keep their pages and are still
reached by links; to list more, give them something to say.

**Bot pages never point `og:image` at `api/og`.** Search crawlers fetch
`og:image`, so a bot page whose image was `/api/og?hero=…` cost two function
runs per crawled URL — the cheap HTML one and the far heavier satori/resvg
render — across ~34k characters and every crawlable matchup pair. Search engines
don't show social cards, so `buildCharacterBotPage` and `buildVsBotPage` use the
hero's portrait (falling back to `public/og.png`), and `__tests__/api/botPage.test.ts`
asserts no bot page contains `/api/og`. Generated cards stay where they're seen:
`share-meta`, which only social link-preview crawlers reach.

**Each route is served its own pre-rendered HTML.** The static export writes
one file per route, and a template per dynamic route (`character/[id].html`).
`vercel.json` serves them by clean URL (`cleanUrls`, `trailingSlash: false`),
then rewrites each dynamic route to its template (`/character/:id` →
`/character/[id]`), and has **no catch-all**: an unknown URL gets `404.html` with
a real 404 status. Vercel checks files before rewrites, and evaluates rewrites in
order, so the crawler rules above still win for bots, and a fixed segment must
precede a parameter in the same place (`/compare/:hero/pick` before
`/compare/:hero/:opponent`). `__tests__/vercelRouting.test.ts` derives the
dynamic routes from `app/` and fails if one has no rewrite — **a new dynamic
screen needs one, or it 404s on a hard load.**

Why it matters: each file preloads its own route chunk, so a page's code
downloads with the HTML instead of a round trip later. The bodies are empty
either way (the root layout draws nothing until fonts load), so this changes
nothing a crawler reads and cannot cause a hydration mismatch.
`scripts/web/finalize-export.mjs` runs after the export: it writes `404.html`
from `+not-found.html`, and removes the empty `<title data-rh="true"></title>`
that expo-router's static renderer emits ahead of the default title — a
document's title is its first `<title>`, so every page used to ship with an
empty one until JavaScript ran.

**The shell carries no canonical or `og:url`.** Every page's HTML starts from
`app/+html.tsx`, so whatever it hardcodes is claimed by every route. It used to
say `canonical: /`, which told search engines that `/search`, `/versus`,
`/event/…` and `/house/…` were all duplicates of the homepage. Per-route
canonicals come from `<SeoHead>`; a route without one is self-canonical by
default.

Every web page has a `<SeoHead>` and one main heading. A screen shared with the app uses
`<PageHead>`, which is nothing on native, and a page that shows a logo instead of words
uses `<PageHeading>`, which only screen readers and search engines get.

**Hashed static files are `immutable`.** `/_expo/static/*` and `/assets/*`
carry content hashes in their filenames, so `vercel.json` serves them with
`max-age=31536000, immutable`. Vercel's default (`max-age=0, must-revalidate`)
made every visit, human or rendering crawler, re-check the multi-MB entry bundle.
Never add that header to an unhashed path (`/sw.js`, `/og.png`, `/index.html`).

The OG renderer must stay on the Edge runtime: standalone `@vercel/og`
functions need Edge for the satori/resvg WASM to bundle, and fonts load via URL
imports because Edge has no `node:fs`. That is also why it lives in its own
directory: `api/og/tsconfig.json` sets the ES-module options `import.meta`
needs, while `api/tsconfig.json` stays CommonJS so the emitted Node functions
load under Node's default module system. Don't merge the two configs — one
directory's requirement crashing the other's functions is exactly the incident
below. The site-wide brand card is snapshotted to `public/og.png` by
`scripts/fetch-og-site.mjs`.

### Where `api/` gets its dependencies

`api/` is **not** its own package: there is no package.json inside `api/`, and there
should not be one. Vercel runs a single `yarn install` (Yarn 4, from the root
`package.json` and `yarn.lock`) and then bundles each function by tracing its
imports out of the root `node_modules`. Vercel's docs say the Node builder
installs from "the package.json closest to the function", so a nested one would
start a second install, which Yarn 4 refuses in a folder outside the project.
It would also never reach `/var/task` (see the incident below).

So the root manifest is split by **who loads the package**, not by whether it
reaches production:

- `dependencies` are what the app bundle or the native binary imports.
- `devDependencies` are everything else: build tooling, `scripts/`, the Expo
  config plugins, and the crawler functions. `@vercel/og` (only `api/og`) is
  here, along with `sharp` (the `withAndroidIconPadding` config plugin and
  `scripts/brand/`), `dotenv` (`app.config.ts` and `scripts/`), and
  `node-addon-api`. That last one lets an older `sharp` that `@vercel/og` pulls
  in fall back to a source build on a machine with a system libvips (added for
  EAS in `b9b81bc`).

This is safe because every environment that builds or deploys runs a plain
`yarn install`, and Yarn 4 has no production-only install. That covers Vercel,
EAS Build, the EAS Update workflow, and CI. Each Vercel build log shows it:
the function builder reports `Using TypeScript … (local user-provided)`, and
`typescript` is a devDependency. If an install command ever changes to
`yarn workspaces focus --production`, these packages have to move back first.

## The trap: `api/` has two runtimes, and nothing watches it

In July 2026 **every Node function in `api/` was crashing at load in
production** — `FUNCTION_INVOCATION_FAILED` on all routes — while the app, the
build, and every test stayed green for thirteen days. Root cause:
`api/tsconfig.json` emitted ESM (`module: ESNext`, needed only by the OG
renderer for `import.meta`), but without a `"type": "module"` beside it the
output landed in a CommonJS package and died at import time — before any
handler ran. Two attempted fixes (a `"type": "module"` package.json inside
`api/`, then `vercel.json` `includeFiles` to ship it) never took effect because
those builds errored outright. The landed fix (`1d4571f`) splits the runtimes by
directory: the OG renderer moved to `api/og/index.tsx` with its own ESM
tsconfig, and `api/tsconfig.json` reverted to CommonJS for its Node
neighbours.

The standing lesson: **the crawler surface is outside the app build and has no
user-facing failure signal.** After touching anything in `api/` or
`vercel.json`, verify with a real request post-deploy, e.g.
`curl -A Twitterbot https://mythique.app/compare/<a>/<b>` and
`curl https://mythique.app/api/health`.

## Attribution and analytics

First-touch UTM capture is `src/lib/attribution.ts` (web only): UTMs or the
cross-origin referrer are pinned per browser session, written once to
`session_attribution`, and stamped onto every analytics event. The link-tagging
convention lives in `docs/marketing/utm-attribution.md` — read that, don't
duplicate it here.

`src/lib/analytics/` is the one front door: `track(event, props)`, typed against
the closed `EventMap` in `src/lib/analytics/events.ts`, dispatched to Vercel
custom events on web and PostHog on native. Both sinks are inert without their
key, so a dev machine and CI write nowhere. The seven original web event names
(`sign_up`, `log_in`, `matchup_vote`, `favourite_add`, `search`,
`sponsor_impression`, `sponsor_click`) are preserved verbatim — renaming one
severs it from its own dashboard history. Add an event by adding a key to
`EventMap`, never by passing a new string at a call site.

## The social content factory

`scripts/social/` is a separate outbound pipeline: generators for reels,
matchup carousels, character-file carousels, rankings, brand/organic packs and
the daily-debate asset (which fetches `api/og?type=debate`), an ad-safety gate
(`safety.mjs` / `audit-safety.mjs`), a local studio GUI (`studio.mjs`), a
publish pipeline (`publish-posts.mjs` + the `social_posts` tables) and IG /
TikTok sync (`ig-sync`, `tiktok-sync` edge functions). It reads only the public
Supabase key. Start at `scripts/social/README.md`; visual rules are in
`docs/brand/design-language.md`.

## History

- `docs/superpowers/specs/2026-06-18-matchup-og-unfurl-design.md` — the unfurl
  design. The feature **is shipped** (share-meta, og.tsx, the vercel.json
  rewrites); the spec's status header now carries that correction.
- `docs/superpowers/specs/2026-07-06-social-ad-safety-split-design.md` and
  `docs/superpowers/specs/2026-07-08-ad-safe-content-factory-design.md` — the
  safety gate around the content factory.
- `docs/superpowers/specs/2026-07-07-social-studio-design.md` — the studio GUI.
- `docs/superpowers/specs/2026-07-27-event-attribution-design.md` — event-level
  attribution follow-on.

## The card inventory, and how a card gets reached

A card that nothing links to is not a feature. `debateCard` — the richest one in
the renderer, with both portraits, the live split bar and the crowned take —
shipped and then sat unreachable for its whole life: no route, no rewrite and no
share in the product ever produced a `type=debate` URL, so the only thing that
ever rendered it was the admin health preview. Three page types (`/house`,
`/event`, `/title`) had no card at all and unfurled as the generic brand card;
`api/bot-page.ts` serves those routes but emits no `og:` tags, so it was never
going to cover them.

| Card      | URL                    | Reached from                                     |
| --------- | ---------------------- | ------------------------------------------------ |
| character | `?hero=`               | character page share                             |
| vs        | `?a=&b=`               | arena share (text fallback), any `/compare` link |
| debate    | `?type=debate&a=&b=`   | "Today's Battle" share → `/compare/a/b?debate=1` |
| universe  | `?type=universe&hero=` | `ShareUniverseButton`                            |
| house     | `?type=house&slug=`    | house page header share                          |
| event     | `?type=event&slug=`    | event dossier header share                       |
| title     | `?type=title&title=`   | title page header share                          |
| brand     | no params              | every fallback, and `public/og.png`              |

The debate rewrite is keyed on the `?debate=1` query and **must stay ordered
before** the plain vs rule in `vercel.json` — first match wins, so reversing them
silently downgrades every daily share to the plain head-to-head card.

Two of the new cards carry the thing that makes their page worth reading rather
than a generic layout: the house card draws real member faces (the members ARE
the house; a crest is decoration) tinted by the house's own `sigil_tint`, and the
event card draws the readership curve as an inline SVG polyline, because "no
calendar told us this was on, the readership did" is the page's whole argument
and the shape of the spike is the evidence for it.

## The empty-body failure mode

`api/og` wraps everything in a try/catch that redirects to `public/og.png`, so
the header promises a share link never yields a broken image. **That promise does
not hold once rendering starts.** `ImageResponse` streams: by the time satori
touches the first node, `200 image/png` has already gone out. Anything that
throws after that point cannot be caught into a redirect, and the response ends
as **zero bytes** — which passes a status-code check, passes a content-type
check, and shows up as a blank card only in the place nobody is looking, the
unfurl itself.

It has now happened twice, by two different routes:

1. **An image too large to decode inline.** A 623KB portrait killed the render
   mid-stream. That is what `cloudinarySized` / `tmdbSized`
   (`api/_lib/imageUrl.ts`) exist to prevent — always narrow a source image to
   roughly the size it is drawn at. TMDB is not Cloudinary, so it needs its own
   helper; and match the host by PARSING the URL, never by substring.
2. **A CSS declaration satori rejects.** `portraitImg` set
   `transform: mirror ? 'scaleX(-1)' : 'none'`, and satori refuses the literal
   `none` outright ("Failed to parse declaration"). Every card drawing an
   un-mirrored portrait — character, VS, universe, debate, house — served a
   blank image, in production, until a post-deploy probe caught it. **Omit a
   property rather than setting it to a no-op value.**

**So: probe the cards after deploying them.** A card is not verified by CI, by a
green build, or by reading the JSX. The check that works is a request to the
deployed function comparing the response against the brand card's byte size:
same size means the catch fired and you are looking at the fallback, zero bytes
means it died mid-stream, anything else rendered. Neither failure is visible
from the status code.

## The off-screen poster must not be transparent

The matchup poster and the profile universe card are snapshotted on-device from
a node rendered off-screen (`useMatchupShareImage` / `useUniverseShareImage` →
`react-native-view-shot`). That node is hidden by position — `left: -100000` —
and **must not also carry `opacity: 0`**. view-shot captures what the layer
renders, and a layer at zero opacity renders nothing.

It fails in the worst possible way: the capture still produces a full-size PNG
that weighs roughly what a real card weighs, so the OS share sheet shows a
plausible file with a plausible size and it is blank only once someone opens it.
Nothing in the app can detect it, and no test will either — it was found by a
person looking at a share sheet.

Same family as the empty-body mode above: a failure that returns something
well-formed rather than erroring. When a share asset is generated rather than
fetched, look at the asset, not the return value.

## Two share glyphs, by class

Three different icons for one action had accumulated. There are two classes of
affordance, so there are two glyphs:

- **Nav-bar or floating, icon only** → the SF symbol `square.and.arrow.up`, with
  an Ionicons fallback off iOS (`ShareHeaderButton`). It is what an iOS reader
  recognises as "share" without reading a label.
- **Inline, icon beside a word** → Ionicons `share-outline`.

Anything else is drift. `share-social-outline` in particular is not a third
option.
