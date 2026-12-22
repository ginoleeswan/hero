import {
  describeLoad,
  nameList,
  type QuerySnapshot,
} from '../../../../src/components/admin/health/describeLoad';

const q = (key: string, over: Partial<QuerySnapshot> = {}): QuerySnapshot => ({
  key,
  hasData: true,
  fetching: false,
  failed: false,
  updatedAt: Date.UTC(2026, 0, 1, 12),
  ...over,
});
const waiting = { hasData: false, fetching: true };

describe('nameList', () => {
  it('names two and counts the rest', () => {
    expect(nameList(['traffic'])).toBe('traffic');
    expect(nameList(['traffic', 'members'])).toBe('traffic and members');
    expect(nameList(['traffic', 'members', 'posts', 'errors'])).toBe('traffic, members and 2 more');
  });
});

describe('describeLoad', () => {
  it('names what is still loading, the page’s own data before the badge counts', () => {
    const s = describeLoad([q('reportsQueue', waiting), q('trafficOverview', waiting)]);
    expect(s).toEqual({ state: 'loading', text: 'Loading traffic and reports…' });
  });

  it('says a refresh is an update, not a load', () => {
    expect(describeLoad([q('trafficOverview', { fetching: true })]).state).toBe('updating');
  });

  it('reports a failure only when there is nothing to show', () => {
    expect(describeLoad([q('trafficOverview', { failed: true })]).state).toBe('ready');
    expect(describeLoad([q('trafficOverview', { failed: true, hasData: false })])).toEqual({
      state: 'failed',
      text: 'Couldn’t load traffic',
    });
  });

  it('leaves unnamed requests out', () => {
    expect(describeLoad([q('comicvinePing', waiting)])).toEqual({ state: 'ready', text: '' });
  });
});
