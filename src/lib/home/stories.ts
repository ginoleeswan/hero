// What has happened, from the same ranked feed the old rail was made of: the biggest of it
// first, and then a few more.
import type { Campaign, TrendingTitle, TrendingTitleCharacter } from '../db/trending';
import type { PulseEvent } from './pulse';

export interface Story {
  key: string;
  kind: 'event' | 'film';
  /** What it goes to: an event's slug or a title. */
  id: string;
  /** Which year of an event. */
  edition: string | null;
  /** What sort of thing it is, and when. */
  kicker: string;
  title: string;
  /** The rest of it, for the one at the top. */
  more: string | null;
  picture: string | null;
  trailer: string | null;
  /** Everybody in it that has a page. */
  cast: TrendingTitleCharacter[];
}

const HOURS = 24;

/** "Today", "Yesterday", "3 days ago". Nothing is news for longer than two weeks. */
export function agoOf(hours: number): string {
  const days = Math.floor(hours / HOURS);
  if (days < 1) return 'Today';
  return days === 1 ? 'Yesterday' : `${days} days ago`;
}

/** Nobody thinks in percentages of a normal week. */
export function timesOf(spikePct: number): string {
  const times = 1 + spikePct / 100;
  if (times >= 10) return `${Math.round(times)}×`;
  return `${times.toFixed(1).replace(/\.0$/, '')}×`;
}

function storyOf(e: PulseEvent, titles: Map<string, TrendingTitle>): Story | null {
  const base = { key: e.eventId, id: e.entityId, edition: null, more: null, trailer: null, cast: [] }; // prettier-ignore
  if (e.kind === 'live_event') {
    return {
      ...base,
      kind: 'event',
      edition: e.editionSlug ?? null,
      kicker: [e.statusLabel ?? 'On now', e.dayLabel?.toLowerCase()].filter(Boolean).join(', '),
      title: e.headline,
      picture: e.imageUrl,
    };
  }
  if (e.kind === 'trailer') {
    const film = titles.get(e.entityId);
    return {
      ...base,
      kind: 'film',
      kicker: `New ${(e.subtype ?? 'trailer').toLowerCase()} · ${agoOf(e.ageHours)}`,
      title: e.headline,
      more: film?.overview ?? null,
      picture: film?.backdrop_url ?? e.imageUrl,
      trailer: e.mediaKey,
      cast: film?.characters ?? [],
    };
  }
  // Who is being read about, and what comics are out, have shelves of their own.
  return null;
}

export function storiesOf(
  events: PulseEvent[],
  campaign: Campaign | null,
  films: TrendingTitle[],
  most = 5,
): Story[] {
  const titles = new Map(films.map((t) => [t.id, t]));
  const all = events.flatMap((e) => storyOf(e, titles) ?? []);
  // It is half of it a picture.
  const at = all.findIndex((s) => s.picture);
  const lead = all[at];
  const rest = all.filter((_, i) => i !== at);
  if (lead) return [lead, ...rest].slice(0, most);
  if (!campaign?.title_id) return rest.slice(0, most);
  return [
    {
      key: campaign.id,
      kind: 'film' as const,
      id: campaign.title_id,
      edition: null,
      kicker: campaign.label,
      title: campaign.headline,
      more: campaign.blurb,
      picture: campaign.backdrop_url,
      trailer: campaign.trailer_key,
      cast: campaign.characters,
    },
    ...rest,
  ].slice(0, most);
}
