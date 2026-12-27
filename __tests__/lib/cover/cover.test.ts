import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  addDays,
  coverFor,
  coverToday,
  iconFor,
  weekOf,
  whyOf,
} from '../../../src/lib/cover/cover';
import data from '../../../src/lib/cover/covers.json';
import packets from '../../../src/lib/game/packets.json';
import { stands } from '../../../src/lib/debate/stands';
import held from '../../../src/lib/landing/held.json';
import { KIND_FACES, WORLDS } from '../../../src/lib/home/ways';
import { BROWSE_PODS } from '../../../src/components/home/CategoryPodGrid';
import { publisherBySlug } from '../../../src/constants/publishers';

// Only for the list in it: the tiles under the list are not what this is about.
jest.mock('../../../src/components/ui/PressScale', () => ({ PressScale: 'PressScale' }));
jest.mock('../../../src/components/HeroImage', () => ({ HeroImage: 'HeroImage' }));

const people = data.people as unknown as Record<string, [string, string, number]>;

const packetOn = (date: string) => {
  const n = Math.round((Date.parse(date) - Date.parse(packets.first)) / 86_400_000);
  return packets.heroes[packets.order[n % packets.order.length]].id;
};

describe('who is on the cover', () => {
  it('is the same person all day, by the date where you are', () => {
    expect(coverToday(new Date(2026, 11, 27, 0, 1))).toBe('2026-12-27');
    expect(coverToday(new Date(2026, 11, 27, 23, 59))).toBe('2026-12-27');
    expect(coverFor('2026-12-27').name).toBe('Han Solo');
  });

  it('has everybody once before anybody is on it again', () => {
    expect(new Set(data.order).size).toBe(data.order.length);
    expect(data.order.length).toBe(Object.keys(people).length);
    const after = addDays(data.first, data.order.length + 40);
    expect(coverFor(after)).toEqual(coverFor(addDays(data.first, 40)));
  });

  it('never gives the packet away, on the day or either side of it', () => {
    const shipped = Array.from({ length: 365 }, (_, i) => addDays('2026-12-27', i));
    // It has to be somebody who could be on the cover, or this would pass whatever they were.
    expect(shipped.filter((date) => packetOn(date) in people).length).toBeGreaterThan(20);
    const away = shipped.filter((date) =>
      [-1, 0, 1].some((n) => packetOn(addDays(date, n)) === coverFor(date).id),
    );
    expect(away).toEqual([]);
  });

  it('keeps the days that are somebody’s', () => {
    expect(coverFor('2027-05-04').name).toBe('Darth Vader');
    expect(whyOf('2027-05-04')).toBe('Star Wars Day');
    expect(whyOf('2027-05-05')).toBeNull();
  });

  it.each(Object.entries(people))('%s can stand there, and has something to say', (id, person) => {
    const [name, line] = person;
    expect(stands(id)).toBe(true);
    expect(id in held).toBe(false);
    expect(existsSync(join(process.cwd(), 'public/backup/figure', `${id}.avif`))).toBe(true);
    expect(name.length).toBeGreaterThan(1);
    expect(line.length).toBeLessThanOrEqual(100);
    expect(line).toMatch(/[.!?]$/);
  });
});

describe('the week under it', () => {
  const week = weekOf('2026-12-27');

  it('is five days, today, and somebody nobody knows yet', () => {
    expect(week.map((d) => d.label)).toEqual(['Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today', 'Next']);
    expect(week.map((d) => d.number)).toEqual(['22', '23', '24', '25', '26', '27', '28']);
    expect(week[5]).toMatchObject({ when: 'today', long: 'Sunday, December' });
  });

  it('goes over the end of a year', () => {
    expect(weekOf('2027-01-01').map((d) => d.number)).toEqual(['27', '28', '29', '30', '31', '1', '2']); // prettier-ignore
  });
});

describe('the ways in', () => {
  it('has a face for every kind, and each only once', () => {
    expect(BROWSE_PODS.map((p) => p.slug).filter((slug) => !iconFor(KIND_FACES[slug]))).toEqual([]);
    const all = [...Object.values(KIND_FACES), ...WORLDS.map((w) => w.who)];
    expect(new Set(all).size).toBe(all.length);
  });

  it('has a world behind every door, and somebody who can stand in it', () => {
    for (const { slug, who } of WORLDS) {
      expect(publisherBySlug(slug)?.name).toBeTruthy();
      expect(stands(who)).toBe(true);
    }
  });
});
