import { verdictPrompt } from '../../supabase/functions/_shared/verdictPrompt';

const hulk = { id: '1', name: 'Hulk', strength: 100, durability: 95, speed: 60 };
const flash = { id: '2', name: 'Flash', strength: 40, durability: 50, speed: 100 };

it('names the winner whichever way round the pair arrives', () => {
  for (const p of [verdictPrompt(hulk, flash), verdictPrompt(flash, hulk)]) {
    expect(p).toContain('Hulk beat Flash 2-1');
    expect(p).toContain('Hulk won: strength, durability. Flash won: speed.');
  }
});

it('calls a draw with the real score', () => {
  expect(verdictPrompt(hulk, { ...hulk, id: '3', name: 'She-Hulk' })).toContain(
    'Hulk and She-Hulk tied 0-0',
  );
});
