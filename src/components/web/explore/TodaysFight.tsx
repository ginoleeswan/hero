// Today's fight, to be settled where it is. It waits until it is nearly on the screen, so that
// the two of them run into each other in front of whoever scrolled to it.
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useInViewOnce } from '../../../hooks/useInViewOnce';
import { useMatchupVote } from '../../../hooks/useMatchupVote';
import { getDailyDebate, todayIso } from '../../../lib/db/dailyDebate';
import type { TodaysMatchup } from '../../../lib/matchup';
import { DebateWaiting } from '../../debate/DebateWaiting';
import { FightStage, StageButton } from '../../debate/FightStage';

interface Stage {
  width: number;
  height: number;
  top: number;
}

function Fight({
  matchup: { heroA, heroB },
  onOpen,
  onArena,
  onVoted,
  ...stage
}: Stage & {
  matchup: TodaysMatchup;
  onOpen: () => void;
  onArena: () => void;
  onVoted: () => void;
}) {
  const vote = useMatchupVote(heroA.id, heroB.id);
  // The Arena's own key: whoever goes there next has it already.
  const { data: hook } = useQuery<string | null>({
    queryKey: ['versus', 'todaysDebateHook'],
    queryFn: async () => (await getDailyDebate(todayIso()))?.hookText ?? null,
    staleTime: 1000 * 60 * 60,
  });
  return (
    <FightStage
      {...stage}
      heroA={heroA}
      heroB={heroB}
      vote={vote}
      ask={hook ?? 'Pick the one you’d back.'}
      level={2}
      onOpen={onOpen}
      onVoted={onVoted}
      // Nobody asked for a noise by scrolling. It starts with their vote.
      hushed
      opens="see the full fight"
      foot={
        <>
          <StageButton label="See the full fight" onPress={onOpen} />
          <StageButton quiet label="The Arena" onPress={onArena} />
        </>
      }
    />
  );
}

export function TodaysFight({
  matchup,
  measured,
  onOpen,
  onArena,
  onVoted,
  ...stage
}: Stage & {
  matchup: TodaysMatchup | null;
  measured: boolean;
  onOpen: () => void;
  onArena: () => void;
  onVoted: () => void;
}) {
  const ref = useRef<View>(null);
  const near = useInViewOnce(ref, { rootMargin: '0px 0px -10% 0px', threshold: 0 });
  return (
    <View ref={ref} style={styles.scene}>
      {measured && near && matchup ? (
        <Fight
          key={`${matchup.heroA.id}-${matchup.heroB.id}`}
          {...stage}
          matchup={matchup}
          onOpen={onOpen}
          onArena={onArena}
          onVoted={onVoted}
        />
      ) : (
        <DebateWaiting {...stage} measured={measured} failed={false} level={2} />
      )}
    </View>
  );
}

// The VS goes off with a flash wider than a phone.
const styles = StyleSheet.create({ scene: { overflowX: 'clip' } as object });
