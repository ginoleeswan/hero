import { clashFor, clashSlug } from '../../../src/lib/clash/clash';
import type { PacketData } from '../../../src/lib/game/packets';
import raw from '../../../src/lib/game/packets.json';
import {
  buildWeek,
  clashDateInWeek,
  clashResult,
  playedIn,
  weekDates,
  weekLine,
  type WeekInput,
} from '../../../src/lib/week/week';

const packets = raw as unknown as PacketData;
const TODAY = '2026-12-22';
const face = (id: string) => ({ id, name: id.toUpperCase() });
const base: WeekInput = { today: TODAY, packets, album: {}, clashes: {}, debates: [] };
const debates = weekDates(TODAY).map((date) => ({
  date,
  a: face('a'),
  b: face('b'),
  picked: null as string | null,
}));

describe('the days', () => {
  it('runs back seven days from today, over a month end', () => {
    expect(weekDates('2027-01-02')).toEqual([
      '2027-01-02',
      '2027-01-01',
      '2026-12-31',
      '2026-12-30',
      '2026-12-29',
      '2026-12-28',
      '2026-12-27',
    ]);
  });

  it('names today and yesterday, then the weekday', () => {
    expect(buildWeek(base).map((d) => d.name)).toEqual([
      'Today',
      'Yesterday',
      'Sunday',
      'Saturday',
      'Friday',
      'Thursday',
      'Wednesday',
    ]);
  });
});

describe('an empty week', () => {
  const week = buildWeek({ ...base, debates });

  it('has every slot open and playable', () => {
    expect(playedIn(week)).toBe(0);
    expect(week.every((d) => d.slots.length === 3)).toBe(true);
    expect(week[0].slots.map((s) => s.href)).toEqual([
      '/play',
      '/versus/team/today',
      '/compare/a/b',
    ]);
    expect(week[3].slots[0].href).toBe('/play?date=2026-12-19');
  });

  // The packet's slot must not say who is in it.
  it('keeps the packet sealed', () => {
    for (const day of week) {
      const [packet] = day.slots;
      expect(packet.faces).toEqual([]);
      expect(packet.label).not.toContain(packet.packet?.name ?? 'nobody');
    }
  });

  it('explains itself', () => {
    expect(weekLine(week)).toMatch(/^Three games a day/);
  });
});

describe('playing', () => {
  it('sticks the hero you named, and only their outline if they got away', () => {
    const album = {
      [TODAY]: { heroId: 'x', finish: 'gold' as const },
      '2026-12-21': { heroId: 'y', finish: null },
    };
    const [today, yesterday] = buildWeek({ ...base, album });
    expect(today.slots[0]).toMatchObject({ done: true, finish: 'gold', packet: null });
    expect(yesterday.slots[0]).toMatchObject({ done: false, away: true, note: 'Got away' });
  });

  it('says which side you took in a finished battle, and nothing for half of one', () => {
    const squads = clashFor(TODAY);
    const whole = { side: 1 as const, picks: [0, 1, 2, 3, 4] };
    const [today] = buildWeek({ ...base, clashes: { [TODAY]: whole } });
    const slot = today.slots.find((s) => s.game === 'battle');
    expect(slot?.done).toBe(true);
    expect(slot?.mine).toBe(1);
    expect(slot?.faces.map((f) => f.id)).toEqual(squads.map((s) => s.fighters[0].id));
    expect(slot?.faces.every((f) => f.art)).toBe(true);
    expect(slot?.note).toMatch(/^(Won|Lost|Drew) \d–\d$/);
    expect(clashResult(squads, { side: 1, picks: [0, 1] })).toBeNull();
    expect(clashResult(squads, { side: 0, picks: [0, 1, 2, 3, 9] })).toBeNull();
  });

  it('lights whoever you said would win', () => {
    const voted = [{ ...debates[0], picked: 'b' }];
    const slot = buildWeek({ ...base, debates: voted })[0].slots[2];
    expect(slot).toMatchObject({ done: true, note: 'B', mine: 1, faces: [face('a'), face('b')] });
  });

  it('marks a day with all three, and counts down what is left', () => {
    const input: WeekInput = {
      ...base,
      album: { [TODAY]: { heroId: 'x', finish: 'plain' } },
      clashes: { [TODAY]: { side: 0, picks: [0, 1, 2, 3, 4] } },
      debates: debates.map((d, i) => (i === 0 ? { ...d, picked: 'a' } : d)),
    };
    const week = buildWeek(input);
    expect(week[0].full).toBe(true);
    expect(week[1].full).toBe(false);
    expect(weekLine(week)).toBe('All done today. The gaps are still open.');
    expect(weekLine(buildWeek({ ...input, debates }))).toBe('One left today.');
  });
});

it('still shows the other games when the packets or the debates will not load', () => {
  const week = buildWeek({ ...base, packets: null });
  expect(week.every((d) => d.slots.length === 1 && d.slots[0].game === 'battle')).toBe(true);
  expect(week.some((d) => d.full)).toBe(false);
});

it('finds the day a battle belongs to, so it can still be filled in', () => {
  expect(clashDateInWeek(clashSlug(clashFor('2026-12-19')), TODAY)).toBe('2026-12-19');
  expect(clashDateInWeek(clashSlug(clashFor('2026-12-28')), TODAY)).toBeNull();
});
