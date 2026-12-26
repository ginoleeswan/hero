import { andAll, nth, rankWords, saidOf, timesOf } from '../../../src/lib/events/words';

describe('what there is to say about an event', () => {
  it('puts names together the way anybody would', () => {
    expect(andAll([])).toBe('');
    expect(andAll(['Thor'])).toBe('Thor');
    expect(andAll(['Thor', 'Loki'])).toBe('Thor and Loki');
    expect(andAll(['Thor', 'Loki', 'Sif'])).toBe('Thor, Loki and Sif');
  });

  it('says what happened, or else who it was, or else how much there was', () => {
    const faces = [{ name: 'Ken' }, { name: 'Lara Croft' }];
    expect(saidOf({ recap: 'It rained.', faces, announcements: 3 })).toBe('It rained.');
    expect(saidOf({ recap: null, faces, announcements: 3 })).toBe('Ken and Lara Croft had everybody looking them up that week.'); // prettier-ignore
    expect(saidOf({ recap: null, faces: [], announcements: 3 })).toBe('3 announcements from the studios.'); // prettier-ignore
    expect(saidOf({ recap: null, faces: [], announcements: 0 })).toBeNull();
  });

  it('never says that the event is why', () => {
    const said = saidOf({ recap: null, faces: [{ name: 'Ken' }], announcements: 0 });
    expect(said).not.toMatch(/because|thanks to|sent|made/i);
  });

  it('rounds a multiple to what somebody would say', () => {
    expect(timesOf(37.31)).toBe('37×');
    expect(timesOf(6.18)).toBe('6.2×');
    expect(timesOf(7)).toBe('7×');
    expect(timesOf(1042.4)).toBe('1,042×');
  });

  it('counts in order', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(nth)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd']); // prettier-ignore
  });

  it('says where one comes among the others, once there are enough of them', () => {
    expect(rankWords(1, 8)).toBe('The biggest of all 8');
    expect(rankWords(8, 8)).toBe('The quietest of all 8');
    expect(rankWords(5, 8)).toBe('5th biggest of 8');
    expect(rankWords(1, 2)).toBeNull();
    expect(rankWords(null, 8)).toBeNull();
  });
});
