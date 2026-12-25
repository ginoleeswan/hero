// What a family tree is drawn with, on the character page and when it is opened up. Everybody
// looks straight out of it, with nothing round them. Whoever has only been painted has had their
// head cut out of the painting, and whoever nobody has drawn has the same plain head as on the
// house pages. Where they all are is lib/family/tree.
import { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import { heroNodeTextureSource } from '../../../constants/heroImages';
import type { Walker } from '../../../hooks/useFamilyWalk';
import { treeDisplayName } from '../../../lib/family/displayName';
import { headShapeForRole } from '../../../lib/family/kinshipGender';
import { isLineal } from '../../../lib/family/layoutFamily';
import {
  BEND,
  plateOf,
  GUTTER,
  OVER,
  relationOf,
  type Seat,
  type Tree,
} from '../../../lib/family/tree';
import type { FamilyMember } from '../../../lib/family/types';
import { vineOf } from '../../../lib/family/vine';
import { cardNameSize, fitLine } from '../../../lib/game/fit';
import { looksOf } from '../../../lib/debate/stand';
import { stands } from '../../../lib/debate/stands';
import { headOf } from '../../../lib/family/heads';
import { PlaceholderHead } from '../../family/PlaceholderHead';
import { cutout } from '../../landing/cutout';
import { Text } from '../../ui/Text';

/** The names are in Nunito, which is this much wider than the Flame they are measured in. */
const NUNITO = 0.92;

const INKED = COLORS.navy;
/** The tree is behind them all, and is not to be looked at before they are. */
const WOOD = { lit: '#abb4ab', dark: '#929e97' };
const BARK = '#4a6069';
/** A crown, on the beige. */
export const GILT = '#b07a1c';
/** How big a head is, for how much room it has. */
const BIG = 1.14;

/** Whoever has a page, to go to. */
export const walkerOf = (m: FamilyMember): Walker | null =>
  m.heroId
    ? {
        id: m.heroId,
        name: m.pageName ?? m.name,
        avatar_url: m.heroAvatar,
        portrait_url: m.painted ? m.heroImage : null,
        shape: m.shape ?? headShapeForRole(m.role),
      }
    : null;

/** "Jason Todd / Red Hood" is a name and what else he goes by. */
export const shownName = (name: string, whose: string) =>
  treeDisplayName(name.split(' / ')[0], whose);

/**
 * Somebody's face, straight on, with nothing round it. Whoever has only been painted is as they
 * were painted, looking in at the tree, and whoever nobody has drawn has a plain head.
 */
export function Face({
  who,
  w,
  looks,
}: {
  who: Walker | FamilyMember;
  w: number;
  looks: 'left' | 'right';
}) {
  const [gone, setGone] = useState(false);
  const them = 'relation' in who ? walkerOf(who) : who;
  const drawn = gone ? null : heroNodeTextureSource(them?.avatar_url, null, 256);
  const shape = who.shape ?? headShapeForRole((who as FamilyMember).role);
  const size = w * BIG;
  // A head on its own looks right. The rest of them, for when the drawings cannot be had, look
  // whichever way they were painted.
  const head = !drawn && them ? headOf(them.id) : null;
  const cut = head ?? (!drawn && them && stands(them.id) ? cutout(them.id) : null);
  const flip = (head || !them ? 'right' : looksOf(them.id)) !== looks;
  return (
    <span
      className="kin-head"
      style={{ position: 'absolute', left: (w - size) / 2, top: w * (0.5 - OVER) - size / 2, width: size, height: size }} // prettier-ignore
    >
      {cut ? (
        <img
          src={cut}
          alt=""
          draggable={false}
          width={size}
          height={size}
          style={{
            display: 'block',
            objectFit: 'contain',
            transform: flip ? 'scaleX(-1)' : undefined,
          }}
        />
      ) : drawn ? (
        <Image
          source={{ uri: drawn.uri }}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          onError={() => setGone(true)}
          accessible={false}
        />
      ) : (
        <span
          style={{
            display: 'block',
            filter: them
              ? 'sepia(0.4) saturate(0.75) brightness(0.9)'
              : 'contrast(0.55) brightness(1.13) sepia(0.45) saturate(0.7)',
          }}
        >
          <PlaceholderHead shape={shape} size={size} />
        </span>
      )}
    </span>
  );
}

/** What has to be said about how it is drawn, and only if any of them is. */
export function Key({
  members,
  strands,
  crowned = false,
}: {
  members: FamilyMember[];
  strands: Tree['strands'];
  /** Some of them have a crown by them. */
  crowned?: boolean;
}) {
  const tied = strands.some((s) => s.kind === 'chosen');
  const gone = members.some((m) => m.status === 'deceased');
  return tied || gone || crowned ? (
    <div style={{ display: 'flex', justifyContent: 'center', gap: 20 }}>
      {tied ? (
        <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <svg width={22} height={12} viewBox="-11 -6 22 12" aria-hidden>
            <path d="M-11 0H11" stroke={INKED} strokeWidth={3} />
            <Tied w={3} />
          </svg>
          <Text style={styles.key}>Family by choice</Text>
        </span>
      ) : null}
      {gone ? <Text style={styles.key}>† Has died</Text> : null}
      {crowned ? (
        <Text style={styles.key}>
          <MaterialCommunityIcons name="crown" size={13} color={GILT} /> Years on the throne
        </Text>
      ) : null}
    </div>
  ) : null;
}

/** What each generation is, and dots along to where it starts. */
export function Generations({
  rows,
  width,
  wide,
  z = 1,
}: {
  rows: Tree['rows'];
  /** Of the tree, before it is any nearer or further off. */
  width: number;
  wide: boolean;
  z?: number;
}) {
  // From far enough off there is not a line each for them, and every other one is left out.
  const apart = rows.slice(1).map((row, i) => (row.y - rows[i].y) * z);
  const least = Math.min(Infinity, ...apart);
  const every = Math.max(1, Math.ceil(18 / least));
  const mine = rows.findIndex((row) => row.tier === 0);
  /** Two lines of it, where there are two. */
  const lines = least > 38;
  return rows.map(({ tier, label, y, from, left }, i) => {
    if (!label || (i - Math.max(0, mine)) % every !== 0) return null;
    if (!wide)
      return (
        <div key={tier} style={{ position: 'absolute', left: 0, top: from * z + 4 }}>
          <Text style={styles.generation}>{label}</Text>
        </div>
      );
    const to = width / 2 + (left - width / 2) * z - 22;
    return (
      <div
        key={tier}
        style={{
          position: 'absolute',
          left: 0,
          top: y * z,
          width: Math.max(GUTTER, to),
          transform: 'translateY(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <Text style={[styles.generation, lines ? styles.generationWide : styles.generationFar]}>
          {label}
        </Text>
        <span
          style={{
            flex: 1,
            height: 3,
            backgroundImage: `radial-gradient(circle, ${PAPER_TEXT.placeholder} 1.1px, transparent 1.4px)`,
            backgroundSize: '9px 3px',
          }}
        />
      </div>
    );
  });
}

/** One of them: their face, what they are called and what they are to whoever it is about. */
export function Person({
  seat: { member, w, room },
  who,
  looks = 'right',
  bare = false,
  role = 'button',
  crowned = false,
  lines = 2,
  onNear,
  onPress,
}: {
  seat: Pick<Seat, 'member' | 'w' | 'room'>;
  /** Whose family it is. */
  who: Walker;
  /** Whichever way the tree is from them. */
  looks?: 'left' | 'right';
  /** Too far off to read what they are called. */
  bare?: boolean;
  role?: 'button' | 'link';
  /** What is under their name is when they were on the throne. */
  crowned?: boolean;
  /** The most there are of what they are. */
  lines?: number;
  /** Somebody is about to press them. */
  onNear?: (id: string) => void;
  /** Not there for whoever it is about, on their own page. */
  onPress?: (to: Walker) => void;
}) {
  const to = member ? walkerOf(member) : who;
  const name = member ? shownName(member.name, who.name) : who.name;
  const gone = member?.status === 'deceased';
  // On the line, the row says what they are to them already, and when they lived says more.
  const relation =
    member && (member.role || member.relation !== 'other') ? relationOf(member) : null;
  const said = member?.dates && Math.abs(member.tier) > 1 && isLineal(member.relation) ? member.dates : relation; // prettier-ignore
  const wide = Math.max(room, w);
  const plate = Math.max(11, fitLine(name, wide - 30, plateOf(w)));
  const face = <Face who={member ?? who} w={w} looks={looks} />;
  const inside = (
    <>
      {face}
      <span
        style={{ ...WORDS, left: (w - wide) / 2, width: wide, top: w + 8, opacity: bare ? 0 : 1 }}
      >
        <Text
          style={
            member
              ? [
                  styles.name,
                  { fontSize: cardNameSize(name, wide * NUNITO, 13.5) },
                  !to && styles.quiet,
                ]
              : [styles.mine, { fontSize: plate, lineHeight: Math.ceil(plate * 1.34) }]
          }
          numberOfLines={member ? 2 : 1}
        >
          {name}
          {gone ? '\u00a0†' : ''}
        </Text>
        {said ? (
          <Text style={styles.relation} numberOfLines={lines}>
            {crowned ? (
              <>
                <MaterialCommunityIcons name="crown" size={12} color={GILT} />{' '}
              </>
            ) : null}
            {said}
          </Text>
        ) : null}
      </span>
    </>
  );
  const label = member ? [member.name, relation && (crowned ? `on the throne ${relation}` : relation), gone && 'deceased'].filter(Boolean).join(', ') : who.name; // prettier-ignore
  const box: React.CSSProperties = { position: 'relative', display: 'block', width: w, height: w, padding: 0, border: 0, background: 'none' }; // prettier-ignore
  return to && onPress ? (
    <button
      type="button"
      role={role}
      aria-label={member ? label : `${label}. Go to their page`}
      title={bare ? name : undefined}
      className="kin"
      style={{ ...box, cursor: 'pointer' }}
      onPointerEnter={() => onNear?.(to.id)}
      onFocus={() => onNear?.(to.id)}
      onClick={() => onPress(to)}
    >
      {inside}
    </button>
  ) : (
    <div style={box} role="img" aria-label={label}>
      {inside}
    </div>
  );
}

/** How wide and how high what is under them is. */
const wordsOf = ({ member, w, room }: Seat): [number, number] => {
  if (!member) return [Math.max(64, w * 0.7), plateOf(w) * 1.34 + 20];
  const [name, role] = [member.name.length * 7.4, member.role.length * 6.4];
  const lines = (name > room ? 18 : 0) + (role > room ? 16 : 0);
  return [Math.min(room, Math.max(name, role) + 10), 46 + lines];
};

// One side of it is lit and the other is not, the same as their faces are drawn.
const LEAF = 'M0 0C.1-.26.46-.45 1-.04C.68-.03.34-.02 0 0Z';
const UNDER = 'M0 0C.34-.02.68-.03 1-.04C.72.3.28.34 0 0Z';
const RIB = 'M-.14.01C.2-.01.5-.03.82-.035';
const LEAVED = [
  ['#adbcac', '#97aa9b'],
  ['#9db0a2', '#889d90'],
  ['#c0cbb9', '#adbbab'],
];
/** Whoever is being touched has theirs as dark as they are. */
const TOUCHED = ['#5b7b71', '#456159'];

/** How far past the sides of the tree there may be a leaf. */
const SIDE = 40;

/** The tree they are all on. */
export function Vine({
  tree: { strands, seats, height },
  width,
  wide,
  thick = 0,
  near,
  lit,
  part,
  calm = false,
}: {
  tree: Pick<Tree, 'strands' | 'seats' | 'height'>;
  width: number;
  wide: boolean;
  /** Too far off for what they are called, and by how much it is thicker for it. */
  thick?: number;
  /** Whoever somebody has just touched: the leaves by them move. */
  near?: Seat | null;
  /** The lines that are what somebody asked about, by their keys. */
  lit?: ReadonlySet<string>;
  /** Only from here down to there, on a drawing no bigger than that. */
  part?: [from: number, to: number];
  /** The leaves are there already, and only move when they are touched. */
  calm?: boolean;
}) {
  const [from, to] = part ?? [0, height];
  const bare = thick > 0;
  const { limbs, leaves, ties } = useMemo(
    () => vineOf({ strands, seats }, { width, bend: wide ? BEND.wide : BEND.narrow, leaf: (wide ? 25 : 20) * (bare ? 1.5 : 1), thick: thick || 1, wordsOf: bare ? () => [0, 0] : wordsOf }), // prettier-ignore
    [strands, seats, width, wide, thick, bare],
  );
  const me = seats.find((s) => !s.member);
  return (
    <svg
      aria-hidden
      {...(part
        ? { width: width + SIDE * 2, height: to - from, viewBox: `${-SIDE} ${from} ${width + SIDE * 2} ${to - from}` } // prettier-ignore
        : { width, height })}
      style={{
        overflow: part ? 'hidden' : 'visible',
        display: 'block',
        marginLeft: part ? -SIDE : 0,
      }}
    >
      {limbs.map(({ key, kind, d, shade, to }) => {
        const on =
          (!!near?.member && to?.member?.id === near.member.id) ||
          !!lit?.has(key.slice(0, key.lastIndexOf('-')));
        return (
          <g
            key={key}
            style={{ transition: 'fill 200ms ease' }}
            fill={on ? BARK : kind === 'side' ? '#c4c8bb' : WOOD.lit}
          >
            <path d={d} />
            {kind === 'side' || kind === 'wed' ? null : (
              <path
                d={shade}
                fill={on ? INKED : WOOD.dark}
                style={{ transition: 'fill 200ms ease' }}
              />
            )}
          </g>
        );
      })}
      {leaves.map(({ x, y, turn, size, hue }, i) => {
        if (part && (y < from - size || y > to + size)) return null;
        const far = me ? Math.hypot(x - me.x, y - me.y) : 0;
        const moved = near?.member && Math.hypot(x - near.x, y - near.y) < near.w * 1.5;
        const [light, dark] = moved ? TOUCHED : LEAVED[hue];
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
            <g
              className={`${calm ? 'on' : 'leaf'}${moved ? ' leaf-near' : ''}`}
              style={{
                animationDelay: moved ? `${(i % 5) * 30}ms` : `${Math.round(260 + far * 0.9)}ms`,
              }}
            >
              <path d={LEAF} fill={turn > 90 || turn < -90 ? dark : light} />
              <path d={UNDER} fill={turn > 90 || turn < -90 ? light : dark} />
              <path d={RIB} fill="none" stroke={dark} strokeWidth={0.05} strokeLinecap="round" />
            </g>
          </g>
        );
      })}
      {ties.map(({ x, y, turn, w }, i) =>
        part && (y < from - 20 || y > to + 20) ? null : (
          <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`}>
            <Tied w={w} />
          </g>
        ),
      )}
    </svg>
  );
}

/** Four times round, and as tight as it goes. */
const Tied = ({ w }: { w: number }) => (
  <g>
    {[-6.4, -3.2, 0, 3.2].map((at, i) => (
      <rect
        key={at}
        x={at}
        y={-w / 2 - 2.2}
        width={3.3}
        height={w + 4.4}
        rx={1.6}
        fill={i % 2 ? '#ee8c50' : COLORS.orange}
        transform="skewX(-8)"
      />
    ))}
  </g>
);

/** How the leaves come, and how they move when somebody is touched. */
export const LEAVES =
  '@keyframes leaf-in{from{transform:scale(0) rotate(-40deg)}}' +
  '@keyframes leaf-near{0%,100%{transform:none}25%{transform:rotate(16deg)}55%{transform:rotate(-11deg)}80%{transform:rotate(5deg)}}' +
  '@media (prefers-reduced-motion:no-preference){' +
  '.leaf{animation:leaf-in 520ms cubic-bezier(.3,1.5,.5,1) backwards}' +
  '.leaf-near{animation:leaf-near 760ms ease-out}' +
  // They hang from a branch, and swing on it when they are touched.
  '.kin:hover .kin-head,.kin:focus-visible .kin-head{animation:kin-swing 1300ms ease-in-out}}' +
  '.kin-head{transform-origin:50% -8%}' +
  '@keyframes kin-swing{0%,100%{transform:none}18%{transform:rotate(7deg)}40%{transform:rotate(-5deg)}62%{transform:rotate(2.6deg)}82%{transform:rotate(-1.1deg)}}';

const WORDS: React.CSSProperties = {
  position: 'absolute',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  transition: 'opacity 200ms ease',
};

const styles = StyleSheet.create({
  name: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13.5,
    lineHeight: 18,
    color: PAPER_TEXT.primary,
    textAlign: 'center',
  },
  quiet: { color: PAPER_TEXT.muted },
  /** Whoever it is about has always been the one on ink. */
  mine: {
    fontFamily: 'Flame-Regular',
    fontSize: 15,
    lineHeight: 20,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: 'hidden',
    color: COLORS.beige,
    backgroundColor: COLORS.deepNavy,
    textAlign: 'center',
  },
  generation: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
    lineHeight: 16,
    color: PAPER_TEXT.muted,
  },
  generationWide: { maxWidth: GUTTER - 14 },
  generationFar: { whiteSpace: 'nowrap' } as object,
  key: { fontFamily: 'Nunito_700Bold', fontSize: 12, lineHeight: 16, color: PAPER_TEXT.muted },
  relation: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12,
    lineHeight: 16,
    color: PAPER_TEXT.muted,
    textAlign: 'center',
  },
});
