import { useState } from 'react';
import { Stack, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { FightBuilder } from '../../src/components/matchmaker/FightBuilder';
import { readParams } from '../../src/lib/matchmaker/params';

export default function FightBuilderScreen() {
  const params = useLocalSearchParams<{ size?: string; mode?: string; a?: string; b?: string }>();
  const [initial] = useState(() => readParams(params));
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />
      <FightBuilder initial={initial} />
    </>
  );
}
