import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { verdictPrompt } from '../_shared/verdictPrompt.ts';

const GEMINI_KEY = Deno.env.get('GOOGLE_AI_STUDIO_API_KEY') ?? '';
const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// Anybody can call this, signed out included, so it takes two hero ids and nothing
// else. The names and stats come from our own rows: the answer is saved and shown
// to everybody. Older app builds still send names and stats, which are ignored.
interface VerdictRequest {
  heroAId?: string;
  heroBId?: string;
}

/** New verdicts in a day before callers get the plain written-out result instead.
 *  A crawler reached 451 on 22 Dec 2026. */
const DAILY_LIMIT = 600;

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json', ...CORS },
    });

  try {
    const { heroAId, heroBId }: VerdictRequest = await req.json();
    if (!heroAId || !heroBId || heroAId === heroBId) return json({ verdict: null });
    // The smaller id goes first, so A vs B and B vs A share one saved row.
    const [keyA, keyB] = [String(heroAId), String(heroBId)].sort((a, b) => (a <= b ? -1 : 1));

    const sb = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );
    const { data: cached } = await sb
      .from('verdicts')
      .select('verdict')
      .eq('hero_a_id', keyA)
      .eq('hero_b_id', keyB)
      .maybeSingle();
    if (cached?.verdict) return json({ verdict: cached.verdict });

    const { count } = await sb
      .from('verdicts')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', new Date(Date.now() - 86_400_000).toISOString());
    if ((count ?? 0) >= DAILY_LIMIT) return json({ verdict: null });

    const { data: heroes } = await sb
      .from('heroes')
      .select('id, name, intelligence, strength, speed, durability, power, combat')
      .in('id', [keyA, keyB]);
    const heroA = heroes?.find((h) => h.id === keyA);
    const heroB = heroes?.find((h) => h.id === keyB);
    if (!heroA || !heroB) return json({ verdict: null });
    const prompt = verdictPrompt(heroA, heroB);

    const geminiRes = await fetch(`${GEMINI_URL}?key=${GEMINI_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 60, temperature: 0.9 },
      }),
    });

    if (!geminiRes.ok) throw new Error(`Gemini error: ${geminiRes.status}`);

    const geminiData = await geminiRes.json();
    const verdict: string = geminiData.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';

    if (!verdict) throw new Error('Empty Gemini response');

    // Only a real answer is saved, never the fallback the app writes for itself.
    await sb
      .from('verdicts')
      .upsert({ hero_a_id: keyA, hero_b_id: keyB, verdict }, { onConflict: 'hero_a_id,hero_b_id' });

    return new Response(JSON.stringify({ verdict }), {
      headers: { 'Content-Type': 'application/json', ...CORS },
    });
  } catch (err) {
    console.error('[generate-verdict]', err);
    return new Response(JSON.stringify({ verdict: null }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...CORS },
    });
  }
});
