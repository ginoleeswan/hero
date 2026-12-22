import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { FightBuilder } from '../../src/components/matchmaker/FightBuilder';
import { readParams } from '../../src/lib/matchmaker/params';

export default function FightBuilderWeb() {
  const params = useLocalSearchParams<{ size?: string; mode?: string; a?: string; b?: string }>();
  // Read once: from here on the page writes the address, not the other way round.
  const [initial] = useState(() => readParams(params));
  return <FightBuilder initial={initial} />;
}
