import {
  buildAddress,
  emptyTable,
  openSide,
  reduce,
  sideOf,
  type Action,
  type Table,
} from '../../../src/lib/matchmaker/builder';
import type { PickedHero } from '../../../src/lib/matchmaker/types';

const hero = (id: string): PickedHero => ({ id, name: id.toUpperCase() });
const heroes = (ids: string) => [...ids].map(hero);
const play = (table: Table, ...actions: Action[]) => actions.reduce(reduce, table);
const picks = (ids: string): Action[] => heroes(ids).map((h) => ({ type: 'pick', hero: h }));
const ids = (list: (PickedHero | null)[]) => list.map((h) => h?.id ?? '-').join('');
/** "ab|c- b": your seats, their seats, whose turn. */
const seen = (t: Table) => `${ids(t.seats.a)}|${ids(t.seats.b)} ${t.turn}`;

describe('picking', () => {
  it('fills your side, passes the turn, then fills theirs', () => {
    const one = play(emptyTable(2), ...picks('ab'));
    expect(seen(one)).toBe('ab|-- b');
    expect(seen(play(one, ...picks('cd')))).toBe('ab|cd b');
  });

  it('never seats anybody twice, on either side', () => {
    const t = play(emptyTable(2), ...picks('abc'));
    for (const again of picks('abc')) expect(reduce(t, again)).toBe(t);
  });

  it('goes to the other side when the one whose turn it is has no room', () => {
    const t = play(emptyTable(1), ...picks('a'), { type: 'turn', side: 'a' });
    expect(openSide(t)).toBe('b');
    expect(seen(play(t, ...picks('b')))).toBe('a|b b');
  });

  it('changes nothing in a full fight', () => {
    const t = play(emptyTable(1), ...picks('ab'));
    expect(openSide(t)).toBeNull();
    expect(play(t, ...picks('c'))).toBe(t);
  });

  it('keeps a side it did not touch as it was', () => {
    const t = play(emptyTable(2), ...picks('ab'));
    expect(play(t, ...picks('c')).a).toBe(t.a);
  });
});

describe('dropping', () => {
  const full = play(emptyTable(3), ...picks('abcdef'));

  it('leaves their own seat empty and gives that side the turn', () => {
    const t = play(full, { type: 'drop', id: 'b' });
    expect(seen(t)).toBe('a-c|def a');
    expect(ids(t.a)).toBe('ac');
  });

  it('puts the next pick in the seat that was given up', () => {
    expect(seen(play(full, { type: 'drop', id: 'e' }, ...picks('x')))).toBe('abc|dxf b');
  });

  it('hands the turn on again once the gap is filled and theirs is open', () => {
    const t = play(emptyTable(2), ...picks('ab'), { type: 'drop', id: 'a' }, ...picks('x'));
    expect(seen(t)).toBe('xb|-- b');
  });

  it('is nothing for somebody who is not there', () => {
    expect(play(full, { type: 'drop', id: 'z' })).toBe(full);
  });
});

describe('changing size', () => {
  it('keeps whoever fits, and drops from the end', () => {
    const t = play(emptyTable(3), ...picks('abcdef'), { type: 'size', size: 2 });
    expect(seen(t)).toBe('ab|de b');
  });

  it('takes away empty seats before people', () => {
    const t = play(emptyTable(3), ...picks('abc'), { type: 'drop', id: 'a' });
    expect(seen(play(t, { type: 'size', size: 2 }))).toBe('bc|-- b');
  });

  it('gives the turn to the first side with room, yours first', () => {
    const t = play(emptyTable(1), ...picks('ab'), { type: 'size', size: 2 });
    expect(seen(t)).toBe('a-|b- a');
    expect(play(t, { type: 'size', size: 2 })).toBe(t);
  });
});

describe('teams, dealing and links', () => {
  it('puts a team in the open seats, leaving out anybody already placed', () => {
    const t = play(emptyTable(3), ...picks('b'), { type: 'team', heroes: heroes('abcde') });
    expect(seen(t)).toBe('bac|--- b');
    expect(seen(play(t, { type: 'team', heroes: heroes('abcde') }))).toBe('bac|de- b');
  });

  it('seats everybody who was dealt', () => {
    const t = play(emptyTable(2), ...picks('a'));
    expect(seen(play(t, { type: 'dealt', a: heroes('b'), b: heroes('cd') }))).toBe('ab|cd a');
    expect(play(t, { type: 'dealt', a: [], b: [] })).toBe(t);
  });

  it('works out the size of a link that does not say, and whose turn it is', () => {
    expect(seen(play(emptyTable(), { type: 'load', a: heroes('ab'), b: heroes('c') }))).toBe(
      'ab|c- b',
    );
    expect(seen(play(emptyTable(), { type: 'load', size: 2, a: heroes('a'), b: [] }))).toBe(
      'a-|-- a',
    );
  });

  it('clears to an empty table of the same size', () => {
    const t = play(emptyTable(2), ...picks('abc'), { type: 'clear' });
    expect(seen(t)).toBe('--|-- a');
    expect(play(t, { type: 'clear' })).toBe(t);
  });

  it('has an address that says who is in it and no more than that', () => {
    expect(buildAddress(emptyTable())).toBe('/compare/pick');
    expect(buildAddress(play(emptyTable(2), ...picks('abc')))).toBe(
      '/compare/pick?size=2&a=a,b&b=c',
    );
    expect(buildAddress(play(emptyTable(1), ...picks(['&'].join(''))))).toBe('/compare/pick?a=%26');
  });

  it('knows whose side somebody is on', () => {
    const t = play(emptyTable(1), ...picks('ab'));
    expect([sideOf(t, 'a'), sideOf(t, 'b'), sideOf(t, 'c')]).toEqual(['a', 'b', null]);
  });
});

describe('what goes on top of the deck', () => {
  const hint = (t: Table) => (t.hint ? `${t.hint.kind} ${t.hint.hero.id}` : null);

  it('is allies while a side fills up, then enemies when the turn passes', () => {
    const t = play(emptyTable(2), ...picks('a'));
    expect(hint(emptyTable(2))).toBeNull();
    expect(hint(t)).toBe('teammate a');
    expect(hint(play(t, ...picks('b')))).toBe('enemy a');
  });

  it('stays the same for as long as the turn does', () => {
    const t = play(emptyTable(3), ...picks('abc'));
    const later = play(t, ...picks('de'));
    expect(later.hint).toBe(t.hint);
  });

  it('goes with the person it was about', () => {
    const t = play(emptyTable(3), ...picks('ab'), { type: 'drop', id: 'a' });
    expect(hint(t)).toBe('teammate b');
  });
});
