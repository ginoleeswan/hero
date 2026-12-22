import { lastDays, todayPlan } from '../../../src/lib/profile/today';

const DATE = '2026-12-22'; // a Tuesday
const none = new Set<string>();

describe('todayPlan', () => {
  it('starts with the packet', () => {
    expect(todayPlan({ streak: 0, opened: false, called: false }, '5 h').go?.path).toBe('/play');
    expect(todayPlan({ streak: 4, opened: false, called: false }, '5 h').title).toBe('Make it five'); // prettier-ignore
    expect(todayPlan({ streak: 11, opened: false, called: false }, '5 h').title).toBe('Make it 12');
  });
  it('does not ask for a day that already counts', () => {
    const plan = todayPlan({ streak: 5, opened: false, called: true }, '5 h');
    expect(plan.title).toBe('5 in a row');
    expect(plan.go?.path).toBe('/play');
  });
  it('then has the fight, and then nothing', () => {
    expect(todayPlan({ streak: 1, opened: true, called: false }, '5 h')).toMatchObject({
      title: 'Day one, done',
      go: { path: '/versus' },
    });
    const done = todayPlan({ streak: 2, opened: true, called: true }, '5 h 3 min');
    expect(done.go).toBeNull();
    // Never broken in the middle, over two lines.
    expect(done.line).toContain('5\u00a0h\u00a03\u00a0min');
  });
});

describe('lastDays', () => {
  const marks = (days: ReturnType<typeof lastDays>) =>
    days.map((d) => (d.done ? 'x' : '.')).join('');
  it('ends today', () => {
    const week = lastDays(DATE, { streak: 0, opened: false, called: false }, none);
    expect(week.map((d) => d.label)).toEqual(['W', 'T', 'F', 'S', 'S', 'M', 'Today']);
    expect(marks(week)).toBe('.......');
  });
  it('counts back from yesterday until today is done', () => {
    expect(marks(lastDays(DATE, { streak: 4, opened: false, called: false }, none))).toBe(
      '..xxxx.',
    );
    expect(marks(lastDays(DATE, { streak: 4, opened: true, called: false }, none))).toBe('...xxxx');
  });
  it('has the days opened on this phone too', () => {
    const days = new Set(['2026-12-17']);
    expect(marks(lastDays(DATE, { streak: 1, opened: false, called: true }, days))).toBe('.x....x');
  });
});
