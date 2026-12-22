// A team battle: today's, or whichever pair the link names. The game is one
// component for native and web (components/clash/ClashGame).
import { useMemo } from 'react';
import { Stack, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ClashGame } from '../../../src/components/clash/ClashGame';
import { clashDay, clashFor, parseClash } from '../../../src/lib/clash/clash';

export default function TeamClashScreen() {
  const { battleId } = useLocalSearchParams<{ battleId: string }>();
  // A link to a pair that no longer exists is still somebody wanting a battle.
  const squads = useMemo(() => parseClash(battleId ?? '') ?? clashFor(clashDay()), [battleId]);
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <ClashGame key={`${squads[0].id}${squads[1].id}`} squads={squads} />
    </>
  );
}
