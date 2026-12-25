import { partAt, partsOf } from '../../../src/lib/landing/parts';
import { LEADS } from '../../../src/lib/landing/leads';
import { poseAt } from '../../../src/lib/landing/scroll';
import { PART, SCREENS, STARTS, storyLayout, WHEN } from '../../../src/lib/landing/story';

describe('which part of the story they are at', () => {
  it('is the last one that has started', () => {
    expect(partAt([0, 1, 2.5], 0)).toBe(0);
    expect(partAt([0, 1, 2.5], 1)).toBe(1);
    expect(partAt([0, 1, 2.5], 2.4)).toBe(1);
    expect(partAt([0, 1, 2.5], 9)).toBe(2);
  });

  it('starts them in order, one for everything there is to say', () => {
    expect([...STARTS]).toEqual([...STARTS].sort((a, b) => a - b));
    expect(STARTS).toHaveLength(PART.all + 1);
    expect(STARTS[PART.all]).toBeLessThan(SCREENS);
  });

  it('goes from one to the next, and straight over the ones they flicked past', () => {
    const parts = partsOf();
    const then = jest.fn();
    const stop = parts.watch(then);
    parts.see(0, true);
    expect(then).not.toHaveBeenCalled();
    // Both of them at the join, and it is the one they have got to.
    parts.see(1, true);
    expect(parts.now()).toBe(1);
    parts.see(0, false);
    parts.see(1, false);
    expect(parts.now()).toBe(1);
    parts.see(5, true);
    expect(parts.now()).toBe(5);
    expect(then).toHaveBeenCalledTimes(2);
    stop();
    parts.see(5, false);
    parts.see(2, true);
    expect(then).toHaveBeenCalledTimes(2);
  });

  it('goes back at a join when they turn round on it', () => {
    const parts = partsOf();
    parts.see(1, true);
    parts.see(2, true);
    parts.see(2, false);
    expect(parts.now()).toBe(1);
  });
});

describe('stopping anywhere in it', () => {
  it.each(LEADS.map((lead) => [lead.name, lead] as const))(
    'never leaves %s on their own while it is about who they know',
    (_name, lead) => {
      const { web } = storyLayout({ lead, width: 390, height: 844, top: 64 })!;
      for (let at = WHEN.ties[0]; at < WHEN.films[0]; at += 0.02) {
        const others = Math.max(...web.knots.map(({ keys }) => poseAt(keys, at).o));
        expect([at.toFixed(2), others >= 0.3]).toEqual([at.toFixed(2), true]);
      }
    },
  );

  it('has somebody new to name before it has stopped naming the last one', () => {
    const { web } = storyLayout({ lead: LEADS[0], width: 390, height: 844, top: 64 })!;
    web.said.slice(1).forEach(({ from }, i) => {
      expect(web.said[i].to).toBeGreaterThanOrEqual(from - 0.01);
    });
  });
});
