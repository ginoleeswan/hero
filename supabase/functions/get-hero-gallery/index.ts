import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const COMICVINE_API_KEY = Deno.env.get('COMICVINE_API_KEY') ?? '';
const COMICVINE_BASE = 'https://comicvine.gamespot.com/api';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS_HEADERS },
  });

const OK = { ok: true };
const FAIL = { ok: false };

interface ImageRow {
  hero_id: string;
  url: string;
  source: string;
  caption: string | null;
  issue_id: string | null;
  sort_order: number;
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });

  try {
    const { heroId } = (await req.json()) as { heroId: string };
    if (!heroId) return json({ error: 'heroId required' }, 400);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );
    // Anybody can open a character page, so the ComicVine id comes from our own row:
    // one from the caller could hang another character's pictures here.
    const { data: hero } = await supabase
      .from('heroes')
      .select('comicvine_id, gallery_enriched_at')
      .eq('id', heroId)
      .maybeSingle();
    if (!hero?.comicvine_id) return json({ error: 'Hero not found' }, 404);
    if (hero.gallery_enriched_at) return json(OK);
    const numericId = String(hero.comicvine_id).replace(/^4005-/, '');

    // One character call: primary image + every issue credit ({id, name, api_detail_url}).
    const charParams = new URLSearchParams({
      api_key: COMICVINE_API_KEY,
      format: 'json',
      field_list: 'image,issue_credits',
    });
    const charRes = await fetch(`${COMICVINE_BASE}/character/4005-${numericId}/?${charParams}`);
    // ComicVine returns 420 ("entity throttled") when the API key is rate-limited.
    // If even the character call is throttled we got nothing — bail WITHOUT setting
    // the sentinel so the hero is retried on a later view, rather than being pinned
    // as "enriched" with an empty gallery forever.
    if (charRes.status === 420) return json({ ok: false, throttled: true });
    const charJson = charRes.ok ? await charRes.json() : {};
    const results = charJson.results ?? {};

    const rows: ImageRow[] = [];

    // Primary character image → the lead "artwork of the character".
    const primaryUrl: string | null =
      ((results.image as Record<string, unknown>)?.super_url as string) ??
      ((results.image as Record<string, unknown>)?.original_url as string) ??
      null;
    if (primaryUrl) {
      rows.push({
        hero_id: heroId,
        url: primaryUrl,
        source: 'comicvine_primary',
        caption: null,
        issue_id: null,
        sort_order: 0,
      });
    }

    // Cover art from the first 40 appearances.
    const credits: Array<Record<string, unknown>> = Array.isArray(results.issue_credits)
      ? results.issue_credits
      : [];
    const first40 = credits.slice(0, 40);
    let coverThrottled = false;
    const covers = await Promise.all(
      first40.map(async (credit, i) => {
        const apiDetailUrl =
          typeof credit.api_detail_url === 'string' ? credit.api_detail_url : null;
        if (!apiDetailUrl) return null;
        try {
          const params = new URLSearchParams({
            api_key: COMICVINE_API_KEY,
            format: 'json',
            field_list: 'image,name,issue_number,cover_date',
          });
          const res = await fetch(`${apiDetailUrl}?${params}`);
          if (res.status === 420) coverThrottled = true;
          if (!res.ok) return null;
          const data = (await res.json()).results ?? {};
          const img = data.image as Record<string, unknown> | undefined;
          const url: string | null =
            ((img?.original_url as string) ?? (img?.medium_url as string)) ?? null;
          if (!url) return null;
          return {
            hero_id: heroId,
            url,
            source: 'comicvine_cover',
            caption: typeof data.name === 'string' ? data.name : null,
            issue_id: credit.id != null ? String(credit.id) : null,
            sort_order: i + 1,
          } as ImageRow;
        } catch {
          return null;
        }
      }),
    );
    for (const c of covers) if (c) rows.push(c);

    // When we fetched a fresh, non-throttled cover set, replace THIS hero's old
    // comicvine_cover rows first (scoped delete) so a resolution change (e.g. the
    // medium_url backfill → original_url) refreshes in place instead of leaving
    // both URLs behind the (hero_id, url) unique constraint. Skip when throttled
    // or empty so we never wipe a good gallery for nothing.
    const freshCovers = !coverThrottled && rows.some((r) => r.source === 'comicvine_cover');
    if (freshCovers) {
      await supabase
        .from('hero_images')
        .delete()
        .eq('hero_id', heroId)
        .eq('source', 'comicvine_cover');
    }

    // Persist whatever we got. Idempotent on (hero_id, url) so the primary image
    // and any re-run never duplicate.
    if (rows.length > 0) {
      const { error: upsertError } = await supabase.from('hero_images').upsert(rows, {
        onConflict: 'hero_id,url',
        ignoreDuplicates: true,
      });
      // Surface a DB write failure instead of silently marking the hero enriched.
      if (upsertError) return json({ ...FAIL, error: upsertError.message }, 500);
    }

    // Sentinel so this runs once per hero — but NOT when covers were throttled
    // (we'd otherwise pin an incomplete gallery). A genuinely image-less hero
    // (credits present, no 420) still gets the sentinel and won't refetch.
    if (!coverThrottled) {
      await supabase
        .from('heroes')
        .update({ gallery_enriched_at: new Date().toISOString() })
        .eq('id', heroId);
    }

    return json(OK);
  } catch (err) {
    console.error('[get-hero-gallery]', err);
    return json(FAIL, 500);
  }
});
