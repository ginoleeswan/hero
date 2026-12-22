import { useCallback, useEffect, useRef, useState } from 'react';
import { useWindowDimensions, View, Pressable, StyleSheet } from 'react-native';
import { Text } from '../../ui/Text';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, EYEBROW, INK_TEXT } from '../../../constants/colors';
import { useSkeletonAnim, SkeletonBlock } from '../Skeleton';
import { crowdSplit, statLead, type MatchupSide } from '../../../lib/home/matchupVote';
import { type MatchupTally } from '../../../lib/db/matchupVotes';
import { useMatchupVote } from '../../../hooks/useMatchupVote';
import { FaceOff } from '../../debate/FaceOff';
import type { TodaysMatchup as Matchup } from '../../../lib/matchup';

interface TodaysMatchupProps {
  matchup: Matchup;
  onOpen: (path: string) => void;
}

// Sword-cross "Today's Battle" kicker — the same mark as the top bar's
// versus tab (the bare emoji rendered as tofu in the web font stack).
function Eyebrow() {
  return (
    <View style={m.eyebrowRow as object}>
      <MaterialCommunityIcons name="sword-cross" size={12} color={COLORS.orange} />
      <Text style={m.eyebrow as object}>Today&apos;s Battle</Text>
    </View>
  );
}

// One-shot impact pulse — a ring blooms out from the tally bar the moment a
// fresh vote lands (comic-impact energy, no literal "POW"). Keyframes injected
// once; skipped under prefers-reduced-motion.
const IMPACT_KEYFRAMES_ID = 'mythique-impact-keyframes';
function ensureImpactKeyframes() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(IMPACT_KEYFRAMES_ID)) return;
  const style = document.createElement('style');
  style.id = IMPACT_KEYFRAMES_ID;
  style.textContent =
    '@keyframes mythique-impact { 0% { transform: scale(0.35); opacity: 0.9; } 100% { transform: scale(2.4); opacity: 0; } }';
  document.head.appendChild(style);
}

function ImpactRing() {
  const ref = useRef<View>(null);
  useEffect(() => {
    ensureImpactKeyframes();
    const el = ref.current as unknown as HTMLElement | null;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    el.style.animation = 'mythique-impact 550ms cubic-bezier(0.16, 1, 0.3, 1) forwards';
  }, []);
  return <View ref={ref} style={m.impactRing as object} pointerEvents="none" />;
}

// The post-vote reveal: crowd split bar (falls back to the stat scorecard until
// anyone has voted) + caption + AI verdict + link to the full breakdown.
// `animate` (fresh vote this session) springs the bar from an even split to the
// real tally and fires the impact ring.
function Result({
  matchup,
  tally,
  onOpen,
  animate,
}: {
  matchup: Matchup;
  tally: MatchupTally | null;
  onOpen: (path: string) => void;
  animate?: boolean;
}) {
  const { heroA, heroB, winsA, winsB } = matchup;
  // One floor, shared with every other crowd bar — see crowdSplit. One vote is
  // usually the viewer's own, and reflecting it back as a 100% bar is a verdict
  // the app cannot support.
  const { pctA, pctB, usingVotes, votes } = crowdSplit(tally, winsA, winsB);
  const caption = usingVotes
    ? `${votes} fans voted today`
    : statLead(winsA, winsB, heroA.name, heroB.name);
  const [grown, setGrown] = useState(
    () =>
      !animate ||
      (typeof window !== 'undefined' &&
        !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches),
  );
  useEffect(() => {
    if (grown) return;
    // Let the even split paint one frame before springing to the real tally.
    const t = setTimeout(() => setGrown(true), 40);
    return () => clearTimeout(t);
  }, [grown]);
  return (
    <>
      <View style={m.barWrap as object}>
        <View style={m.barTrack as object}>
          <View style={[m.barFillA, { flex: grown ? Math.max(pctA, 1) : 50 }] as object} />
          <View style={[m.barFillB, { flex: grown ? Math.max(pctB, 1) : 50 }] as object} />
        </View>
        {animate && <ImpactRing />}
      </View>
      <View style={m.barLabels as object}>
        <Text style={[m.barPct, { color: COLORS.orange }] as object}>{pctA}%</Text>
        <Text style={m.lead as object}>{caption}</Text>
        <Text style={[m.barPct, { color: COLORS.blue }] as object}>{pctB}%</Text>
      </View>
      <Text style={m.verdict} numberOfLines={3}>
        “{matchup.verdict}”
      </Text>
      <Pressable onPress={() => onOpen(`/compare/${heroA.id}/${heroB.id}`)} style={m.linkRow}>
        <Text style={m.link}>See full breakdown →</Text>
      </Pressable>
    </>
  );
}

function VotePrompt({
  heroA,
  heroB,
  onVote,
}: {
  heroA: Matchup['heroA'];
  heroB: Matchup['heroB'];
  onVote: (side: MatchupSide) => void;
}) {
  return (
    <>
      <Text style={m.prompt as object}>Who would win? Cast your vote.</Text>
      <View style={m.voteRow as object}>
        <Pressable
          onPress={() => onVote('a')}
          style={({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) =>
            [m.voteBtn, m.voteBtnA, (hovered || pressed) && (m.voteBtnHoverA as object)] as object
          }
        >
          <Text style={m.voteBtnText} numberOfLines={1}>
            {heroA.name}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => onVote('b')}
          style={({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) =>
            [m.voteBtn, m.voteBtnB, (hovered || pressed) && (m.voteBtnHoverB as object)] as object
          }
        >
          <Text style={m.voteBtnText} numberOfLines={1}>
            {heroB.name}
          </Text>
        </Pressable>
      </View>
    </>
  );
}

export function TodaysMatchup({ matchup, onOpen }: TodaysMatchupProps) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const { heroA, heroB } = matchup;

  const { pickedId, tally, loaded, revealed, castVote } = useMatchupVote(heroA.id, heroB.id);

  /** It leans to whoever they went for, and stays between the two of them. */
  const backed = !pickedId ? null : pickedId === heroA.id ? 'a' : 'b';

  // True only for a vote cast this session — drives the tally spring + impact
  // ring (a returning already-voted visitor gets the static reveal).
  const [justVoted, setJustVoted] = useState(false);
  const vote = useCallback(
    (side: MatchupSide) => {
      setJustVoted(true);
      castVote(side);
    },
    [castVote],
  );

  // The two of them across the top on a phone, and down the left on anything wider,
  // the same way round as the dealt fight in the Arena.
  return (
    <View style={[m.card, isDesktop ? m.cardDesktop : m.cardMobile] as object}>
      <View style={isDesktop ? (m.pictureDesktop as object) : m.picture}>
        <FaceOff
          a={heroA}
          b={heroB}
          height={isDesktop ? PICTURE.wide : PICTURE.tall}
          vs={isDesktop ? 92 : 88}
          picked={revealed ? backed : null}
          onPick={revealed ? undefined : vote}
        />
      </View>
      <View style={[m.words, isDesktop && (m.wordsDesktop as object)] as object}>
        <Eyebrow />
        <Text style={[m.title, isDesktop && m.titleDesktop] as object} numberOfLines={2}>
          {heroA.name} vs {heroB.name}
        </Text>
        {!loaded ? null : revealed ? (
          <Result matchup={matchup} tally={tally} onOpen={onOpen} animate={justVoted} />
        ) : (
          <VotePrompt heroA={heroA} heroB={heroB} onVote={vote} />
        )}
      </View>
    </View>
  );
}

/**
 * Placeholder that reserves the matchup slot while the (multi-hop + AI verdict)
 * query resolves, so the card fills in without shoving the page below it down.
 * Reuses the real card's container/portrait styles so its height matches.
 */
export function TodaysMatchupSkeleton() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const opacity = useSkeletonAnim();

  return (
    <View style={[m.card, isDesktop ? m.cardDesktop : m.cardMobile] as object}>
      <View
        style={
          [
            isDesktop ? m.pictureDesktop : m.picture,
            m.pictureWaiting,
            { height: isDesktop ? PICTURE.wide : PICTURE.tall },
          ] as object
        }
      />
      <View style={[m.words, isDesktop && (m.wordsDesktop as object)] as object}>
        <SkeletonBlock opacity={opacity} dark width={110} height={14} style={m.waitingLine} />
        <SkeletonBlock opacity={opacity} dark width="80%" height={28} style={m.waitingLine} />
        <SkeletonBlock opacity={opacity} dark width="60%" height={16} style={m.waitingLine} />
        <SkeletonBlock opacity={opacity} dark width="100%" height={42} borderRadius={21} />
      </View>
    </View>
  );
}

/** How tall the two of them are: room for both chins above the VS. */
const PICTURE = { wide: 296, tall: 268 };

const m = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    backgroundColor: '#131f27',
  },
  cardMobile: { marginTop: 12, marginHorizontal: 16 },
  // The row it is in owns the space around it, and pairs it with the daily game.
  cardDesktop: { flexDirection: 'row', alignItems: 'center', height: '100%' },
  picture: { width: '100%' },
  pictureDesktop: { width: '52%', alignSelf: 'stretch', justifyContent: 'center' },
  pictureWaiting: { backgroundColor: 'rgba(245,235,220,0.05)' },
  words: { padding: 18, paddingBottom: 20 },
  wordsDesktop: { flex: 1, minWidth: 0, paddingHorizontal: 28 },
  waitingLine: { marginBottom: 12 },

  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 7,
  } as object,
  eyebrow: { ...EYEBROW } as object,
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    color: COLORS.beige,
    lineHeight: 29,
    marginBottom: 8,
  },
  titleDesktop: { fontSize: 30, lineHeight: 38, marginBottom: 10 },
  prompt: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13.5,
    color: 'rgba(245,235,220,0.7)',
    marginBottom: 10,
  } as object,
  voteRow: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' } as object,
  voteBtn: {
    flex: 1,
    backgroundColor: 'rgba(245,235,220,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(245,235,220,0.18)',
    borderRadius: 24,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    cursor: 'pointer',
    transition: 'background-color 150ms ease, border-color 150ms ease',
  } as object,
  // Each button carries its fighter's corner colour — a whisper at rest,
  // committed on hover (the same orange/blue the tally bar resolves to).
  voteBtnA: { borderColor: 'rgba(231,115,51,0.35)' } as object,
  voteBtnB: { borderColor: 'rgba(21,161,171,0.4)' } as object,
  voteBtnHoverA: {
    backgroundColor: 'rgba(231,115,51,0.22)',
    borderColor: 'rgba(231,115,51,0.6)',
  } as object,
  voteBtnHoverB: {
    backgroundColor: 'rgba(21,161,171,0.22)',
    borderColor: 'rgba(21,161,171,0.6)',
  } as object,
  voteBtnText: { fontFamily: 'Nunito_700Bold', fontSize: 13, color: COLORS.beige },

  barWrap: { alignSelf: 'stretch', position: 'relative', marginBottom: 8 } as object,
  barTrack: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: 'rgba(245,235,220,0.1)',
  } as object,
  // Springy overshoot as the tally lands.
  barFillA: {
    backgroundColor: COLORS.orange,
    transition: 'flex-grow 650ms cubic-bezier(0.34, 1.56, 0.64, 1)',
  } as object,
  barFillB: {
    backgroundColor: COLORS.blue,
    transition: 'flex-grow 650ms cubic-bezier(0.34, 1.56, 0.64, 1)',
  } as object,
  impactRing: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 64,
    height: 64,
    marginLeft: -32,
    marginTop: -32,
    borderRadius: 32,
    borderWidth: 3,
    borderColor: COLORS.orange,
    opacity: 0,
  } as object,
  barLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    gap: 8,
    marginBottom: 10,
  } as object,
  barPct: { fontFamily: 'Flame-Regular', fontSize: 15 } as object,
  verdict: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    fontStyle: 'italic',
    color: 'rgba(245,235,220,0.7)',
    lineHeight: 19,
    marginBottom: 10,
  },
  lead: {
    flex: 1,
    textAlign: 'center',
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: INK_TEXT.faint,
  } as object,
  linkRow: { alignSelf: 'flex-start', cursor: 'pointer' } as object,
  link: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    color: COLORS.orange,
    letterSpacing: 0.3,
  },
});
