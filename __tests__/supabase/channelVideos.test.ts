import { readFileSync } from 'fs';
import { join } from 'path';

// From 30 November to 26 December 2026 no trailer was matched to a film, and the
// job that does it reported success every hour. A failed match has to fail the run.
const src = readFileSync(
  join(__dirname, '../../supabase/functions/sync-channel-videos/index.ts'),
  'utf8',
);

it('answers with an error when matching fails', () => {
  const answer = src.slice(src.lastIndexOf('return json('));
  expect(answer).toMatch(/matchErr \? 500 : 200/);
});
