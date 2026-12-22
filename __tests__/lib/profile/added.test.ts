import type { MyContribution } from '../../../src/lib/db/contributions';
import { addedLine, groupAdded } from '../../../src/lib/profile/added';

let id = 0;
const edit = (hero: string, more: Partial<MyContribution> = {}): MyContribution => ({
  id: (id += 1),
  hero_id: hero,
  hero_name: hero.toUpperCase(),
  kind: 'field',
  target_field: 'publisher',
  new_value: 'The Muppets',
  status: 'approved',
  reject_reason: null,
  created_at: '2026-08-01T00:00:00Z',
  ...more,
});

describe('groupAdded', () => {
  it('says the same thing done to many once', () => {
    const [group, ...rest] = groupAdded([edit('a'), edit('b'), edit('c')]);
    expect(rest).toHaveLength(0);
    expect(group.title).toBe('The Muppets');
    expect(group.line).toBe('Publisher of 3 characters');
    expect(group.heroes.map((h) => h.name)).toEqual(['A', 'B', 'C']);
  });
  it('puts different answers to one question together', () => {
    const born = (hero: string, new_value: string) =>
      edit(hero, { target_field: 'place_of_birth', new_value });
    const [group, ...rest] = groupAdded([born('a', 'Paris'), born('b', 'Rome')]);
    expect(rest).toHaveLength(0);
    expect(group.title).toBe('Place of birth');
    expect(group.line).toBe('For 2 characters');
  });
  it('has a character once, however many times they were edited', () => {
    expect(groupAdded([edit('a'), edit('a')])[0].heroes).toHaveLength(1);
  });
  it('keeps what is waiting apart, and first', () => {
    const groups = groupAdded([edit('a'), edit('b'), edit('c', { status: 'pending' })]);
    expect(groups.map((g) => g.title)).toEqual(['Publisher', 'The Muppets']);
    expect(groups[0].line).toBe('For 1 character · Waiting to be checked');
  });
  it('never uses a paragraph as a heading', () => {
    const origin = { target_field: 'origin', new_value: 'Born. '.repeat(20) };
    expect(groupAdded([edit('a', origin), edit('b', origin)])[0].title).toBe('Origin');
  });
  it('has nothing to say about nothing', () => expect(groupAdded([])).toEqual([]));
});

it('only counts what went in', () => {
  expect(addedLine([edit('a', { status: 'pending' })])).toMatch(/checked/);
  expect(addedLine([edit('a')])).toMatch(/^1 edit /);
  expect(addedLine([edit('a'), edit('b')])).toMatch(/^2 edits /);
});
