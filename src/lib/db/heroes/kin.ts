// Anybody's family, whether or not there is one written down for them.
import { supabase } from '../../supabase';
import { bestList, seenFrom, withOwners, type Owner } from '../../family/seenFrom';
import { FAMILY_ROW, rowToMember, type FamilyRow } from '../../family/rowToMember';
import type { FamilyMember } from '../../family/types';

const PERSON = 'id, avatar_url, portrait_url, image_md_url, image_url, power, alignment';
type OwnerRow = FamilyRow & {
  owner: (NonNullable<FamilyRow['related']> & { name: string; full_name: string | null; gender: string | null; fame_score: number | null }) | null; // prettier-ignore
};

async function listOf(heroId: string): Promise<FamilyMember[]> {
  const { data, error } = await supabase
    .from('hero_relatives')
    .select(FAMILY_ROW)
    .eq('hero_id', heroId)
    .order('tier', { ascending: false })
    .order('position', { ascending: true })
    .limit(200);
  if (error) throw new Error(`[getKinOf] ${error.message}`);
  return (data ?? []).map((row) => rowToMember(row as unknown as FamilyRow));
}

/** Everybody who has them on their list, and what they are on it. */
async function listsWith(heroId: string) {
  const { data, error } = await supabase
    .from('hero_relatives')
    .select(`${FAMILY_ROW}, owner:hero_id ( ${PERSON}, name, full_name, gender, fame_score )`)
    .eq('related_hero_id', heroId)
    .limit(60);
  if (error) throw new Error(`[getKinOf] ${error.message}`);
  return ((data ?? []) as unknown as OwnerRow[]).flatMap((row) => {
    const o = row.owner;
    if (!o) return [];
    const owner: Owner = {
      id: o.id,
      name: o.name,
      realName: o.full_name,
      gender: o.gender,
      image: o.portrait_url ?? o.image_md_url ?? o.image_url ?? null,
      painted: !!o.portrait_url,
      avatar: o.avatar_url,
      power: o.power,
      alignment: o.alignment,
    };
    return [{ owner, them: rowToMember(row), fame: o.fame_score ?? 0 }];
  });
}

export async function getKinOf(heroId: string): Promise<FamilyMember[]> {
  const [own, lists] = await Promise.all([listOf(heroId), listsWith(heroId)]);
  if (own.length > 0) return withOwners(own, lists);
  const best = bestList(lists);
  if (!best) return [];
  const all = await listOf(best.owner.id);
  return withOwners(seenFrom(best.owner, best.them, all), lists);
}
