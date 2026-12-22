// "Who does Batman fight?": the fight builder, with one side already chosen.
import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { FightBuilder } from '../../../src/components/matchmaker/FightBuilder';
import { readParams } from '../../../src/lib/matchmaker/params';

export default function PickOpponentWeb() {
  const { hero } = useLocalSearchParams<{ hero: string }>();
  const [initial] = useState(() => readParams({ a: hero }));
  return <FightBuilder initial={initial} />;
}
