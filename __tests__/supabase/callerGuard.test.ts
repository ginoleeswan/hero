import { readdirSync, readFileSync, existsSync } from 'fs';
import { join } from 'path';

// A function with no check is open to the internet. Adding one means either
// guarding it or naming it here, with the reason it is safe to leave open.
const OPEN: Record<string, string> = {
  'delete-user': 'acts only on the account whose session it is given',
  'gemini-spend': 'checks is_admin itself',
  'generate-hero-portrait': 'checks is_admin itself',
  'generate-hero-stats': 'checks is_admin itself',
  'generate-verdict': 'visitors need it; takes two ids and has a daily limit',
  'get-comicvine-hero': 'visitors need it; takes one id',
  'get-comicvine-issue': 'visitors need it; takes one id and fetches it once',
  'get-hero-gallery': 'visitors need it; takes one id and fetches it once',
  'tiktok-oauth-callback': 'TikTok calls it; checks a secret state',
};

const DIR = join(__dirname, '../../supabase/functions');
const slugs = readdirSync(DIR).filter((d) => existsSync(join(DIR, d, 'index.ts')));

it.each(slugs.filter((s) => !OPEN[s]))('%s asks who is calling before anything else', (slug) => {
  const src = readFileSync(join(DIR, slug, 'index.ts'), 'utf8');
  const handler = src.slice(src.search(/^(Deno\.)?serve\(/m));
  expect(handler).toMatch(
    /^(Deno\.)?serve\(async \(req(: Request)?\) => \{\s*(if \(req\.method === 'OPTIONS'\)[^\n]*\s*)?if \(!\(await is(Server|Admin)\(req\)\)\) return refused\(\);/,
  );
});

it('lists only functions that exist', () => {
  expect(Object.keys(OPEN).filter((s) => !slugs.includes(s))).toEqual([]);
});
