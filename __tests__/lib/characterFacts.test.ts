// This module exists because the two halves of the character screen disagreed
// about what counts as a real value, and 426 characters showed a literal
// "No alter egos found." on native as a result. The cases below are the ones
// that were actually reaching users.
import { isPresentableFact, cleanFact, JUNK_FACT_VALUES } from '../../src/lib/characterFacts';

describe('isPresentableFact', () => {
  it('keeps real values', () => {
    expect(isPresentableFact('Bruce Wayne')).toBe(true);
    expect(isPresentableFact('Gotham City')).toBe(true);
    // A real fact that merely looks like a placeholder.
    expect(isPresentableFact('Unknown Soldier')).toBe(true);
  });

  it('rejects the empty cases', () => {
    expect(isPresentableFact(null)).toBe(false);
    expect(isPresentableFact(undefined)).toBe(false);
    expect(isPresentableFact('')).toBe(false);
    expect(isPresentableFact('   ')).toBe(false);
  });

  it.each([...JUNK_FACT_VALUES])('rejects the placeholder %p', (junk) => {
    expect(isPresentableFact(junk)).toBe(false);
  });

  it('rejects placeholders regardless of case or padding', () => {
    // The native half compared exact strings, so ' Unknown ' and 'NONE' slipped
    // through even where the value itself was recognised.
    expect(isPresentableFact('  Unknown  ')).toBe(false);
    expect(isPresentableFact('NONE')).toBe(false);
    expect(isPresentableFact('N/A')).toBe(false);
    expect(isPresentableFact('No Alter Egos Found.')).toBe(false);
  });

  it('rejects punctuation-only leftovers', () => {
    // These come from joining two empty values, e.g. height "– / –".
    expect(isPresentableFact('-')).toBe(false);
    expect(isPresentableFact('–')).toBe(false);
    expect(isPresentableFact(' / ')).toBe(false);
    expect(isPresentableFact('- / -')).toBe(false);
  });
});

describe('cleanFact', () => {
  it('trims what it keeps', () => {
    expect(cleanFact('  Bruce Wayne  ')).toBe('Bruce Wayne');
  });

  it('returns null for anything not worth showing', () => {
    expect(cleanFact('Unknown')).toBeNull();
    expect(cleanFact('')).toBeNull();
    expect(cleanFact(null)).toBeNull();
  });
});

// The four modules below each carried their own copy of the placeholder list,
// and they had fallen out of step — missingFields.ts still claimed in a comment
// to match the character screen while knowing only half its sentinels, so a
// field the reader saw hidden was never offered for contribution. These assert
// the shared definition actually reaches them.
describe('every consumer agrees on what counts as blank', () => {
  it('inline-edit "is this field missing?" matches the character screen', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { isBlankValue } = require('../../src/lib/contribute/missingFields');
    for (const junk of ['Unknown', 'None', 'N/A', '-', 'null', '  ']) {
      expect(isBlankValue(junk)).toBe(true);
    }
    expect(isBlankValue('Gotham City')).toBe(false);
  });
});

it('does not count nothing at all as a size, or a label as an answer', () => {
  for (const blank of [
    '0 cm',
    '- lb',
    '- lb / 0 kg',
    '0 kg',
    'Place of birth unknown',
    'Base of operations unknown',
  ])
    // prettier-ignore
    expect(isPresentableFact(blank)).toBe(false);
  for (const fact of ['178 cm', '100 kg', "10'0", 'The Unknown', 'Unknown Soldier'])
    expect(isPresentableFact(fact)).toBe(true);
});

it('answers a long, odd value at once', () => {
  // The first version of the "0 cm" rule doubled its work with every repeat.
  // At this length it would never have finished.
  const started = Date.now();
  expect(isPresentableFact(`${'-m '.repeat(5000)}x`)).toBe(true);
  expect(isPresentableFact('-m '.repeat(5000))).toBe(false);
  expect(Date.now() - started).toBeLessThan(1000);
});
