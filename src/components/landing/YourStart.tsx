// The picture on the sign-up page, for somebody who has just put their name to a hero on
// the landing page: the card they made, still there, instead of a stranger in a mask.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { INK_TEXT } from '../../constants/colors';
import { useCoverStar } from '../../hooks/useCoverStar';
import { useKeptName } from '../../hooks/useKeptName';
import { groundOf, type Star } from '../../lib/profile/star';
import { Text } from '../ui/Text';
import { bloom, INK } from './light';
import { cardHeight, cardWidth, YourCard } from './YourCard';

const NOBODY: never[] = [];

/** Whether there is anything to carry on from. */
export function useYourStart(): { who: Star; name: string } | null {
  const { star } = useCoverStar(null, NOBODY, false);
  const { name } = useKeptName();
  return star ? { who: star, name: name.trim() } : null;
}

export function YourStart({
  who,
  name,
  over = 0,
  under = 0,
}: {
  who: Star;
  name: string;
  /** What there is on top of it, and what comes up over the bottom. */
  over?: number;
  under?: number;
}) {
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  const room = h - over - under;
  const large = room > 520;
  // As wide as lets the whole of it be seen, tilted.
  const card = Math.min(large ? 340 : 220, w * 0.62, cardWidth(room - (large ? 200 : 20)));
  return (
    <View
      style={[StyleSheet.absoluteFill, styles.stage]}
      onLayout={({ nativeEvent: { layout } }) => setSize({ w: layout.width, h: layout.height })}
    >
      {w > 0 ? (
        <>
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { top: over, bottom: under, backgroundImage: bloom(groundOf(who.id)) } as object,
            ]}
          />
          <View style={[styles.middle, { top: over, height: room }]}>
            <View style={{ height: cardHeight(card) }}>
              <YourCard who={who} name={name || 'Nearly you'} width={card} />
            </View>
            {large ? <Text style={styles.line}>One step to go.</Text> : null}
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { overflow: 'hidden', backgroundColor: INK },
  middle: { alignItems: 'center', justifyContent: 'center', gap: 32 },
  line: { fontFamily: 'Nunito_700Bold', fontSize: 18, lineHeight: 26, color: INK_TEXT.muted },
});
