// src/constants/eventBrands.ts
//
// Marks for the watched real-world events in `watched_events` — the live card in
// the Pulse rail renders one of these instead of leaving a name floating in an
// empty box. Keyed by the SAME slug the table uses, so adding an event row and
// adding its mark are the same lookup.
//
// Every mark is a single-path silhouette that paints with `currentColor`, so the
// caller tints it with the event's own accent and all twenty read as one set.
// That uniformity is deliberate: the sources are a mess of formats, palettes and
// eras (a red square, a blue wordmark, a scanned photo), and dropping them onto
// a dark card in their own colours looked like a sponsor wall. They were each
// rendered, traced back to vector, and flattened — see the design doc for the
// pipeline and the per-mark thresholds it needed.
//
// Provenance, because it matters if these are ever redistributed:
//   * Commons (freely licensed): d23, anime-expo, comiket, gamescom, dc-fandome,
//     ccxp, nintendo-direct, game-awards, summer-game-fest, pax, angouleme
//   * en.wikipedia non-free logo uploads, used nominatively to identify the
//     event they name — the same posture as the existing marvel/dc marks in
//     assets/brands: sdcc, nycc, eccc, dragon-con
//   * `typeset: true` — NO logo exists on any Wikipedia for these, so the mark
//     is our own wordmark in the app's display face. Not the official logo, and
//     it should be replaced if a real one ever becomes available.
import { lazyLogo } from '../lib/lazyLogo';
import { COLORS } from './colors';
import type { FC } from 'react';
import type { SvgProps } from 'react-native-svg';

// Each logo loads on demand on web (its own chunk) — see src/lib/lazyLogo.tsx.
const AngoulemeMark = lazyLogo(() => import('../../assets/brands/events/angouleme.svg'));
const AnimeExpoMark = lazyLogo(() => import('../../assets/brands/events/anime-expo.svg'));
const CcxpMark = lazyLogo(() => import('../../assets/brands/events/ccxp.svg'));
const ComiketMark = lazyLogo(() => import('../../assets/brands/events/comiket.svg'));
const D23Mark = lazyLogo(() => import('../../assets/brands/events/d23.svg'));
const DcFandomeMark = lazyLogo(() => import('../../assets/brands/events/dc-fandome.svg'));
const DragonConMark = lazyLogo(() => import('../../assets/brands/events/dragon-con.svg'));
const EcccMark = lazyLogo(() => import('../../assets/brands/events/eccc.svg'));
const FanExpoCanadaMark = lazyLogo(() => import('../../assets/brands/events/fan-expo-canada.svg'));
const GameAwardsMark = lazyLogo(() => import('../../assets/brands/events/game-awards.svg'));
const GamescomMark = lazyLogo(() => import('../../assets/brands/events/gamescom.svg'));
const LuccaMark = lazyLogo(() => import('../../assets/brands/events/lucca.svg'));
const McmLondonMark = lazyLogo(() => import('../../assets/brands/events/mcm-london.svg'));
const NintendoDirectMark = lazyLogo(() => import('../../assets/brands/events/nintendo-direct.svg'));
const NyccMark = lazyLogo(() => import('../../assets/brands/events/nycc.svg'));
const PaxMark = lazyLogo(() => import('../../assets/brands/events/pax.svg'));
const SdccMark = lazyLogo(() => import('../../assets/brands/events/sdcc.svg'));
const SummerGameFestMark = lazyLogo(
  () => import('../../assets/brands/events/summer-game-fest.svg'),
);
const SwceMark = lazyLogo(() => import('../../assets/brands/events/swce.svg'));
const WonderConMark = lazyLogo(() => import('../../assets/brands/events/wondercon.svg'));

export interface EventBrand {
  /** Matches `watched_events.slug`. */
  slug: string;
  mark: FC<SvgProps>;
  /** viewBox width ÷ height. Callers size by height and derive width from this,
   *  because these range from a near-square badge (sdcc 0.81) to a very wide
   *  wordmark (nintendo-direct 5.67) and a fixed box would crush one or the
   *  other. */
  aspect: number;
  /** Our own wordmark rather than the event's real logo — no public one exists. */
  typeset?: boolean;
  /** The event's own colour, off its own site, where the accent in the table is not it. The
   *  table shares six colours out between twenty events, and a wall of them is mostly teal. */
  light?: string;
  /** How much of its box there is anything in, against the rest of them: a solid square looks
   *  bigger than a thin outline of the same size, so it is drawn smaller. */
  even?: number;
}

export const EVENT_BRANDS: Record<string, EventBrand> = {
  angouleme: { slug: 'angouleme', mark: AngoulemeMark, aspect: 2.24 },
  'anime-expo': {
    slug: 'anime-expo',
    mark: AnimeExpoMark,
    aspect: 1.0,
    light: '#d2232a',
    even: 0.72,
  },
  ccxp: { slug: 'ccxp', mark: CcxpMark, aspect: 0.969, even: 1.12 },
  comiket: { slug: 'comiket', mark: ComiketMark, aspect: 1.654, even: 1.1 },
  d23: { slug: 'd23', mark: D23Mark, aspect: 2.12, light: '#2b5fd9' },
  'dc-fandome': {
    slug: 'dc-fandome',
    mark: DcFandomeMark,
    aspect: 1.724,
    light: '#0f6fdc',
    even: 1.05,
  },
  'dragon-con': {
    slug: 'dragon-con',
    mark: DragonConMark,
    aspect: 1.293,
    light: '#6d3fb0',
    even: 1.15,
  },
  eccc: { slug: 'eccc', mark: EcccMark, aspect: 1.05, even: 1.2 },
  'fan-expo-canada': {
    slug: 'fan-expo-canada',
    mark: FanExpoCanadaMark,
    aspect: 1.698,
    typeset: true,
    even: 0.8,
  },
  'game-awards': { slug: 'game-awards', mark: GameAwardsMark, aspect: 2.94 },
  gamescom: { slug: 'gamescom', mark: GamescomMark, aspect: 4.023, light: '#5b35dc', even: 1.05 },
  lucca: { slug: 'lucca', mark: LuccaMark, aspect: 2.967, typeset: true, even: 0.9 },
  'mcm-london': {
    slug: 'mcm-london',
    mark: McmLondonMark,
    aspect: 1.5,
    typeset: true,
    light: '#ec6500',
    even: 0.74,
  },
  'nintendo-direct': { slug: 'nintendo-direct', mark: NintendoDirectMark, aspect: 5.67 },
  nycc: { slug: 'nycc', mark: NyccMark, aspect: 2.703 },
  pax: { slug: 'pax', mark: PaxMark, aspect: 2.913, light: '#0b74c4', even: 0.86 },
  sdcc: { slug: 'sdcc', mark: SdccMark, aspect: 0.81, even: 0.95 },
  'summer-game-fest': {
    slug: 'summer-game-fest',
    mark: SummerGameFestMark,
    aspect: 1.42,
    light: '#d63a84',
    even: 1.1,
  },
  swce: { slug: 'swce', mark: SwceMark, aspect: 2.414, typeset: true, even: 0.9 },
  wondercon: { slug: 'wondercon', mark: WonderConMark, aspect: 4.077, typeset: true },
};

/** The mark for a watched event, or undefined if we don't have one. Callers must
 *  handle undefined — a new row can land in `watched_events` before its mark
 *  does, and the card falls back to the headline text. */
export function brandForEvent(slug: string | null | undefined): EventBrand | undefined {
  return slug ? EVENT_BRANDS[slug] : undefined;
}

/** Largest size a mark can take inside `maxWidth` × `maxHeight` without
 *  distorting. Fitting to BOTH bounds is the point: these range from a
 *  near-square badge to a 5.67:1 wordmark, so sizing by height alone overflows
 *  the card and sizing by width alone leaves the square ones tiny. */
export function fitMark(
  brand: EventBrand,
  maxWidth: number,
  maxHeight: number,
): { width: number; height: number } {
  // Clamped at zero. Callers derive the box from a measured width, and on the
  // first render — and under static rendering, where there is no viewport at all
  // — that width is 0. The index's tile maths then produced a NEGATIVE cell
  // (floor((0 - gap) / cols)), which reached an <svg> as width="-53" height="-32"
  // and threw for every branded tile on the page. A zero-sized mark draws
  // nothing for one frame; a negative one is an exception per logo.
  const height = Math.max(0, Math.min(maxHeight, maxWidth / brand.aspect));
  return { width: Math.round(height * brand.aspect), height: Math.round(height) };
}

/** What it is lit in: its own colour, then the table's, then ours. */
export const lightOfEvent = (slug: string, accent?: string | null): string =>
  brandForEvent(slug)?.light ?? accent ?? COLORS.orange;

/**
 * How big a mark is to be drawn for it to look as big as the next one: the same AREA, and not
 * the same height. At one height a wide wordmark is a banner beside a square badge that is a
 * stamp. Then no wider and no taller than there is room for.
 */
export function evenMark(
  brand: EventBrand,
  area: number,
  maxWidth: number,
  maxHeight: number,
): { width: number; height: number } {
  const width = Math.sqrt(Math.max(0, area) * (brand.even ?? 1) * brand.aspect);
  return fitMark(brand, Math.min(width, maxWidth), maxHeight);
}
