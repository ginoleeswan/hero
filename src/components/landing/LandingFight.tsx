// The Arena, on the landing page: not a picture of a fight but one of them, to be settled
// there and then. It waits until it is nearly on the screen, so the two of them run into
// each other in front of whoever scrolled to it.
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useInViewOnce } from '../../hooks/useInViewOnce';
import { useMatchupVote } from '../../hooks/useMatchupVote';
import { packetNumber, packetToday } from '../../lib/game/packets';
import { LANDING_FIGHTS } from '../../lib/landing/fights';
import type { MatchupHero } from '../../lib/matchup';
import { DebateWaiting } from '../debate/DebateWaiting';
import { FightStage, StageButton } from '../debate/FightStage';

function Fight({
  pair: [a, b],
  onNext,
  onMeet,
  onArena,
  ...stage
}: {
  pair: [MatchupHero, MatchupHero];
  width: number;
  height: number;
  top: number;
  hushed: boolean;
  onNext: () => void;
  onMeet: (who: MatchupHero) => void;
  onArena: () => void;
}) {
  const vote = useMatchupVote(a.id, b.id);
  return (
    <FightStage
      {...stage}
      heroA={a}
      heroB={b}
      vote={vote}
      ask="Pick the one you’d back."
      level={2}
      onOpen={(side) => onMeet(side === 'a' ? a : b)}
      opens="see who they are"
      before={<StageButton quiet role="button" label="Another fight" onPress={onNext} />}
      foot={
        <>
          <StageButton role="button" label="Another fight" onPress={onNext} />
          <StageButton quiet label="The Arena" onPress={onArena} />
        </>
      }
    />
  );
}

export function LandingFight({
  width,
  height,
  measured,
  own,
  onMeet,
  onArena,
}: {
  width: number;
  height: number;
  measured: boolean;
  /** Their favourite against somebody, before any of the others. */
  own: [MatchupHero, MatchupHero] | null;
  onMeet: (who: MatchupHero) => void;
  onArena: () => void;
}) {
  const ref = useRef<View>(null);
  const near = useInViewOnce(ref, { rootMargin: '0px 0px -30% 0px', threshold: 0 });
  // A different one first each day, for whoever comes back.
  const [n, setN] = useState(() => Math.max(0, packetNumber(packetToday())));
  // A new favourite is a new first fight, whatever has been settled since the last one.
  const [first, setFirst] = useState({ id: own?.[0].id, seen: false });
  if (first.id !== own?.[0].id) setFirst({ id: own?.[0].id, seen: false });
  const pair = own && !first.seen ? own : LANDING_FIGHTS[n % LANDING_FIGHTS.length];
  const [asked, setAsked] = useState(false);
  const next = () => {
    setAsked(true);
    if (own && !first.seen) setFirst({ ...first, seen: true });
    else setN((i) => i + 1);
  };
  const top = width >= 900 ? 48 : 36;
  return (
    <View ref={ref} style={styles.scene}>
      {measured && near ? (
        <Fight
          key={`${pair[0].id}-${pair[1].id}`}
          pair={pair}
          width={width}
          height={height}
          top={top}
          hushed={!asked}
          onNext={next}
          onMeet={onMeet}
          onArena={onArena}
        />
      ) : (
        <DebateWaiting
          width={width}
          height={height}
          top={top}
          measured={measured}
          failed={false}
          level={2}
        />
      )}
    </View>
  );
}

// The VS goes off with a flash wider than a phone.
const styles = StyleSheet.create({ scene: { overflowX: 'clip' } as object });
