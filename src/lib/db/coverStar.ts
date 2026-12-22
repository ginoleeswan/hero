// Who is on the cover of a profile. It is one id, it is only ever read by the person
// whose profile it is, and it comes with the session, so it is kept with the account
// rather than in a table of its own.
import type { User } from '@supabase/supabase-js';
import { supabase } from '../supabase';

const FIELD = 'cover_star';

export function savedStar(user: User | null): string | null {
  const id: unknown = user?.user_metadata?.[FIELD];
  return typeof id === 'string' && id ? id : null;
}

export async function saveStar(id: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ data: { [FIELD]: id } });
  if (error) throw error;
}
