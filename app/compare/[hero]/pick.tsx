// "Who does Batman fight?": the fight builder, with one side already chosen.
import { useState } from 'react';
import { Stack, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { FightBuilder } from '../../../src/components/matchmaker/FightBuilder';
import { readParams } from '../../../src/lib/matchmaker/params';

export default function PickOpponentScreen() {
  const { hero } = useLocalSearchParams<{ hero: string }>();
  const [initial] = useState(() => readParams({ a: hero }));
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <FightBuilder initial={initial} />
    </>
  );
}
