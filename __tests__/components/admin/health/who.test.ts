import {
  evidenceText,
  groupOf,
  othersText,
  whyText,
} from '../../../../src/components/admin/health/domains/audience/who';
import type { Who } from '../../../../src/lib/db/traffic';

const none = { people: 0, unsure: 0, you: 0, bots: 0 };

describe('who', () => {
  it('sorts every kind of visitor into a group', () => {
    expect(groupOf('member')?.key).toBe('people');
    expect(groupOf('person')?.key).toBe('people');
    expect(groupOf('unsure')?.key).toBe('unsure');
    expect(groupOf('you')?.key).toBe('you');
    expect(groupOf('bot')?.key).toBe('bots');
    expect(groupOf(undefined)).toBeNull();
  });

  it('says the reason in words, and an unknown one as it is', () => {
    expect(whyText('headless-browser')).toBe('Automated browser');
    expect(whyText('some-new-rule')).toBe('some new rule');
    expect(whyText(null)).toBe('');
  });

  it('names only those who were there besides people', () => {
    expect(othersText(none)).toBe('');
    expect(othersText({ people: 3, unsure: 2, you: 1, bots: 1 })).toBe(
      '2 can’t tell · you · 1 bot',
    );
    expect(othersText({ ...none, bots: 1200 })).toBe(`${(1200).toLocaleString()} bots`);
  });

  it('says what makes us sure', () => {
    const who = { ...none, members: 1, touched: 0, browsed: 4 } as Who;
    expect(evidenceText(who)).toBe('1 with an account · 4 opened several pages');
  });
});
