// Who is calling. Every function here runs with the service role, so a function
// that does not ask is open to anybody: verify_jwt only proves the caller holds
// some key for this project, and the public one is in every browser.
//
// Fetch only, no imports, so Jest can test it.

interface Env {
  url: string;
  serviceKey: string;
}

const env = (): Env => {
  const get = (k: string) =>
    (globalThis as { Deno?: { env: { get(k: string): string | undefined } } }).Deno?.env.get(k) ??
    '';
  return { url: get('SUPABASE_URL'), serviceKey: get('SUPABASE_SERVICE_ROLE_KEY') };
};

const bearer = (req: Request) =>
  (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();

/** The role a token claims. Unproven: anybody can write a token. */
function claimedRole(token: string): string | null {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return (JSON.parse(atob(part)) as { role?: string }).role ?? null;
  } catch {
    return null;
  }
}

/** Our own cron jobs and database triggers, which hold the service key. */
export async function isServer(req: Request): Promise<boolean> {
  const token = bearer(req);
  const { url, serviceKey } = env();
  if (!token || !url || !serviceKey) return false;
  if (token === serviceKey) return true;
  // The vault can hold an older service key than this function does. The database
  // rejects a token it did not sign, so let it settle a claim worth checking.
  if (claimedRole(token) !== 'service_role') return false;
  try {
    const res = await fetch(`${url}/rest/v1/heroes?select=id&limit=1`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** The server, or a signed-in admin working in the command center. */
export async function isAdmin(req: Request): Promise<boolean> {
  if (await isServer(req)) return true;
  const token = bearer(req);
  const { url, serviceKey } = env();
  if (!token || !url || !serviceKey) return false;
  try {
    const who = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${token}` },
    });
    const id = who.ok ? ((await who.json()) as { id?: string }).id : undefined;
    if (!id) return false;
    const res = await fetch(
      `${url}/rest/v1/user_profiles?select=is_admin&id=eq.${encodeURIComponent(id)}`,
      { headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` } },
    );
    const rows = res.ok ? ((await res.json()) as { is_admin?: boolean }[]) : [];
    return rows[0]?.is_admin === true;
  } catch {
    return false;
  }
}

/** The answer for everybody else. CORS, so a browser can read it. */
export const refused = (): Response =>
  new Response(JSON.stringify({ error: 'forbidden' }), {
    status: 403,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    },
  });
