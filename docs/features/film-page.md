# The film page

> `/title/[id]`: every film, series and game. What it is for, what is on it and in what order,
> where it all comes from, and what must never go missing from it.

Nobody comes to Mythique to read about a film. They come from somebody in it, and they stay if
there is somebody else to go to. So the page answers what you came to ask first, and after that
**everything on it is a way to a character, a fight or another film**.

| Part                   | Where                  | What it is                                                                                                                                                      |
| ---------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The opening            | `Opening`              | Name, line, year, length, rating and score, the poster, and up to four a side of whoever is in it, facing each other across it. Tap anybody to go to their page |
| The story              | `Story`                | What it is about, what kind of thing it is, and where to watch it                                                                                               |
| Who's in it            | `People`, `PersonCard` | Characters in the order of the credits, each with whoever plays them. Then whoever we do not know                                                               |
| Who wins               | `Scene`                | The biggest picture from it, and its hero against its villain. Goes to their fight                                                                              |
| Pictures               | `Strip`                | The rest of the stills. Tap one to see it big                                                                                                                   |
| What people made of it | `Reviews`              | The score, out of how many, and the best sentence of each review                                                                                                |
| The series, in order   | `Series`               | Every film of it on a line, with this one marked and the next one named                                                                                         |
| More with somebody     | `Follow`               | Pick anybody from it and see everything else they are in, then everything about them. "Like this" is last                                                       |
| The small print        | `Billing`              | Credits, money, language, links, and TMDB's credit line, which has to be here                                                                                   |

All of them are in `src/components/film/`. `app/title/[id].tsx` is only the route, `FilmPage` is
the page on the web and in the app, `useTitlePage` is where its data comes from, and what it
works out (rather than draws) is in `src/lib/film/`.

## Dark and beige

The film is on the dark and what there is to read is on the beige: `Opening`, a `PaperSheet`
with the story and the people, `Scene` and `Strip` on the dark, a second sheet from the
reviews down, and `Billing` on the dark. With no still to come between them (every game) the
two sheets are one, or they meet with a dark notch each side. A test counts them.

The first sheet comes up over the end of the opening, so `openingLayout` keeps that much
(`LIP`) clear under its buttons.

## Rules

- **What you came to ask comes first.** Year, length, rating and score are under the name. The
  button says the answer ("On Netflix", "Rent or buy it"), not that there is one.
- **The opening is less than a screen**, so that the story shows at the bottom of it.
- **Every picture goes somewhere.** One that does not is decoration, and comes off.
- **Nothing goes missing.** `__tests__/components/film/FilmPage.test.tsx` has everything the
  page has to say about a film. Taking something off the page is taking it out of that test.
- **Motion is for people, and is over quickly.** They walk on, and part as you scroll. Nothing
  is hidden until it has moved, nothing slides sideways on its own, and with Reduce Motion on
  it is all simply there.

## Who is who

`castingOf` (`src/lib/film/casting.ts`) puts whoever plays them with whoever they play. The
credits say "Selina Kyle", "Dr. Stephen Strange" or "Peter Parker / Spider-Man", so it goes by
real names, nicknames and surnames, best known first, and nobody is taken twice.

`people.ts` decides who stands in the opening (`sidesOf`: as many good as bad, billed first,
and only whoever has a cut-out), who fights (`rivalsIn`: the first good one billed against the
best-known bad one) and who you can follow out of it (`leadsOf`: best known first).

## Where everything goes

`openingLayout` (`src/lib/film/opening.ts`) works out the whole first screen from its size, the
name and the people, without drawing it. Its test does that for ten screens, with nobody, one,
two, four and eight people, long and short names, with and without a poster: nothing is on top
of anything else, every face can be seen, and there are as many on each side.

What there is to work with, on 23 December 2026:

|        | How many | With a backdrop | With nobody we have painted |
| ------ | -------- | --------------- | --------------------------- |
| Films  | 2,366    | 2,109           | 911                         |
| Series | 803      | 752             | 511                         |

**Look at one with nobody painted, too.** The backdrop goes behind the poster there, and there
is no `Scene` further down. A game has no poster, backdrop, cast, story or trailer: it is its
name, its people in lamplight, its fight, and `Follow`.

## Following somebody

`getTitlesWith` gets everything one character is in, for whoever is picked and not before. What
most people have voted on comes first; games have no votes and no posters, so they come after
the films. `hero_media_appearances.rank` cannot order them: it is the same on every row of a
character. Films that are already on the page in the series are left out, unless that is all
there is.
