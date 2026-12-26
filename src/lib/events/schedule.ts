// src/lib/events/schedule.ts — the few event windows we actually KNOW.
//
// Everything else about a watched event is inferred from attention: detect.ts
// walks the contiguous run of days above 2x baseline on the event's own
// Wikipedia article and calls that the window. That is the right default and it
// is why this app has event pages at all — there is no usable public calendar
// API for fan conventions (Wikidata holds 16 dated comic cons, newest 2022).
//
// It cannot, however, be right about dates, for two structural reasons:
//
//   1. **It can only see the past.** `fetchViews` ends at today-1 and Wikimedia
//      lags another day, so the inferred `live_to` is ALWAYS at least a day
//      behind. A running event's window therefore always looks like it just
//      ended, which is what made every live card read "FINAL DAY" from day one.
//   2. **Anticipation looks exactly like attendance.** Gamescom 2026 runs
//      Aug 26-30. On Aug 25 the inferred window was Aug 23-24 — press days and
//      pre-show coverage — so the card announced the final day of an event that
//      had not opened.
//
// A curated window fixes both, for the handful of events where the dates are
// published years ahead and a reader can check them in one search. It is
// deliberately NOT a calendar: nothing here is scraped, guessed, or defaulted
// from "the third weekend of August". An entry exists only when someone read the
// organiser's own dates, and an event with no entry keeps behaving exactly as it
// did — the detector's window, and copy that declines to count days it cannot
// know (see eventDayLabel).
//
// Keyed by `watched_events.slug` then by edition slug — the same '2026' /
// '2026-08' segment the edition routes use, so a hub row, an edition page and
// the Pulse card all resolve the same window.

export interface PublishedWindow {
  /** First day, inclusive. ISO date, no time — an event runs in its own city's
   *  day, not in a timezone we could meaningfully store. */
  from: string;
  /** Last day, inclusive. */
  to: string;
  /** Where it is going to be: only for one that has not been held yet, because
   *  where one that has was is in the database with the rest of it. */
  at?: { city: string; lat: number; lon: number };
  /** What this one is called, where that is not what the event is. */
  called?: string;
}

/**
 * Only what has been read off the organiser's own listing.
 *
 * Adding one is the whole maintenance cost of the feature, so keep the bar
 * where it is: a published, checkable date range for a specific edition. Do not
 * add an event because its dates are "usually" a certain weekend — the point of
 * this table is that it contains no inference.
 */
export const PUBLISHED_WINDOWS: Record<string, Record<string, PublishedWindow>> = {
  // The company that runs it since the old festival was wound up, at its own press
  // conference in November 2026. There was none in 2026.
  angouleme: {
    '2027': {
      from: '2027-01-28',
      to: '2027-01-31',
      at: { city: 'Angoulême', lat: 45.65, lon: 0.16 },
      called: 'Angoulême Bande Dessinée',
    },
  },
  // anime-expo.org
  'anime-expo': {
    '2027': {
      from: '2027-07-02',
      to: '2027-07-05',
      at: { city: 'Los Angeles', lat: 34.04, lon: -118.27 },
    },
  },
  // omelete.com.br, whose company it is.
  ccxp: {
    '2027': {
      from: '2027-12-02',
      to: '2027-12-05',
      at: { city: 'São Paulo', lat: -23.64, lon: -46.63 },
    },
  },
  // comiket.co.jp — C109.
  comiket: {
    '2026': {
      from: '2026-12-29',
      to: '2026-12-31',
      at: { city: 'Tokyo', lat: 35.63, lon: 139.79 },
    },
  },
  // thewaltdisneycompany.com
  d23: {
    '2026': { from: '2026-08-14', to: '2026-08-16' },
    '2027': {
      from: '2027-06-25',
      to: '2027-06-27',
      at: { city: 'Singapore', lat: 1.28, lon: 103.86 },
      called: 'D23 Asia',
    },
  },
  // dragoncon.org
  'dragon-con': {
    '2027': {
      from: '2027-09-02',
      to: '2027-09-06',
      at: { city: 'Atlanta', lat: 33.76, lon: -84.39 },
    },
  },
  // emeraldcitycomiccon.com
  eccc: {
    '2027': {
      from: '2027-03-04',
      to: '2027-03-07',
      at: { city: 'Seattle', lat: 47.61, lon: -122.33 },
    },
  },
  // One evening, and every paper had the winners the next morning.
  'game-awards': { '2026': { from: '2026-12-10', to: '2026-12-10' } },
  // gamescom.global — trade day Aug 26, public through Aug 30. Opening Night
  // Live is the evening of the 25th, which is the day the detector first sees.
  // 2027 is the city of Cologne's own listing.
  gamescom: {
    '2026': { from: '2026-08-26', to: '2026-08-30' },
    '2027': {
      from: '2027-08-23',
      to: '2027-08-29',
      at: { city: 'Cologne', lat: 50.95, lon: 6.98 },
    },
  },
  // mcmcomiccon.com
  'mcm-london': {
    '2026': { from: '2026-05-22', to: '2026-05-24' },
    '2027': {
      from: '2027-05-28',
      to: '2027-05-30',
      at: { city: 'London', lat: 51.51, lon: 0.03 },
    },
  },
  // newyorkcomiccon.com — Javits Center, Thu-Sun.
  nycc: { '2026': { from: '2026-10-08', to: '2026-10-11' } },
  // ReedPop's and Penny Arcade's own releases. There are two a year.
  pax: {
    '2026-09': { from: '2026-09-04', to: '2026-09-07' },
    '2027-04': {
      from: '2027-04-22',
      to: '2027-04-25',
      at: { city: 'Boston', lat: 42.35, lon: -71.05 },
      called: 'PAX East',
    },
    '2027-09': {
      from: '2027-09-03',
      to: '2027-09-06',
      at: { city: 'Seattle', lat: 47.61, lon: -122.33 },
      called: 'PAX West',
    },
  },
  // comic-con.org, the two of them.
  sdcc: {
    '2027': {
      from: '2027-07-22',
      to: '2027-07-25',
      at: { city: 'San Diego', lat: 32.71, lon: -117.16 },
    },
  },
  wondercon: {
    '2027': {
      from: '2027-03-26',
      to: '2027-03-28',
      at: { city: 'Anaheim', lat: 33.8, lon: -117.92 },
    },
  },
  // starwarscelebration.com
  swce: {
    '2027': {
      from: '2027-04-01',
      to: '2027-04-04',
      at: { city: 'Los Angeles', lat: 34.04, lon: -118.27 },
    },
  },
};

const A_DAY = 86_400_000;
const A_MONTH = 31 * A_DAY;

/** The year an edition belongs to, from its slug ('2026', '2026-08') or from any
 *  date inside it. */
const yearOf = (s: string | null | undefined): string =>
  typeof s === 'string' && /^\d{4}/.test(s) ? s.slice(0, 4) : '';

/**
 * The published window for one edition, or null when we do not have one.
 *
 * `edition` is the edition slug where the caller has it (edition pages, hub
 * rows, the Pulse card). The live dossier does not — it reads the current
 * `watched_events` row, which has no edition — so `near` takes any date inside
 * the event instead, normally the detected window's start.
 */
export function publishedWindow(
  slug: string | null | undefined,
  edition?: string | null,
  near?: string | null,
): PublishedWindow | null {
  if (!slug) return null;
  const editions = PUBLISHED_WINDOWS[slug];
  if (!editions) return null;

  if (edition && editions[edition]) return editions[edition];

  // Fall back to the year, but only when it identifies ONE edition. Comiket runs
  // twice a year, so '2026' alone cannot pick between '2026-08' and '2026-12',
  // and guessing would put the wrong dates on the page — the failure this module
  // exists to remove.
  const year = yearOf(edition) || yearOf(near);
  if (!year) return null;
  // And only when it is this one. There are two PAXes a year, and before the
  // spring one's dates were entered the autumn one's were the only ones there
  // were for that year: a day in March must not be told it was in September.
  const day = near && near.length >= 10 ? Date.parse(near) : NaN;
  const matches = Object.entries(editions).filter(
    ([key, w]) =>
      (yearOf(key) === year || w.from.startsWith(year)) &&
      !(Math.abs(Date.parse(w.from) - day) > A_MONTH),
  );
  return matches.length === 1 ? matches[0][1] : null;
}

/** A window plus where it came from — the distinction every caller needs, since
 *  a published end date can be counted down to and an inferred one cannot. */
export interface StatedWindow {
  from: string | null;
  to: string | null;
  /** True only when these are the organiser's dates. */
  published: boolean;
}

/**
 * What to SAY the window is: the published dates when we have them, the detected
 * ones otherwise.
 *
 * Copy uses this. The curve does not — it shades the detected window, because it
 * is a figure about detection and shading anything else would make the evidence
 * disagree with itself.
 */
export function statedWindow(
  slug: string | null | undefined,
  edition: string | null | undefined,
  detected: { from: string | null; to: string | null },
): StatedWindow {
  const published = publishedWindow(slug, edition, detected.from);
  if (published) return { from: published.from, to: published.to, published: true };
  return { from: detected.from, to: detected.to, published: false };
}

/** What day it is where the reader is, as every date here is written. */
export const dayHere = (now: Date): string =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); // prettier-ignore

/** One that has not been held yet, or is being held now. */
export interface Coming {
  slug: string;
  edition: string;
  from: string;
  to: string;
  city: string;
  lat: number;
  lon: number;
  called: string | null;
}

/**
 * What is coming, the soonest first, as of a day (`2026-12-25`). One stays until its last day is
 * over. Only what has been announced: an event nobody has given a date for is not in it.
 */
export function comingUp(today: string): Coming[] {
  return Object.entries(PUBLISHED_WINDOWS)
    .flatMap(([slug, editions]) =>
      Object.entries(editions).flatMap(([edition, { from, to, at, called }]) =>
        at && to >= today ? [{ slug, edition, from, to, ...at, called: called ?? null }] : [],
      ),
    )
    .sort((a, b) => a.from.localeCompare(b.from) || a.slug.localeCompare(b.slug));
}

/** How long there is to go, in the words for it. */
export function untilWords(from: string, to: string, today: string): string {
  const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / A_DAY);
  const left = days(today, from);
  if (left < 0 || (left === 0 && from !== to)) {
    const long = days(from, to) + 1;
    const day = days(from, today) + 1;
    return day === long ? 'Last day today' : `On now, day ${day} of ${long}`;
  }
  if (left === 0) return 'Today';
  if (left === 1) return 'Tomorrow';
  if (left < 21) return `In ${left} days`;
  if (left < 60) return `In ${Math.round(left / 7)} weeks`;
  return `In ${Math.round(left / 30.44)} months`;
}
