import {
  PUBLISHED_WINDOWS,
  comingUp,
  publishedWindow,
  statedWindow,
  untilWords,
} from '../../../src/lib/events/schedule';

describe('publishedWindow — the few dates we actually know', () => {
  it('resolves an edition by its slug', () => {
    expect(publishedWindow('gamescom', '2026')).toEqual({
      from: '2026-08-26',
      to: '2026-08-30',
    });
  });

  it('falls back to the year of a date inside the event, for the live row', () => {
    // The live dossier reads watched_events, which has no edition slug at all —
    // only the detected window. The detected window is wrong about the DATES
    // (that is the point) but right about the year.
    expect(publishedWindow('gamescom', null, '2026-08-23')).toEqual({
      from: '2026-08-26',
      to: '2026-08-30',
    });
  });

  it('is null for an event, or an edition, nobody has entered', () => {
    expect(publishedWindow('sdcc', '2026')).toBeNull();
    expect(publishedWindow('gamescom', '2019')).toBeNull();
    expect(publishedWindow(null, '2026')).toBeNull();
    expect(publishedWindow('gamescom', null, null)).toBeNull();
  });

  it('refuses to guess when a year holds more than one edition', () => {
    // Comiket runs twice a year. '2026' cannot pick between them, and picking
    // wrongly would put wrong dates on the page — the exact failure this table
    // exists to remove. Simulated rather than asserted against real data, so the
    // guard is tested even before a twice-yearly event is entered.
    const twice = {
      '2026-08': { from: '2026-08-14', to: '2026-08-16' },
      '2026-12': { from: '2026-12-29', to: '2026-12-31' },
    };
    PUBLISHED_WINDOWS.__test_twice = twice;
    try {
      expect(publishedWindow('__test_twice', '2026-08')).toEqual(twice['2026-08']);
      expect(publishedWindow('__test_twice', '2026')).toBeNull();
      // A day inside one of them does say which, and that is not a guess.
      expect(publishedWindow('__test_twice', null, '2026-12-30')).toEqual(twice['2026-12']);
      expect(publishedWindow('__test_twice', null, '2026-10-20')).toBeNull();
    } finally {
      delete PUBLISHED_WINDOWS.__test_twice;
    }
  });
});

describe('statedWindow — published dates win, detection is the fallback', () => {
  it('prefers the organiser over the pageview curve', () => {
    // Gamescom 2026: detected Aug 23-24 from press-day anticipation, published
    // Aug 26-30. The reader is owed the published one.
    expect(statedWindow('gamescom', '2026', { from: '2026-08-23', to: '2026-08-24' })).toEqual({
      from: '2026-08-26',
      to: '2026-08-30',
      published: true,
    });
  });

  it('passes the detected window straight through when there is no entry', () => {
    expect(statedWindow('sdcc', '2026', { from: '2026-07-23', to: '2026-07-25' })).toEqual({
      from: '2026-07-23',
      to: '2026-07-25',
      published: false,
    });
  });
});

describe('two of the same event in a year', () => {
  it('does not give the spring one the dates of the autumn one', () => {
    expect(publishedWindow('pax', '2026', '2026-03-27')).toBeNull();
    expect(publishedWindow('pax', '2026-09', '2026-09-05')?.from).toBe('2026-09-04');
  });
});

describe('comingUp — what has been announced', () => {
  it('has the soonest first and nothing that is over', () => {
    const list = comingUp('2026-12-25');
    expect(list[0]).toMatchObject({ slug: 'comiket', city: 'Tokyo', from: '2026-12-29' });
    expect(list.map((e) => e.from)).toEqual([...list.map((e) => e.from)].sort());
    expect(list.every((e) => e.to >= '2026-12-25')).toBe(true);
  });

  it('keeps one until its last day is over', () => {
    expect(comingUp('2026-12-31')[0].slug).toBe('comiket');
    expect(comingUp('2027-01-01')[0].slug).toBe('angouleme');
  });

  it('is made of real dates, in the right order, in real places', () => {
    for (const { from, to, lat, lon } of comingUp('2000-01-01')) {
      expect(Number.isNaN(Date.parse(from)) || Number.isNaN(Date.parse(to))).toBe(false);
      expect(to >= from).toBe(true);
      expect(Math.abs(lat) < 70 && Math.abs(lon) <= 180).toBe(true);
    }
  });
});

describe('untilWords', () => {
  const said = (today: string) => untilWords('2026-12-29', '2026-12-31', today);
  it.each([
    ['2026-12-25', 'In 4 days'],
    ['2026-12-28', 'Tomorrow'],
    ['2026-12-29', 'On now, day 1 of 3'],
    ['2026-12-31', 'Last day today'],
    ['2026-12-01', 'In 4 weeks'],
    ['2026-08-01', 'In 5 months'],
  ])('on %s it is %s', (today, words) => expect(said(today)).toBe(words));

  it('is only today for one that is over in an evening', () => {
    expect(untilWords('2026-12-10', '2026-12-10', '2026-12-10')).toBe('Today');
  });
});
