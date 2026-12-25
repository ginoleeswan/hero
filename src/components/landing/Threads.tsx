// How everyone is connected: a light goes from him to somebody he knew, from them to somebody
// they knew, and round to him again, and it is only ever about the two it is between. Then it
// pulls back and everybody is there. Where they are and what the camera does is
// lib/landing/thread. Under him are the threads and everybody's light, and over him the people.
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { COLORS } from '../../constants/colors';
import { flameWidth } from '../../lib/game/fit';
import type { Box } from '../../lib/game/packetLayout';
import { PART, type StoryLayout } from '../../lib/landing/story';
import type { Knot, Thread } from '../../lib/landing/thread';
import { Text } from '../ui/Text';
import { runOut } from './Bust';
import { cutout, sized } from './cutout';
import { bloom, ink } from './light';
import { Draw, Move, While } from './Scrub';

/** A thread is a bright thing in the middle of a glow. How wide each part is, and how strong. */
export const STRANDS = [
  [22, 0.1],
  [9, 0.28],
  [2.6, 1],
] as const;

export function Web({
  at,
  over,
  onMeet,
}: {
  at: StoryLayout;
  /** The people, who are in front of him. Without it, what is behind him. */
  over: boolean;
  onMeet: (id: string) => void;
}) {
  const { web, lead } = at;
  const { heart, box } = web;
  return (
    // All of it goes at once.
    <While
      part={PART.ties}
      from={{}}
      to={{}}
      pointerEvents={over ? 'box-none' : 'none'}
      style={StyleSheet.absoluteFill}
    >
      <Move
        keys={web.camera}
        pointerEvents={over ? 'box-none' : 'none'}
        style={[
          StyleSheet.absoluteFill,
          { transformOrigin: `${heart.x}px ${heart.y}px` } as object,
        ]}
      >
        <View pointerEvents="box-none" style={[styles.at, { left: heart.x, top: heart.y }]}>
          {over ? (
            web.knots.map((knot) => (
              <Person key={knot.id} knot={knot} named={web.named} onMeet={onMeet} wide={at.wide} />
            ))
          ) : (
            <>
              <Lamp x={0} y={0} size={web.unit} hue={web.his.hue} keys={web.his.keys} />
              {web.knots.map(({ id, at: { x, y }, size, hue, keys }) => (
                <Lamp key={id} x={x} y={y} size={size} hue={hue} keys={keys} />
              ))}
              <svg
                width={box.w}
                height={box.h}
                viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
                style={{ position: 'absolute', left: box.x, top: box.y, willChange: 'transform' }}
                aria-hidden
              >
                <defs>
                  {web.threads.map(({ key, from, to, hues }, i) => (
                    <linearGradient
                      key={key}
                      id={`thread${i}`}
                      gradientUnits="userSpaceOnUse"
                      x1={from.x}
                      y1={from.y}
                      // Straight across or straight down, there is nothing for it to be painted on.
                      x2={to.x + 0.1}
                      y2={to.y + 0.1}
                    >
                      <stop offset="0.15" stopColor={hues[0]} />
                      <stop offset="0.85" stopColor={hues[1]} />
                    </linearGradient>
                  ))}
                </defs>
                {web.threads.map((thread, i) => (
                  <Strand
                    key={thread.key}
                    thread={thread}
                    paint={`url(#thread${i})`}
                    named={web.named}
                  />
                ))}
              </svg>
              {web.threads.map(({ key, spark }) =>
                spark.length > 0 ? (
                  <Move key={key} pointerEvents="none" keys={spark} style={styles.spark} />
                ) : null,
              )}
              <Shape
                id={lead.id}
                spot={web.his.spot}
                flip={web.his.spot.flip}
                mask={runOut(web.unit * 1.5 - web.his.spot.y, web.his.spot.h, web.his.spot.painted)}
              />
            </>
          )}
        </View>
      </Move>
    </While>
  );
}

function Strand({
  thread: { d, drawn },
  paint,
  named,
}: {
  thread: Thread;
  paint: string;
  named: Knot['keys'];
}) {
  // One that nobody was told about is fainter, and there all at once.
  const share = drawn ? 1 : 0.5;
  return (
    <Draw span={drawn} fade={drawn ? null : named}>
      {STRANDS.map(([w, o]) => (
        <path
          key={w}
          d={d}
          fill="none"
          stroke={paint}
          strokeWidth={w}
          strokeOpacity={o * share}
          strokeLinecap="round"
          pathLength={1}
        />
      ))}
      {drawn ? (
        <path
          d={d}
          fill="none"
          stroke="#fff3df"
          strokeOpacity={0.9}
          strokeWidth={1.1}
          pathLength={1}
        />
      ) : null}
    </Draw>
  );
}

function Lamp({
  x,
  y,
  size,
  hue,
  keys,
}: {
  x: number;
  y: number;
  size: number;
  hue: string;
  keys: Knot['keys'];
}) {
  const across = size * 5;
  return (
    <Move
      pointerEvents="none"
      keys={keys}
      style={[
        styles.at,
        {
          left: x - across / 2,
          top: y - across / 2,
          width: across,
          height: across,
          backgroundImage: bloom(hue, '50% 50%', 0.7),
        } as object,
      ]}
    />
  );
}

function Person({
  knot: { id, name, word, spot, size, at, keys },
  named,
  wide,
  onMeet,
}: {
  knot: Knot;
  named: Knot['keys'];
  wide: boolean;
  onMeet: (id: string) => void;
}) {
  const mask = runOut(at.y + size * 1.25 - spot.y, spot.h, spot.painted);
  return (
    <>
      <Move pointerEvents="none" keys={[keys[0], keys[1]]} style={StyleSheet.absoluteFill}>
        <Shape id={id} spot={spot} flip={spot.flip} mask={mask} />
      </Move>
      <Move
        keys={keys}
        style={[styles.at, { left: spot.x, top: spot.y, width: spot.w, height: spot.h }]}
      >
        <Image
          source={{ uri: sized(id, spot.w) }}
          placeholder={{ uri: cutout(id) }}
          placeholderContentFit="fill"
          contentFit="fill"
          style={[StyleSheet.absoluteFill, spot.flip && styles.flip, mask]}
          accessible={false}
        />
      </Move>
      <Move
        keys={named}
        style={[styles.at, { left: at.x - size * 1.1, top: at.y - size * 1.1, width: size * 2.2 }]}
      >
        <Pressable role="link" accessibilityLabel={`${name}, ${word}`} onPress={() => onMeet(id)}>
          <View style={{ height: size * 2.12 }} />
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.word}>{word}</Text>
        </Pressable>
      </Move>
    </>
  );
}

/** Where they are with no light on them. Without it, the threads would go across their faces. */
function Shape({
  id,
  spot,
  flip,
  mask,
}: {
  id: string;
  spot: Box;
  flip: boolean;
  mask: object | null;
}) {
  return (
    <View style={[styles.at, { left: spot.x, top: spot.y, width: spot.w, height: spot.h }]}>
      <Image
        source={{ uri: cutout(id) }}
        contentFit="fill"
        style={[StyleSheet.absoluteFill, flip && styles.flip, styles.unlit, mask]}
        accessible={false}
      />
    </View>
  );
}

/** Who it has got to, and what they did to whoever was before them. */
export function Said({ at }: { at: StoryLayout }) {
  const { said, caption, dark } = at.web;
  const { head, height } = at;
  const margin = at.wide ? 48 : 20;
  const size = Math.min(caption.size, ...said.map(({ name }) => (at.width - margin * 2) / flameWidth(name))); // prettier-ignore
  const words = said.map(({ name, did, from, to }) => (
    <Move
      key={name}
      pointerEvents="none"
      keys={[
        [from, { y: 22, o: 0 }],
        [from + 0.1, { y: 0, o: 1 }, 'linear'],
        [to - 0.09, { y: -4, o: 1 }],
        [to, { y: -20, o: 0 }],
      ]}
      style={[styles.said, { top: caption.y }]}
    >
      <Text style={[styles.saidName, { fontSize: size, lineHeight: size * 1.22 }]}>{name}</Text>
      <Text style={[styles.did, at.wide && styles.didWide]}>{did}</Text>
    </Move>
  ));
  const over = head.y + head.h + 26;
  const under = height - caption.y + 40;
  return (
    <>
      <Move
        pointerEvents="none"
        keys={dark.over}
        style={[styles.dark, { top: 0, height: over, backgroundImage: gone('bottom') } as object]}
      />
      <Move
        pointerEvents="none"
        keys={dark.under}
        style={[
          styles.dark,
          { top: height - under, height: under, backgroundImage: gone('top', 0.5) } as object,
        ]}
      />
      {words}
    </>
  );
}

/** The dark, from one edge of the stage, for as far as there are words on it. */
const gone = (to: 'top' | 'bottom', full = 0.56) =>
  `linear-gradient(to ${to}, ${ink(0.97)} ${full * 100}%, ${ink(0.8)} ${full * 100 + 14}%, ${ink(0.36)} ${full * 100 + 28}%, ${ink(0)} 100%)`;

const SHADE = '0 1px 14px rgba(11,24,32,0.9)';
const SPARK = 64;
const styles = StyleSheet.create({
  at: { position: 'absolute' },
  flip: { transform: [{ scaleX: -1 }] },
  unlit: { filter: 'brightness(0.12)' } as object,
  spark: {
    position: 'absolute',
    left: -SPARK / 2,
    top: -SPARK / 2,
    width: SPARK,
    height: SPARK,
    backgroundImage:
      'radial-gradient(closest-side, #fffaf0 0%, rgba(255,236,205,0.95) 9%, rgba(255,190,120,0.5) 22%, rgba(255,150,70,0.16) 52%, transparent 100%)',
  } as object,
  // Read from much further away than they are laid out for. One line, however far past them.
  name: {
    alignSelf: 'center',
    whiteSpace: 'nowrap',
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 37,
    color: COLORS.beige,
    textAlign: 'center',
    textShadow: SHADE,
  } as object,
  word: {
    alignSelf: 'center',
    whiteSpace: 'nowrap',
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 23,
    lineHeight: 30,
    color: '#ffb27a',
    textAlign: 'center',
    textShadow: SHADE,
  } as object,

  dark: { position: 'absolute', left: 0, right: 0, zIndex: 40 },
  said: { position: 'absolute', left: 0, right: 0, zIndex: 80, alignItems: 'center' },
  saidName: {
    fontFamily: 'Flame-Regular',
    color: COLORS.beige,
    textAlign: 'center',
    textShadow: SHADE,
  } as object,
  did: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 18,
    lineHeight: 24,
    color: '#ffb27a',
    textAlign: 'center',
    textShadow: SHADE,
  } as object,
  didWide: { fontSize: 23, lineHeight: 30 },
});
