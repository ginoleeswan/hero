import { mapRivalryRows, type RivalryRow } from '../../../src/lib/db/heroes/relationships';

const row = (a: string, b: string, cross_universe: boolean): RivalryRow => ({
  a_id: a,
  a_name: a,
  a_image_url: null,
  a_portrait_url: null,
  b_id: b,
  b_name: b,
  b_image_url: null,
  b_portrait_url: null,
  cross_universe,
});

it('does not call two people who have never met rivals', () => {
  const pairs = mapRivalryRows([row('Joker', 'Hulk', true), row('Batman', 'Joker', false)]);
  expect(pairs.map((p) => p.a.name)).toEqual(['Batman']);
});
