import { worthFinding } from '../../scripts/sitemap/worthFinding.cjs';

const nobody = {
  portrait_url: null,
  strength: null,
  fame_score: null,
  issue_count: 3,
  summary: 'Member of the Red Lantern Corps',
  has_description: false,
};

describe('worthFinding', () => {
  it('leaves out a name and a line', () => {
    expect(worthFinding(nobody)).toBe(false);
  });

  it.each([
    ['a painting', { portrait_url: 'https://img.example/a.jpg' }],
    ['power stats', { strength: 0 }],
    ['some fame', { fame_score: 5 }],
    ['twenty comics', { issue_count: 20 }],
    ['enough to read', { summary: 'word '.repeat(20), has_description: true }],
  ])('lists somebody with %s', (_, more) => {
    expect(worthFinding({ ...nobody, ...more })).toBe(true);
  });

  it('wants more than a long line when that is all there is', () => {
    expect(worthFinding({ ...nobody, summary: 'word '.repeat(20) })).toBe(false);
  });
});
