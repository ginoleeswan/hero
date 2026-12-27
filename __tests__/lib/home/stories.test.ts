import type { Campaign, TrendingTitle } from '../../../src/lib/db/trending';
import type { PulseEvent } from '../../../src/lib/home/pulse';
import { agoOf, storiesOf, timesOf } from '../../../src/lib/home/stories';

const pulse = (over: Partial<PulseEvent>) =>
  ({
    kind: 'trailer', eventId: 'e', entityId: 't', headline: 'A film', imageUrl: 'p.jpg', subtype: 'Teaser',
    ageHours: 30, mediaKey: 'key', ...over,
  }) as PulseEvent; // prettier-ignore
const title = (over: Partial<TrendingTitle>) =>
  ({ id: 't', title: 'A film', backdrop_url: 'wide.jpg', overview: 'What it is about.', characters: [], ...over }) as unknown as TrendingTitle; // prettier-ignore

describe('storiesOf', () => {
  it('says what it is and when, with what we know about the film', () => {
    const [lead] = storiesOf([pulse({})], null, [title({})]);
    expect(lead).toMatchObject({
      kind: 'film', kicker: 'New teaser · Yesterday', picture: 'wide.jpg', more: 'What it is about.', trailer: 'key',
    }); // prettier-ignore
  });

  it('puts one with a picture first, and otherwise leaves the order alone', () => {
    const all = storiesOf(
      [pulse({ eventId: '1', imageUrl: null }), pulse({ eventId: '2' }), pulse({ eventId: '3' })],
      null,
      [],
    );
    expect(all.map((s) => s.key)).toEqual(['2', '1', '3']);
  });

  it('leaves out who is being read about and what comics are out', () => {
    expect(storiesOf([pulse({ kind: 'surge' }), pulse({ kind: 'issue' })], null, [])).toEqual([]);
  });

  it('goes to the right year of an event', () => {
    const [lead] = storiesOf(
      [pulse({ kind: 'live_event', entityId: 'comic-con', editionSlug: '2027', statusLabel: 'On now', dayLabel: 'Day 2' })],
      null,
      [],
    ); // prettier-ignore
    expect(lead).toMatchObject({ kind: 'event', id: 'comic-con', edition: '2027', kicker: 'On now, day 2' }); // prettier-ignore
  });

  it('has the film of the moment when nothing has a picture', () => {
    const campaign = { id: 'c', title_id: 't', label: 'Out now', headline: 'Big one', blurb: null, backdrop_url: 'b.jpg', trailer_key: null, characters: [] } as unknown as Campaign; // prettier-ignore
    expect(storiesOf([], campaign, []).map((s) => s.title)).toEqual(['Big one']);
    expect(storiesOf([], null, [])).toEqual([]);
  });
});

it('counts days the way people do', () => {
  expect([2, 25, 60].map(agoOf)).toEqual(['Today', 'Yesterday', '2 days ago']);
});

it('says how many times as many, not a percentage', () => {
  expect([50, 200, 370, 1400].map(timesOf)).toEqual(['1.5×', '3×', '4.7×', '15×']);
});
