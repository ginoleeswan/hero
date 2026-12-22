import { readParams } from '../../../src/lib/matchmaker/params';
import { askFor, sideName } from '../../../src/lib/matchmaker/words';

const nobody = { a: null, b: null };

describe('what the fight builder asks', () => {
  it('names whoever was just picked', () => {
    expect(askFor({ size: 1, turn: 'a', open: 1, captain: nobody })).toBe('Pick your fighter');
    expect(askFor({ size: 1, turn: 'b', open: 1, captain: { a: 'Aquaman', b: null } })).toBe(
      'Who does Aquaman fight?',
    );
    expect(askFor({ size: 1, turn: 'a', open: 1, captain: { a: null, b: 'Joker' } })).toBe(
      'Who fights Joker?',
    );
  });

  it('counts down a team', () => {
    const captain = { a: 'Storm', b: null };
    expect(askFor({ size: 3, turn: 'a', open: 3, captain: nobody })).toBe('Pick your team');
    expect(askFor({ size: 3, turn: 'a', open: 2, captain })).toBe('Two more for your team');
    expect(askFor({ size: 3, turn: 'b', open: 3, captain })).toBe('Now pick their team');
    expect(askFor({ size: 3, turn: 'b', open: 1, captain })).toBe('One more for their team');
  });

  it('calls a side by its captain', () => {
    expect(sideName([])).toBe('');
    expect(sideName(['Storm'])).toBe('Storm');
    expect(sideName(['Storm', 'Rogue'])).toBe('Team Storm');
  });
});

describe('the address of a fight being put together', () => {
  it('opens on one against one', () => {
    expect(readParams({})).toEqual({ size: 1, a: [], b: [] });
  });
  it('still understands how the Arena asks for teams', () => {
    expect(readParams({ mode: 'team' }).size).toBe(3);
  });
  it('makes room for everybody it names', () => {
    expect(readParams({ size: '2', a: '1,2,3', b: '4' })).toEqual({
      size: 3,
      a: ['1', '2', '3'],
      b: ['4'],
    });
  });
  it.each(['0', '6', '2.5x', 'many', ''])('shrugs at a size of "%s"', (size) => {
    expect(readParams({ size }).size).toBe(1);
  });
});
