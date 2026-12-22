// Today's debate, on the Arena: the day's pair, with the way to the full fight
// once you have picked.
import { useMatchupVote } from '../../hooks/useMatchupVote';
import type { TodaysMatchup } from '../../lib/matchup';
import { FightStage, StageButton } from './FightStage';

export function DebateStage({
  matchup: { heroA, heroB },
  hook,
  takes,
  onOpen,
  ...stage
}: {
  matchup: TodaysMatchup;
  /** Something the editor wanted said about today's pair. */
  hook: string | null;
  takes: number;
  width: number;
  /** The window's height. */
  height: number;
  top: number;
  /** The full fight, with the takes on it. */
  onOpen: () => void;
  /** Just voted, here and now. */
  onVoted?: () => void;
}) {
  const vote = useMatchupVote(heroA.id, heroB.id);
  return (
    <FightStage
      {...stage}
      heroA={heroA}
      heroB={heroB}
      vote={vote}
      ask={hook ?? 'Pick the one you’d back.'}
      onOpen={onOpen}
      opens="see the full fight"
      foot={
        <StageButton
          onPress={onOpen}
          label={
            takes > 0
              ? `Read ${takes === 1 ? 'the take' : `all ${takes} takes`}`
              : 'See the full fight'
          }
        />
      }
    />
  );
}
