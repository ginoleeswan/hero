// What there is between two people, in a sentence or two that somebody wrote about them.
import { supabase } from '../../supabase';

/** Everybody there is one about, with this person, by who the other one is. */
export async function getPairNotes(heroId: string): Promise<Record<string, string>> {
  const { data, error } = await supabase
    .from('hero_relationship_blurbs')
    .select('hero_a, hero_b, blurb')
    .eq('status', 'written')
    .or(`hero_a.eq."${heroId}",hero_b.eq."${heroId}"`)
    .limit(200);
  if (error) throw new Error(`[getPairNotes] ${error.message}`);
  const notes: Record<string, string> = {};
  for (const { hero_a, hero_b, blurb } of data ?? []) {
    if (blurb) notes[hero_a === heroId ? hero_b : hero_a] = blurb;
  }
  return notes;
}
