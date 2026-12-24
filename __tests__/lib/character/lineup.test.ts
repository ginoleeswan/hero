import { lineup, lineupsOf } from '../../../src/lib/character/lineup';
import { whole } from '../../../src/lib/debate/stand';
import { stands } from '../../../src/lib/debate/stands';
import { nextUp } from '../../../src/lib/character/next';
import type { Group } from '../../../src/lib/character/circle';

const who = (...ids: string[]) => ids.map((id) => ({ id, name: `n${id}` }));
const league = { id: 'jla', name: 'Justice League', members: 188, people: who('69', '644', '720', '38', '370', '423') }; // prettier-ignore

describe('a picture of a team', () => {
  it('is of the others, and never of whoever the page is about', () => {
    const [team] = lineupsOf([league], '644');
    expect(team.people.map((p) => p.id)).not.toContain('644');
    expect(team.people.length).toBeGreaterThan(1);
    expect(team.people.length).toBeLessThanOrEqual(4);
    expect(team.people.every((p) => stands(p.id))).toBe(true);
  });

  it('has somebody else in the next one, for as long as there is anybody else', () => {
    const both = lineupsOf([league, { ...league, id: 'again' }], '644');
    const [one, two] = both.map((t) => t.people.map((p) => p.id));
    const fresh = league.people.map((p) => p.id).filter((id) => id !== '644' && stands(id) && whole(id) && !one.includes(id)); // prettier-ignore
    for (const id of fresh.slice(0, 4)) expect(two).toContain(id);
  });

  it('is not made of one person, or of people nobody has painted', () => {
    expect(lineupsOf([{ ...league, people: who('644', '69') }], '644')).toEqual([]);
    expect(lineupsOf([{ ...league, people: who('x', 'y', 'z') }], '644')).toEqual([]);
  });

  it.each(['left', 'right'] as const)(
    'has every face clear of the one before it, facing %s',
    (looks) => {
      const [w, h, over] = [272, 168, 30];
      const all = lineup(who('69', '644', '720', '370'), { w, h, over, looks });
      expect(all).toHaveLength(4);
      for (const { eyes } of all) {
        expect(eyes).toBeGreaterThan(over);
        expect(eyes).toBeLessThan(h + over);
      }
      // Whoever is further back is a little higher and a little smaller, and never in front.
      const way = looks === 'right' ? 1 : -1;
      const middle = all.map(({ spot }) => spot.x + spot.w / 2);
      for (let i = 1; i < all.length; i++) {
        expect((middle[i] - middle[i - 1]) * way).toBeGreaterThan(0);
        expect(all[i].eyes).toBeLessThanOrEqual(Math.max(all[i - 1].eyes, all[0].eyes));
      }
    },
  );
});

describe('who to go to next', () => {
  const group = (key: Group['key'], ...ids: string[]) => ({ key, people: who(...ids).map((p) => ({ ...p, alignment: 'bad', publisher: null, image_url: null, portrait_url: null, image_md_url: null })) }) as unknown as Group; // prettier-ignore

  it('takes turns, says why, and leaves out whoever the page has already been about', () => {
    const next = nextUp('644', [group('enemy', '370', '423', '208'), group('ally', '69', '720', '38')], [league]); // prettier-ignore
    const ids = next.map((p) => p.id);
    expect(ids).not.toContain('644');
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeLessThanOrEqual(6);
    expect(new Set(next.slice(0, 3).map((p) => p.why)).size).toBe(3);
  });

  it('is nobody when there is nobody', () => {
    expect(nextUp('644', [], [])).toEqual([]);
  });
});
