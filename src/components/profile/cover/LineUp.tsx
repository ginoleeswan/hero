// Everybody who could be with you, in a row, and a search for anybody else.
import { useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS } from '../../../constants/colors';
import type { CoverStar } from '../../../hooks/useCoverStar';
import { Bench } from './Bench';
import { StarPicker } from './StarPicker';

export function LineUp({
  cover,
  size = 60,
  inset,
  width,
  color = COLORS.deepNavy,
}: {
  cover: CoverStar;
  size?: number;
  inset: number;
  width: number;
  color?: string;
}) {
  const still = useReducedMotion();
  const [searching, setSearching] = useState(false);
  return (
    <>
      <Bench
        stars={cover.bench}
        star={cover.star}
        size={size}
        inset={inset}
        width={width}
        color={color}
        still={still}
        onPick={cover.choose}
        onSearch={() => setSearching(true)}
      />
      <StarPicker
        visible={searching}
        onClose={() => setSearching(false)}
        onPick={(s) => {
          setSearching(false);
          cover.choose(s);
        }}
      />
    </>
  );
}
