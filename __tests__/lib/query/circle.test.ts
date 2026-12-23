import { getHeroesByIds, getRelatedHeroes } from '../../../src/lib/db/heroes';
import { circleQuery } from '../../../src/lib/query/circle';

jest.mock('../../../src/lib/db/heroes', () => ({
  getHeroesByIds: jest.fn(),
  getRelatedHeroes: jest.fn(),
}));
jest.mock('../../../src/lib/matchmaker/deck', () => ({
  rankCircle: (_kind: string, _about: unknown, people: unknown[]) => people,
}));

const who = (id: string) => ({ id, name: id });
const TIES: Record<string, { id: string }[]> = {
  enemy: [who('joker')],
  ally: [who('alfred'), who('superman')],
  teammate: [who('superman'), who('dolphin')],
};

beforeEach(() => {
  jest.mocked(getHeroesByIds).mockResolvedValue([who('batman')] as never);
  jest
    .mocked(getRelatedHeroes)
    .mockReset()
    .mockImplementation(async (_id, kind) => TIES[kind] as never);
});

it('puts the friends in front of whoever is only on the same team, and nobody twice', async () => {
  const people = await circleQuery('batman', 'teammate').queryFn();
  expect(people.map((p) => p.id)).toEqual(['alfred', 'superman', 'dolphin']);
});

it('has nobody but enemies to fight', async () => {
  const people = await circleQuery('batman', 'enemy').queryFn();
  expect(people.map((p) => p.id)).toEqual(['joker']);
  expect(getRelatedHeroes).toHaveBeenCalledTimes(1);
});
