import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { FightBuilder } from '../../src/components/matchmaker/FightBuilder';
import { readParams } from '../../src/lib/matchmaker/params';
import { SeoHead } from '../../src/components/web/SeoHead';

export default function FightBuilderWeb() {
  const params = useLocalSearchParams<{ size?: string; mode?: string; a?: string; b?: string }>();
  // Read once: from here on the page writes the address, not the other way round.
  const [initial] = useState(() => readParams(params));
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
