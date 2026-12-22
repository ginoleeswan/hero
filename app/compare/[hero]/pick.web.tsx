// "Who does Batman fight?": the fight builder, with one side already chosen.
import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { FightBuilder } from '../../../src/components/matchmaker/FightBuilder';
import { readParams } from '../../../src/lib/matchmaker/params';
import { SeoHead } from '../../../src/components/web/SeoHead';

export default function PickOpponentWeb() {
  const { hero } = useLocalSearchParams<{ hero: string }>();
  const [initial] = useState(() => readParams({ a: hero }));
  return (
    <>
      <SeoHead
        title="Make a fight | Mythique"
        description="Put any two characters against each other, or two whole teams."
        path="/compare/pick"
      />
      <FightBuilder initial={initial} />
    </>
  );
}
