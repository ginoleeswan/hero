# The character page

> The live reference for `/character/[id]` — the app's flagship screen and the
> repo's two biggest files — plus its satellite pages `/biography/[id]` and
> `/social-web/[id]`. Read this before touching either view file: the section
> anatomy below lets you jump straight to the part you need instead of reading
> four thousand lines to find it.

## Progressive mount on `/biography/[id]`

Native renders the document a couple of `<h2>` sections at a time
(`splitSections` in `src/hooks/useBiography.ts`, `FIRST_PAINT_SECTIONS` /
`SECTIONS_PER_BATCH` in the screen). Rendering it whole is what made a big
biography stall on open: `react-native-render-html` parses, builds a render tree
and mounts every node in one synchronous commit — thousands of views and ~240
image requests for Batman. Batches land via `InteractionManager`, so none of
them collide with a gesture.

Everything eventually mounts; this is **not** windowing. The contents rail jumps
to measured offsets, and a section that never mounted has none.

Images are the other half. ComicVine's markup carries **no width or height** —
only a `srcset` descriptor — so the default `img` renderer had to fetch each
image to measure it before it could lay out. On a document with ~240 of them
that is a continuous stream of reflows under the reader's thumb, which is what
"choppy" actually was. `BiographyImage` reserves a fixed box up front and shows
a `Skeleton` inside it until the image fades in, so the page height is final the
moment it mounts and nothing below an image ever moves.

The box is a guess (`contentFit="contain"` letterboxes rather than crops) and it
is deliberately **not** resized once the real dimensions are known — a
correction after paint is precisely the reflow this exists to remove. The
`srcset` width is used only to avoid upscaling a small image past its own
resolution.

Two things to keep in mind if you touch it:

- Margins only collapse **within** one `RenderHTML` instance, so each chunk
  after the first pulls back by the paragraph's bottom margin
  (`styles.sectionChunk`, derived from `TAG_STYLES.p` so the two can't drift).
  Without it every heading gains 14px of unintended air.
- `splitSections` is a pure re-slice — the chunks rejoin to the original, and a
  test asserts it. A `<h2>` nested inside another element would leave unbalanced
  tags in a chunk, which htmlparser2 auto-closes rather than failing on.

## The biography payload

`heroes.description` is ComicVine's long-form prose and it is **not fetched by
this screen**. The distribution is extreme — median 1.2 KB, p95 23 KB, and the
worst are the most-visited characters: Spider-Man 417 KB with ~240 `<img>`
tags, Batman 398 KB, 45 MB across the catalogue.

The character page never rendered a character of it; it only asked "does one
exist?" to decide whether to offer the link. So:

- `getHeroById` selects `HERO_ROW_SELECT` (`src/lib/db/heroes/columns.ts`) —
  every column except `description`, plus a `has_description` computed field
  (a SQL function, so no storage and no table rewrite). Measured against the
  live API, Spider-Man's row went from **447,000 bytes to 22,070**.
- `HeroDetails.description` became `HeroDetails.hasBiography: boolean`.
- `getHeroBiography` / `useHeroBiographyHtml` fetch the HTML, and only
  `/biography/[id]` calls them.
- Row fetches are typed `HeroRow`, not `Hero` — `Omit<Hero,'description'>`.
  Keeping the `Hero` type would have typechecked while `hero.description` read
  `undefined` at runtime and every biography silently looked absent.

**Trap:** PostgREST has no "all columns except" syntax, so `HERO_ROW_COLUMNS`
lists 83 names by hand. A column added by a later migration would exist in the
database and in the generated types, typecheck everywhere, and never arrive.
`__tests__/lib/heroColumns.test.ts` parses `database.generated.ts` and fails if
the two disagree — add the new column there and the test goes green.

One deliberate loss: the web character page used the biography as an SEO
description fallback, so 543 heroes with a biography but no summary now take the
generic line. Crawlers are unaffected — `api/bot-page.ts` does its own query and
still reads `description`.

## How a cold web visit loads

The page used to ask for nothing until ~940 KB of JavaScript had downloaded and
run: 1.8 s on a simulated mid-range phone. Three things changed that.

- **The HTML asks for the row.** `earlyHeroScript` (`src/lib/earlyHero.ts`) is an
  inline script in `app/+html.tsx` that only acts on `/character/:id`. It sends
  the same read as `getHeroById` and preloads the portrait; `useHeroRow` picks
  the answer up through `takeEarlyHeroRow`. The answer can be used once, so a
  retry or a saved edit always reaches the database, and a failed or missing
  answer falls back to the normal request.
- **The film strip asks for cards.** `getHeroTitles` returns `HeroTitleCard`, not
  the full `HeroTitle`: cast, streaming providers and stills made it 281 KB for
  Spider-Man against 10 KB now. A field the strip needs goes in
  `TITLE_CARD_SELECT`; the title page loads the full row itself.
- **Layout chunks are preloaded** by `scripts/web/finalize-export.mjs`. The router
  loads every `_layout` before showing any route, and used to discover them only
  after the bundle had run.

The preloaded portrait address must match `heroImageSource` exactly or the image
is downloaded twice; `__tests__/lib/earlyHero.test.ts` holds the two together. It
is only for phones: from 700px the page stands them up out of their painting and
never shows the painting itself.

## Mental model (read this first)

One hook, two views. `src/hooks/useHeroDetail.ts` owns every fetch and
derived value; `app/character/[id].tsx` (native, ~1,700 lines) and
`[id].web.tsx` (web, ~450 lines) are two renderings of its output. The views
keep only UI state — sheets, lightbox, scroll, animations.

**The honest warning:** the native file has drifted far past the repo's "thin
view layer" rule. The data layer is genuinely shared, but each platform carries
thousands of lines of its own presentation (native: worklet dials and a
floating chip nav; web: a dot-rail, a desktop side rail, View Transitions).
Any change to _what_ the page shows must land on both platforms, and nothing
warns you when they diverge. Prefer pushing new logic into the hook or into
`src/components/` — do not grow the views further.

### Web file map

The web route is a composition layer. It calls `useHeroDetail`, derives the
page's values (theme, alias, power score, SEO, the morph-arrival synthetic
data), owns every piece of UI state, and assembles them into one
`CharacterPageModel` (`src/components/web/character/types.ts`) that each section
receives as props. Each section declares the slice it reads with
`Pick<CharacterPageModel, …>`. There is no context: data flows down as props,
and state setters (`setEditTarget`, `setLightboxImages`, …) are passed the same
way.

Everything lives in `src/components/web/character/`. `CharacterPage.tsx` puts the
sections in order, and what they say is worked out in `src/lib/character/`
(`page.ts` for the words and numbers, `opening.ts` for where the first screen
puts things), which is where to test it.

| File                    | What it renders                                                                                 |
| ----------------------- | ----------------------------------------------------------------------------------------------- |
| `Opening.tsx`           | who they are: the painting with their name coming up over it, or them stood on a stage          |
| `Actions.tsx`           | back, Start a fight (or Read their story), favourite, share                                     |
| `Story.tsx`             | the summary, the way to the biography, and on a wide screen the facts people ask next           |
| `Shelf.tsx`             | the whole story as a collector's set, one book for each chapter, with one picture across them   |
| `People.tsx`            | the plain rows of enemies, allies and teammates, for whoever cannot be stood on a stage         |
| `Circle.tsx`            | friends and enemies on one stage, with `Together` (the two of them) and `PairLight` (the light) |
| `Everybody.tsx`         | "See all 65 enemies": all of them at once, for `People` and `Circle`                            |
| `Family.tsx`            | the family tree as the page goes by, as far as grandparents and grandchildren                   |
| `FamilyTree.tsx`        | the tree itself: branches and leaves, faces, names, generations. The page and the walk share it |
| `FamilyWalk.tsx`        | all of it, over the page: step to anybody and see the family from where they stand              |
| `Teams.tsx`             | each of their teams with a picture of who else is in it, and the names of the rest              |
| `Powers.tsx`            | `Stats`                                                                                         |
| `Abilities.tsx`         | what they can do, with `PowerStage` acting out whichever one is picked (`acts.ts`)              |
| `OnScreen.tsx`          | the best known title right across, then films, series and games, and who played them            |
| `Facts.tsx`             | `Facts` (and editing them), with `HeightChart`: them against a wall with their height on it     |
| `Names.tsx`             | everything else they are called, set like a poster: every line reaches both sides               |
| `DidYouKnow.tsx`        | things not everybody knows, on a deck of cards                                                  |
| `Moments.tsx`           | the events that had everybody reading about them, as bars                                       |
| `Comics.tsx`            | `Comics` (the dark: the first one, this week's, the covers), `Beginning` (the small one)        |
| `Ending.tsx`            | `Next` (whose page to go to), `Elsewhere` (links, add a fact, report a problem)                 |
| `CharacterSkeleton.tsx` | what is there while it loads, laid out by the same `openingOf` as the real thing                |
| `EditAffordances.tsx`   | `WebSectionPencil`, `StatEditList`, and the shared edit-row styles                              |
| `parts.tsx`             | the column, `Section`, `Rail`, `Choices` and `More`, which the others are made of               |

**The dark is for the big moments and the beige is for reading and browsing.**
The opening, the fight, what they have been in and the comics are on ink;
everything else is on `PaperSheet`s that come up over them. `CharacterPage` lists
what goes on each sheet and `sheetsOf` joins two that have nothing big between
them, so a page never has an empty dark gap.

**Friends and enemies are people, not names.** `useRelatedHeroes` brings up to 80
of each of four kinds (enemies, allies, teammates and whoever else is in their
story) and `circleOf` (`src/lib/character/circle.ts`) puts everybody in one of
them. Somebody who is both a friend and a famous opponent, like Batman and
Superman, is a friend unless they are on opposite sides of good and evil, and a
team with one or two left in it goes in with the allies.

**Nothing at the top is pinned on a phone.** iPhone Safari moves whatever is
pinned when its toolbar comes back on the way up, and the big name shook.

**The two that stop.** With a mouse, the family tree and the comics are held still
while they play out by how far somebody has scrolled, and then let go (`Halted` in
`src/components/landing/Scrub.tsx`). **Under a finger nothing is held and nothing
follows the scroll**: the same scene plays by the clock, once, when they get to it,
and the page is about three screens shorter for it. Nothing is waited for either way:
whoever scrolls on past it has all of it in under a second. `shotsOf` (`src/lib/family/camera.ts`) starts close up on the face,
which goes back to its place while the tree grows out of it up and down, and then
goes in to the top of it at reading size. Only that one face is ever big: to come
back from it with the whole tree would throw everybody across the screen at three
times the speed of the finger. `sinceOf` (`src/lib/character/since.ts`) has the
first comic in front of its year, a few round years go by as one strip, and it
goes over to be the first of the ones that are out this week. That needs both a
first cover and something out this week (`hasStory`); without them the comics are
ordinary sections. With Reduce Motion both are ordinary sections for everybody.

**What a power looks like when it is tapped** is a list of poses in
`src/components/web/character/acts.ts`. `smoothly` puts one curve through them,
since a browser left to itself goes between two poses at one speed and turns a
corner at each. A blow that should land has an `easing` of its own and is left
alone. All of a performance's poses need the same functions in the same order
(`blur(0px) brightness(1)`, not `blur(0px)`), or there is nothing to put a curve
through. Asking for another in the middle of one carries on from where they are,
and one light comes up over the last.

**The page is clipped sideways** (`overflowX: 'clip'` in `CharacterPage`).
Something flying off the edge used to make the page wider than the phone, and
Safari zooms out to show all of a page like that. It has to be `clip`: `hidden`
makes it a scroller, and then nothing in it can stop.

**Only what is painted is in the pictures.** A team needs two members who can be
stood up (`lineupsOf`), and nobody is in two teams' pictures while there is
anybody else to use. The height chart is only for whoever can be stood up and has
a height that `inchesOf` can read; for the rest it is one more fact.

**Their whole story is a collector's set** (`Shelf.tsx`, `lib/character/chapters.ts`,
`lib/character/spines.ts`). There is a book for each chapter of the biography, and a
longer chapter is a thicker book. One picture goes across the backs of all of them:
whoever the page is about in the light, whoever is on their side behind them and
whoever is not facing them (`castOf`, `across`). The books come together as they go
by, and so does the picture. A book opens `/biography/[id]?chapter=<slug>` at that
chapter.

- Only people from the same world are on it, and only the ones whose whole head was
  painted. `shorn.json` has everybody whose hair runs into the edge of their painting
  and stops there in a straight line (`node scripts/game/measure-shorn.mjs`). They are
  never in anybody else's picture, and on their own page they are on the first book, so
  that it is the book that ends and not the hair.
- No book ends on an eye (`offSeam`), or right where the screen does (`peeking`), which
  looks like the end of the set.
- Whoever has no cut-out has emblems on theirs instead: what each chapter is about
  (`emblemsOf` in `lib/character/drawings.ts`).
- Four or five short chapters would leave most of a wide shelf empty, so those stand
  next to the summary (`shortSet`). Fewer than three is not a set, and they only get
  the button.
- The slot around a book is `overflow: 'clip'` and not `hidden`. A keyboard on its way
  to a book scrolls anything that is `hidden`, and the top of all of them was gone.

The names and lengths come from `biography_chapters(p_hero_id)`, which reads the
headings out of the biography in the database, so the page never downloads the
biography (it can be 200 KB) to draw them. `extractHeadings` gives an empty heading no
number: Darth Vader has one, and every chapter after it used to be one out.

**A drawing is there because it says something** (`lib/character/drawings.ts`). Each
line of the facts has the sticker that stands for the question, or for the answer where
that has one of its own: a newspaper for a reporter, a planet for whoever lives on one.
Where the data does not say, it stays with the question. "The Terminator (1984)" could
be a film or a game, so it gets the camera. The short facts, the friends, the family and
the teams have none: they have faces, or are a word each.

**Each fact is in one place** (`sortFacts`). Weight, eyes and hair are on the height
chart, short ones are in a row, and the rest have a line each. A value that is too
long for its place moves to the next one down, and nothing is dropped.

**The names always reach both sides** (`lockup` in `lib/character/names.ts`). It
tries every way of breaking them into lines and takes the one with no short line
and the least difference in size, measured in the real font, so they are set again
once Flame has loaded (`flame.ts`). `calledOf` leaves out what the page has said
already.

**A section with nothing in it is not there.** Seven in ten characters have never
been rated, and the page used to give them six noughts. `statsOf` returns null
for them, so there are no stats, no fight, and the main button is their story.
The phone app leaves its dials out for the same reason (`rated`).

**What comes first was decided, not left to the data.** `likeliest` puts the
Joker before Superman among Batman's enemies, because the records are every comic
there has ever been. `leadTitle` weighs a rating by how many people gave it, or
the film at the top is one that ten people have seen. Nobody and nothing is
dropped by either.

`__tests__/components/character/CharacterPage.test.tsx` fails if anything the page
says, or anywhere it goes, is lost.

The page's signature move is the **curtain scroll**: the portrait pins to the
top (native only: parallax at ~0.3× scroll with overscroll zoom) while a
beige content sheet rises over it with a rounded lip (`SHEET_TOP` /
`SHEET_OVERLAP` in the native file). On the web the opening goes up with the page.

## Arrival transitions

- **Native** — the portrait is wrapped in `Link.AppleZoomTarget`, so iOS zooms
  the tapped card into the page.
- **Web** — a View Transitions morph. `src/lib/viewTransition.ts` holds the
  machinery: `withViewTransition()` runs navigation inside
  `document.startViewTransition` (with `flushSync` — rAF would deadlock), and
  the shared name `VT_PORTRAIT` (`'vt-hero-portrait'`) tags exactly one card
  and one portrait per navigation. Cards use `src/hooks/useHeroMorph.ts`; a
  one-shot `MorphArt` latch (`markMorphDeparture` / `consumeMorphArrival`)
  hands the card's already-cached art across so the morph target never blanks.
  The return morph (`beginMorphReturn` / `claimMorphReturn`) shrinks the
  portrait back into the exact card it came from — first claimant wins, because
  duplicate view-transition names abort the whole transition.

## Section anatomy (native, scroll order)

The web page has its own order and its own names, in the file map above.

Each section registers a layout anchor (`registerAnchor` in the native file)
that feeds the floating quick-nav, a chip rail. **Trap:** the native `presentSections` memo mirrors the render conditions
by hand — add a section without updating it and its chip either never appears
or scrolls to nothing.

| Section (nav key)       | Components                                                                                                                    | Data                                                                       |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Hero header             | portrait, favourite heart, share, TraitBand                                                                                   | `heroRow`, `narrative.tags` (`hero_tags`)                                  |
| Summary                 | `PullQuoteBio` — `flat` on every narrow layout; see the card-language note below                                              | ComicVine `summary`/`description`                                          |
| Stats — "Power Profile" | native: worklet-driven SVG arc `StatDial`s; web: bars with an average tick. Total `/ 600`, "Stronger than N%" percentile chip | powerstats, `useHeroPercentile`                                            |
| Abilities               | `SignaturePowerTiles` (`pickSignaturePowers`) + `AbilitiesSection` → `PowersDecoded` explainers                               | powers list, `narrative.powerExplainers`                                   |
| Trivia                  | `DidYouKnowDeck`                                                                                                              | `hero_narrative_facts` via `useHeroNarrative` → `src/lib/db/heroFacts.ts`  |
| Dossier                 | collapsible label-value card (Profile / Appearance / Connections)                                                             | hero row fields                                                            |
| Allies                  | three `RelatedHeroStrip`s — Enemies, Allies, Teams                                                                            | `useRelatedHeroes` (`hero_relationships`); teammates dedupe against allies |
| On Screen               | `MovieStrip`(s), `PortrayedBySection`, `HeroLinksRow`                                                                         | `useHeroTitles`, `useHeroPortrayals`, `useHeroLinks`                       |
| In Print                | first-appearance feature, `ComicCoverRail`, `GalleryStrip`                                                                    | `useHeroIssues`, `hero_images` via `getHeroImages`                         |
| Family                  | `FamilyCanvas` + `HouseLinks`                                                                                                 | `useHeroFamily` — see `docs/architecture/family-trees-and-houses.md`       |
| Footer                  | "Contribute to this character" expanding menu                                                                                 | —                                                                          |

The **Compare** CTA routes to `/compare/[id]/pick` and takes one of two forms,
by layout rather than by platform:

- **Phone / tablet-portrait** — a sticky pill riding the bottom of the screen
  (`compareStrip`). A thumb-reachable bottom CTA, which is what that pattern is
  for.
- **Split (tablet landscape)** — a contextual chip in the **Power
  Stats** header, on the stats it acts on. There is no thumb to reach with on a
  tablet, so the floating pill was only an orange island hovering over the body
  copy at every scroll position. Native passes it as `Section`'s
  `leadingAction`, which renders at the row's LEFT edge; because `sectionTitle`
  is right-aligned with `flex: 1`, the title itself supplies the gap between
  chip and label at every card width — no spacer.

Modals: `FirstIssueModal`, `ImageLightbox`.

### The page's card language — there is no white card

Sections on the beige body are a **5% ink tint with a hairline border and no
shadow** (`statsCard` and its siblings in `app/character/[id].tsx`). Nothing
here is `#fff`.

`PullQuoteBio` used to be, and it showed: a white card with a drop shadow on
beige reads as a foreign box rather than a section of the page. Its comment
even claimed the card was "matching the page's other sections" — it wasn't,
and the comment two lines above it still described the intended treatment as
"no card chrome".

Every native layout passes `flat`, which drops the
card **and** the accent bar together. That pairing is deliberate: the bar only
works as the card's left EDGE, cropped by the card's overflow. Standing alone
on the sheet it is a decorative stripe beside a paragraph. The pull-quote
effect comes from the type — 23px Flame against 15px FlameSans — not from
chrome.

## Tablets: one body, two stages

`breakpointFor` is width-only, and that is not enough here. An iPad Pro 13" is
1032x1376 in portrait and 1376x1032 in landscape; both are `wide`, and they are
opposite shapes. On a screen built around one big portrait the **shape** is what
decides the layout, so `tabletShape(width, height)` (`src/constants/layout.ts`)
returns `tall` or `wide` and the page branches on that.

**The fault it fixes, as a number.** The hero was `winW * heroImageAspect(...)`,
and that aspect _floors at 1.1_. On a landscape iPad it therefore asked for a
**1514pt-tall** image inside a 1032pt viewport — one and a half screens of
portrait before a word of content.

**Portrait was left stacked at first, and that was wrong.** The reasoning was
that 1135pt of 1376 still shows the identity and the sheet's lip, so it reads
like a large phone rather than a broken one. It does — but "not broken" is not
the bar, and 79% of the fold spent on one image says nothing about the
character. Web splits from **700pt**, and at 1032 the division is 660 + 300
with a 24pt gutter, which is comfortably web's own layout. Both tablet shapes
now take the band + two-column body; `shape` is `none` on a phone, which is
where the immersive design belongs and stays.

|            | phone 390x844 | iPad portrait 1032x1376 | iPad landscape 1376x1032  |
| ---------- | ------------- | ----------------------- | ------------------------- |
| hero block | 390 x 557     | portrait card 300 x 420 | portrait card 300 x 420   |
| structure  | stacked       | **split** (660 + 300)   | split (1004 + 300)        |
| identity   | on the scrim  | band, **stacked**       | band, two groups in a row |

**The band stacks in portrait.** The stage reserves `SIDE_COL + 48` on the
right for the portrait card, so the identity's inner column is 1004pt in
landscape and **660pt** in portrait — and the same two groups (name/alias/
traits, and creators/chips/vitals) have to share it. Side by side at 660 the
trait pills wrapped into a ragged three-row block while the meta group beside
them sat under 60pt of empty band. `identityTall` makes them a column instead:
the traits get the full 660 (they measure ~524 on one row) and the meta row
right-aligns on its own line. Measured after, the band grew by 8pt.

**`heroBlock(width, height)` narrows the block; it never caps the height.** That
is load-bearing, not a style choice: the Apple Zoom morph needs the rail card
and the hero image to be the same shape or navy shows through mid-flight (see
`heroImageAspect`'s own comment). Capping the height would squash the aspect and
break the morph. Shrinking the width and letting `width * aspect` follow keeps
the block a portrait at every size, which
`__tests__/constants/layout.test.ts` asserts directly.

**In `wide`:**

- the art is a fixed left column and the sheet scrolls beside it
  (`contentContainerStyle.paddingLeft = hero.width`);
- the parallax transform is dropped — the art no longer sits behind the
  scrolling sheet, so there is nothing to parallax against;
- `identityNode` is hoisted out of the JSX because it now has two homes: the
  bottom of the hero spacer when stacked, and the bottom of the art column when
  split. **`identityColumn` anchors `top: 0` with an explicit height, never
  `bottom: 0`** — the column is only as tall as the art, and anchoring to the
  screen drops identity text coloured for a dark scrim onto the beige below it,
  where it is beige on beige;
- the scroll needs its own `paddingTop`. The hero spacer used to supply it, so
  without it the first trait chip renders under the status bar.

**The gutter and the two caps.** Eight section styles hard-code
`paddingHorizontal: 20`; `sheetColumn` carries `sectionGutter(width, 20) - 20`
once so they all land on the tablet gutter and the phone delta is zero. It is
deliberately **not** capped and centred — that would put the sheet's left edge
at 78pt while the identity sits at 20pt, which is the two-left-edges fault. The
caps go where they cost no alignment: `PROSE_MAX_WIDTH` on the summary, and 420
on the Compare pill (unbounded it is a 1336pt band, and a phone's 362pt is
already under it).

**The scroll anchors are measured, not derived.** `registerAnchor` used to add
the constant `HERO_IMAGE_HEIGHT - SHEET_OVERLAP` to each section's `onLayout`
y. That is the beige sheet's offset in the STACKED layout and a phantom in the
split one, which renders no full-bleed art at all — so every quick-nav jump
landed hundreds of points past the section it named, and the nav itself only
faded in after half an art block that does not exist. Both containers (the
sheet when stacked, the body when split) now report their own offset through
one `onSectionsLayout`, and the base is added at read time rather than baked in
at layout time, because the two arrive in either order.

**The side column travels, because RN has no `position: sticky`.** Web's
`sideCol` is sticky, and without an equivalent the split is only half of web's
layout: Quick Facts and Elsewhere run out long before the main column does, and
the right third of the page is empty for everything after them — ~1200pt of it
on a portrait iPad, which is where the main column is longest and the void
therefore worst. The column is instead translated by the same `scrollY` the
parallax already uses, clamped to `bodyHeight - sideColHeight - 2 * BODY_PAD`,
so it stops when its bottom reaches the body's and then scrolls away with it —
which is what sticky does at the end of its container. Both measurements come
from `onLayout` (`onSectionsLayout` on the body, `onSideColLayout` on the
column); a column taller than the body yields a travel of zero and simply does
not move. The transform runs on the native driver, like the parallax.

## Editing and reporting

Every editable section carries a `SectionPencil` (web: `WebSectionPencil`)
that opens `ContributeSheet` (`src/components/contribute/ContributeSheet.tsx`).
The allow-list of editable fields — `EDITABLE_FIELDS`, `SUMMARY_FIELD`,
`POWERS_FIELD`, `STAT_FIELDS` — lives in `src/lib/db/contributions.ts` and
mirrors the server-side allow-list in `_contrib_field_type`; change one, change
both. Submissions queue for admin review (`submit_contribution`); admins edit
directly via `admin_edit_hero`, which logs an auto-approved contribution.
Power stats are admin-only — they feed matchups. `ReportSheet`
(`src/components/report/ReportSheet.tsx`) covers the `page` and `image` report
contexts here. The whole system is documented in
`docs/features/profile-and-gamification.md`.

## Data flow gotchas

- `planHeroLoad` distinguishes a true 404 (no DB row → poster) from a transient
  failure (retryable). The DB is the _only_ source of characters — never fall
  through to a live SuperheroAPI fetch; it resolves merged-away ids and used to
  fabricate phantom pages.
- The live ComicVine read-through is an **additive merge**: every null field
  falls back to what the row already had, so a throttled/partial response fills
  gaps but never erases good DB data.
- The re-fetch gate is the terminal `comicvine_status`, **not** field nullness
  (civilians legitimately have no powers/movies; the old gate re-fetched ~13
  calls per view forever). IGDB heroes never call ComicVine at all.
- Heroes with null stats and `ai_stats_status='pending'` lazily invoke the
  `generate-hero-stats` edge function (costs money — see
  `docs/architecture/data-pipelines.md`).
- Each section shows its own inline skeleton; there is no full-page spinner.

## Satellite pages

**`/biography/[id]`** (`app/biography/[id].tsx` + `.web.tsx`) re-typesets the
raw ComicVine biography HTML with editorial tag styles — `react-native-render-html`
on native, a `<style>` + `dangerouslySetInnerHTML` block on web.

Both views are thin over **`src/hooks/useBiography.ts`**, which owns every
transform so the platforms can't drift:

| Step              | Why                                                                                                                                                                                                |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `preprocessHtml`  | strips `<noscript>` blocks and base64 placeholder gifs, promotes `data-src`/`data-srcset` — or images render blank                                                                                 |
| `flattenTables`   | `<table>` → `<ul>`; RNRH has no table support without the (uninstalled) plugin, and native used to bin tables via `ignoredDomTags`, silently losing ComicVine's power/appearance grids             |
| `extractHeadings` | anchors each `<h2>` and returns the `toc` the desktop contents rail reads                                                                                                                          |
| `splitLead`       | lifts the opening letter out so native can set a drop cap — web gets it from `::first-letter`, which RN has no equivalent for. Declines when the document opens with a tag, heading or punctuation |
| `resolveBioLink`  | ComicVine `/slug/4005-{cvId}/` links resolve to an in-app character page; everything else is absolutised. Only the _acting_ (`Linking.openURL` vs `window.open`) stays in the views                |

Native's identity stage mirrors the web header in four layers: a blurred
portrait backdrop (`HeroImage blurRadius`, scaled past the frame so the blur's
edges never show), a vertical scrim that guarantees the title's contrast over
any portrait, a deep-ink top cap that fuses the stage into the status bar, and
the orange seam at the beige boundary. The reading column closes on a colophon
rather than stopping dead — `PageEndCap` is web-only by design (it exists for
the iOS Safari toolbar zone) and correctly renders nothing on native.

The drop cap is absolutely positioned with the lead paragraph padded around it:
RN has no `float`, so the indent is paid by the whole paragraph.

**The taxonomy chips are text on ink, and were coloured for paper.** The
alignment/origin chips in `identityNode` (`ALIGNMENT_CONFIG` / `ORIGIN_WASH` in
`app/character/[id].tsx`) took their labels from `ACCENT_INK` and
`PAPER_TEXT.faint` — two ramps whose docstrings measure every ratio against
`COLORS.beige`. The chips never touch beige: they sit on a scrim over the
character's own artwork, or on the dark band in landscape. Measured on an iPad
on 2026-08-15 that put **HERO at 2.28:1 and HUMAN at 1.29:1** — the second is
invisible rather than merely weak, and `human` is the commonest origin in the
catalogue.

The fix is two-part, and the first half is what makes the second half honest:
the wash is composited over `deepNavy` and kept **opaque**, because a
translucent chip over arbitrary artwork has no knowable ground and so no ratio
can be promised for it. The label is then the **fill** hue — the same call
`[id].web.tsx` already makes on its own dark band — lifted toward white for the
four hues (red, purple, black, brown) too dark to clear 4.5:1 against their own
ground. Measured after: HERO 4.93:1, HUMAN 5.36:1, matching the per-entry
ratios in the source.

### The contents pill

Desktop keeps its sticky numbered sidebar. Mobile — both platforms — gets
`src/components/biography/BiographyContents.tsx` instead: a pill docked at the
bottom showing `n of m`, the current section name and a progress hairline,
which opens into an ink `Sheet` listing every section. It hides on scroll-down,
returns on scroll-up, and doesn't render below `MIN_SECTIONS_FOR_CONTENTS` (3)
— which lives in `useBiography` because both screens gate on it _before_ the
pill exists. The chevron points **up**, and rotates down in the sheet header, so
one glyph both opens and dismisses; a `›` would promise navigation to a page.

The component is platform-neutral. The two things that genuinely differ are
injected by the screens:

|        | Active section                                                         | Progress + hide           | Jump             |
| ------ | ---------------------------------------------------------------------- | ------------------------- | ---------------- |
| Web    | `IntersectionObserver` on the `bio-s{n}` ids, `-45%` root margin       | passive `scroll` listener | `scrollIntoView` |
| Native | `measureLayout` per heading → offsets compared in a Reanimated worklet | same worklet              | `scrollTo`       |

Native's half is the awkward one — RNRH exposes no node positions, so
`SectionAnchor.tsx` supplies a custom `h2` renderer that wraps each heading and
measures it against the scroll content. Three things that bit:

- The renderer is a **module constant** reading deps from context. Built inside
  the screen's render it gets a new identity per state update, and RNRH remounts
  the subtree when a renderer's identity changes — re-measuring the whole
  document on every update the pill itself causes.
- `onLayout` reports `y` relative to the heading's immediate parent, deep in the
  transient render tree. It's only the trigger; `measureLayout` does the work.
- Unmeasured headings publish as `Infinity`, never `0`. At `0` every section
  reads as current the moment the page opens — and images loading in above a
  heading shift it later anyway, hence re-measuring on `onContentSizeChange`.

Only `activeIndex` and a whole-percent `progress` cross to JS, both gated on
actual change, so a full read costs a few dozen renders rather than one a frame.

The biography screen runs **`headerShown: false`** with its own floating back
control, and that is load-bearing rather than cosmetic. iOS 26 gives every
screen that has a header a `UIScrollEdgeEffect` over its content ScrollView —
a light blur band under the header items, on by default (`automatic`). Over
this page's flat deep-ink stage it read as a grey scrim across the status bar,
and it duplicates what the stage's own top cap already does. The surgical fix,
`scrollEdgeEffects: { top: 'hidden' }`, is **not reachable through
expo-router's Stack options** — only react-native-screens' raw `<Screen>` or
its gamma `<ScrollViewMarker>`, and the latter is a Fabric native component
that renders an empty view on any build predating it, so it is not OTA-safe.
No header means no header-anchored effect.

Any other native screen that pairs a transparent header with a dark full-bleed
top will hit the same thing on iOS 26+.

### The split layout draws its own header

The character page hits the same wall one step further on, and answers it the
same way: **`headerShown: !split`**. On the split layout the native bar is off
and `floatingHeader` — a plain absolutely-positioned RN `View`, sibling to the
ScrollView — carries the back chevron, the animated title, share and
favourite.

The reason is that `headerTransparent` does not mean "no bar" on iOS 26. The
system paints its own Liquid Glass material regardless, and **no
`headerBlurEffect` value turns it off**:

- `'none'` looks like the escape hatch but is literally react-native-screens'
  own default enum (`RNSBlurEffectStyleNone`,
  `RNSScreenStackHeaderConfig.mm:84`) — identical to passing nothing.
- Every named style is a real `UIBlurEffect`, which blends luminance but
  **discards hue**, so none of them can ever read as the band's navy. Measured
  over the band: no effect `rgb(209,202,190)`, `'dark'` `rgb(68,66,62)`,
  `'systemUltraThinMaterialDark'` `rgb(125,123,120)` — each a neutral grey slab
  across the top of the identity.

Over the phone layout's busy photographic art a light wash is invisible; over
the split band's flat ink it is a hard seam. A plain `View` paints nothing
unless told to, so the space between the chips is the band's actual gradient.

Two things were also wrong underneath it, and both had to be fixed before the
seam went away — **an absolutely-positioned child is placed against its
parent's PADDING box, not its border box.** The stage's top clearance sat on
`stage` itself, so the backdrop, scrim and blooms all started below it and the
top strip was nothing but `stage`'s flat `backgroundColor`. The clearance
belongs on `stageInner`, which wraps only the identity content that needs to
clear the status bar — never on the layers meant to bleed under it.

### One tint for both sides of the header

The character screen's header bar is two different mechanisms wearing the same
costume. The back chevron is the **native** back button, coloured by
`headerTintColor`. The share glyph is a custom `SymbolView` inside
`headerRight` — and a custom `headerRight` child **does not inherit the header
tint**, so it must be told the colour explicitly. It had been hard-coded to
`COLORS.black`, which iOS 26 then framed inside its glass header chip: a dark
smudge on the right, a brand-orange chevron on the left.

Both now read the module-level `HEADER_TINT`. If you add another
`headerRight` control here, tint it from that constant — hard-coding a colour
is how the two sides drifted apart in the first place.

Web's `scroll-margin-top` on `h2` must clear `TOPBAR_HEIGHT` — it was 32px
against a 64px fixed bar, so every desktop contents jump landed the heading
half-buried under the nav.

**`/social-web/[id]`** is two different things. On the web it is
`src/components/web/social/`: `WebPage` (the screen), `WebStage` (everybody
going round whoever it is about, on a canvas and plain elements, no three.js)
and `Between` (what there is between two of them). `useSocialWeb` has whose web
it is and the way back, and where everybody goes is `src/lib/character/web.ts`.

**Pressing somebody never leaves the page.** The two of them come together in the
middle with what there is between them, and everybody else folds into a row along
the bottom (`lineOf` and `rowOf`), so the next person is one press, one swipe or
one arrow key away. Pressing the big face, or "Into Joker's web", makes it their
web, with the way back at the top. The close button or Escape opens the web out
again.

On native it is still the three.js constellation, `UniverseScene.dom.tsx`, a
`'use dom'` component in a WebView, with `SocialWebFocusCard` /
`SocialWebSearch` / `UniverseTrail` / `ShareUniverseButton` round it. Both are
fed by the `get_hero_neighborhood` RPC
(`src/lib/db/heroes/neighborhood.ts`). The way in from a web character page is
the link under friends and enemies; native has `SocialWebPortal`
(`src/components/character/`).

**Which face somebody has is the same in the web and in the family tree:**
their front-on icon (`avatar_url`), then their head cut out of their painting
(`headOf` in `src/lib/family/heads.ts`), and after that whatever there is.
Somebody there is no picture of is behind the mask in the logo (`Unknown` and
`UnknownHead`, `src/components/ui/`), in every place there would be a picture and
on the phone app too. About 9,000 characters have none. It is never their initials.
A new icon takes over by itself the moment `avatar_url` is set, and `yarn icons`
makes them ([`icons.md`](../architecture/icons.md)). No discs behind
them, no rings round them and no glow. In the web, what somebody is to them is the
colour of a fine thread, which stops at their face. Edge copy comes from hand-written blurbs in
`hero_relationship_blurbs` where one exists, else the
`describeRelationship()` template (`src/lib/graph/relationshipReason.ts`) —
shared rosters, then mutual-count, then honest silence. Roughly 500 famous
pairs have been triaged across five migration batches (a large share
deliberately _declined_ — the template already says the true thing), against a
queue of ~3,000 fame-gated pairs and a far larger graph, so the templated
fallback dominates everywhere off the A-list.

## History

Historical specs under `docs/superpowers/` (status lines may be stale):

- `docs/superpowers/specs/2026-04-12-character-screen-enrichment-design.md`
- `docs/superpowers/specs/2026-04-12-abilities-section-design.md`
- `docs/superpowers/specs/2026-07-02-character-dossier-redesign-design.md`
- `docs/superpowers/specs/2026-07-06-power-hex-profile-design.md`
- `docs/superpowers/specs/2026-06-14-llm-narrative-design.md` (TraitBand, Did You Know)
- `docs/superpowers/specs/2026-06-07-character-gallery-design.md` and `2026-06-28-character-image-gallery-design.md`
- `docs/superpowers/specs/2026-07-06-social-web-graph-design.md`, `2026-07-06-social-web-explorer-v2-design.md`, `2026-07-06-social-web-explorer-v3-enrichments-design.md`
- `docs/superpowers/specs/2026-07-27-relationship-blurbs-design.md`
- `docs/superpowers/specs/2026-07-16-web-motion-polish-plan.md` (view-transition morphs)

## The header bar's two sides do not tint the same way

`HEADER_TINT` (`app/character/[id].tsx`) colours both sides of the floating
header — the back chevron via `headerTintColor`, and the share glyph explicitly,
because **a custom `headerRight` child does not inherit the header tint**.

Two consequences, both learned the hard way:

- **The glyph must be told a colour.** Remove `tintColor` and it does not fall
  back to the chevron's colour; it falls back to SymbolView's own default, which
  renders dark against the portrait this header floats over.
- **iOS may ignore `headerTintColor` for the native chevron.** Inside the glass
  header it draws that chevron in its own material colour, so setting the tint
  to an accent coloured only the half we own — an orange share glyph opposite a
  white chevron. The tint is therefore beige, matching what iOS actually draws,
  and the bar reads as one control set rather than two.

A nav-bar control is chrome. Colour there competes with the artwork it floats
over, and the accent belongs to the content below.
