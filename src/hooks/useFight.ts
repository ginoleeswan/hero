// Everything a fight page needs, for the web and the app: the two of them, who
// wins what, your vote, something to say about it, and the fight after this one.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Dimensions } from 'react-native';
import { Image } from 'expo-image';
import type { Fighter } from '../lib/clash/clash';
import { getFighterArt } from '../lib/compareHandoff';
import { relationshipBadge } from '../lib/db/heroes';
import { contender, dealFight, fighterOf, judge, onPaper } from '../lib/debate/debate';
import { paintingOf, paintingWidth } from '../lib/debate/painting';
import type { MatchupSide } from '../lib/home/matchupVote';
import { useHeroStats, useRelationship } from '../lib/query/heroQueries';
import { useCompareMatchup } from './useCompareMatchup';
import { useMatchupShareImage } from './useMatchupShareImage';
import { useMatchupVote } from './useMatchupVote';

/** "Classic Rivalry" is a badge. In a sentence it is "Classic rivalry". */
const inASentence = (label: string) => label[0] + label.slice(1).toLowerCase();

export function useFight(hero: string, opponent: string) {
  const { statsA, statsB, result, overallWinner, verdict, error } = useCompareMatchup(
    hero,
    opponent,
  );
  const { data: relationship } = useRelationship(hero, opponent);
  const cast = useMatchupVote(hero, opponent);
  const { castVote } = cast;
  // From the tap until the stage has finished showing who wins what.
  const [playing, setPlaying] = useState(false);
  const vote = {
    ...cast,
    castVote: useCallback(
      (side: MatchupSide) => {
        setPlaying(true);
        castVote(side);
      },
      [castVote],
    ),
  };
  const onVoted = useCallback(() => setPlaying(false), []);

  const pair = useMemo(() => {
    if (!statsA || !statsB) return null;
    const [a, b] = [contender(statsA), contender(statsB)];
    return { a, b, fighters: { a: fighterOf(a), b: fighterOf(b) }, rounds: judge(a, b) };
  }, [statsA, statsB]);

  const names = {
    a: statsA?.name ?? getFighterArt(hero)?.name ?? '',
    b: statsB?.name ?? getFighterArt(opponent)?.name ?? '',
  };
  const badge = relationshipBadge(relationship);
  const poster = (h: { portrait_url: string | null; image_url: string | null } | undefined) => {
    const uri = h?.portrait_url ?? h?.image_url;
    return uri ? { uri } : null;
  };
  const { hiddenCard, share: sharePoster } = useMatchupShareImage({
    nameA: names.a,
    nameB: names.b,
    imageA: poster(pair?.a),
    imageB: poster(pair?.b),
    winner: overallWinner ?? 'tie',
    verdict,
    winsA: result?.winsA ?? 0,
    winsB: result?.winsB ?? 0,
  });

  // Dealt early and fetched ahead, so the next fight is there the moment it is
  // asked for. After mounting, because it is random and the page is pre-rendered.
  const [next, setNext] = useState<[Fighter, Fighter] | null>(null);
  useEffect(() => {
    const dealt = dealFight([{ id: hero }, { id: opponent }]);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a random deal cannot be part of the pre-rendered page
    setNext(dealt);
    // At the size the stage will ask for: half of it on a wide screen, more on a phone.
    const file = paintingWidth(Dimensions.get('window').width >= 900 ? 540 : 310);
    void Image.prefetch(dealt.flatMap((f) => paintingOf(f, file) ?? []));
  }, [hero, opponent]);
  useHeroStats(next?.[0].id);
  useHeroStats(next?.[1].id);

  const open = cast.revealed && !playing;
  return {
    pair,
    names,
    vote,
    error,
    ask: `${badge ? `${inASentence(badge.label)}. ` : ''}Pick the one you’d back.`,
    /** Your pick has played out. */
    onVoted,
    /** About the numbers: the write-up, or the score until it comes. It gives the
     *  result away, and a phone shows the top of the paper, so the stage goes first. */
    says: open
      ? (verdict ?? (pair ? onPaper(names, pair.rounds) : ''))
      : 'Pick a side to see how each round went.',
    /** The numbers can be shown: they would give it away before. */
    open,
    hiddenCard,
    sharePoster,
    next,
  };
}
