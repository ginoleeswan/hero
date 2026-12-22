import { useMemo } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ClashGame } from '../../../src/components/clash/ClashGame';
import { clashDay, clashFor, parseClash } from '../../../src/lib/clash/clash';

export default function TeamClashWeb() {
  const { battleId } = useLocalSearchParams<{ battleId: string }>();
  // A link to a pair that no longer exists is still somebody wanting a battle.
  const squads = useMemo(() => parseClash(battleId ?? '') ?? clashFor(clashDay()), [battleId]);
  return <ClashGame key={`${squads[0].id}${squads[1].id}`} squads={squads} />;
}
