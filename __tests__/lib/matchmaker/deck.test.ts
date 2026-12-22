import { deckRows, deckSections, rankCircle } from '../../../src/lib/matchmaker/deck';
import type { Hint } from '../../../src/lib/matchmaker/builder';
import type { PickedHero } from '../../../src/lib/matchmaker/types';

const hero = (id: string, art: string | null = `https://x.test/${id}.jpg`): PickedHero => ({
  id,
  name: id.toUpperCase(),
  portrait_url: art,
});
const heroes = (ids: string) => [...ids].map((id) => hero(id));
const all = { query: '', filter: 'all' } as const;
const about = (kind: Hint['kind']): Hint => ({ kind, hero: hero('a') });
const ids = (list: PickedHero[]) => list.map((h) => h.id).join('');

describe('deckSections', () => {
  it('is simply everybody, without a heading, until somebody is picked', () => {
    const [only, ...rest] = deckSections({
      shown: all,
      everybody: heroes('abc'),
      hint: null,
      circle: [],
    });
    expect(rest).toEqual([]);
    expect(only).toMatchObject({ key: 'all', label: null });
  });

  it('puts enemies on top, and nobody in it twice', () => {
    const [top, rest] = deckSections({
      shown: all,
      everybody: heroes('abcdefg'),
      hint: about('enemy'),
      circle: heroes('cxacy'),
    });
    expect(top.key).toBe('enemy:a');
    expect(top.label).toBe('A’s enemies');
    expect(ids(top.heroes)).toBe('cxy');
    expect(ids(rest.heroes)).toBe('abdefg');
    expect(rest.label).toBe('Everybody else');
  });

  it('shows eight at most, and only people with a picture', () => {
    const [top] = deckSections({
      shown: all,
      everybody: [],
      hint: about('teammate'),
      circle: [hero('0', null), ...heroes('bcdefghijk')],
    });
    expect(ids(top.heroes)).toBe('bcdefghi');
    expect(top.label).toBe('A’s allies');
  });

  it('leaves it out when there are too few of them, or when something was asked for', () => {
    const with_ = (shown: Parameters<typeof deckSections>[0]['shown'], circle: string) =>
      deckSections({
        shown,
        everybody: heroes('abc'),
        hint: about('enemy'),
        circle: heroes(circle),
      }).map((s) => s.key);
    expect(with_(all, 'xyxa')).toEqual(['all']);
    expect(with_({ query: '', filter: 'dc' }, 'xyz')).toEqual(['filter:dc']);
    expect(with_({ query: 'ba', filter: 'all' }, 'xyz')).toEqual(['search:ba']);
  });
});

describe('deckRows', () => {
  const section = (key: string, label: string | null, who: string) => ({
    key,
    label,
    heroes: heroes(who),
  });
  const drawn = (rows: ReturnType<typeof deckRows>) =>
    rows.map((r) => (r.kind === 'title' ? `# ${r.label}` : ids(r.heroes)));

  it('ends a section on a full row, and starts the next with whoever is over', () => {
    const rows = deckRows([section('x', 'Top', 'abcdefgh'), section('y', 'Rest', 'ijk')], 5);
    expect(drawn(rows)).toEqual(['# Top', 'abcde', '# Rest', 'fghij', 'k']);
  });

  it('never leaves a section with nobody in it', () => {
    const rows = deckRows([section('x', 'Top', 'abc'), section('y', 'Rest', 'de')], 5);
    expect(drawn(rows)).toEqual(['# Top', 'abc', '# Rest', 'de']);
  });

  it('counts people in the order they are dealt', () => {
    const rows = deckRows([section('x', 'Top', 'abcd'), section('y', 'Rest', 'efg')], 2);
    expect(rows.flatMap((r) => (r.kind === 'row' ? [r.at] : []))).toEqual([0, 2, 4, 6]);
  });
});

describe('rankCircle', () => {
  const known = (id: string, alignment: string | null, publisher: string) => ({
    ...hero(id),
    alignment,
    publisher,
  });
  const hal = known('h', 'good', 'DC Comics');
  const people = [
    known('superman', 'good', 'DC'),
    known('doom', 'bad', 'Marvel'),
    known('joker', 'bad', 'DC Comics'),
  ];
  const names = (list: { id: string }[]) => list.map((h) => h.id);

  it('leads with villains out of the same stories for a hero’s enemies', () => {
    expect(names(rankCircle('enemy', hal, people))).toEqual(['joker', 'superman', 'doom']);
  });

  it('has nobody from the other side among their allies', () => {
    expect(names(rankCircle('teammate', hal, people))).toEqual(['superman']);
  });

  it('leaves them as they came when it does not know who they are about', () => {
    expect(names(rankCircle('enemy', undefined, people))).toEqual(names(people));
  });
});
