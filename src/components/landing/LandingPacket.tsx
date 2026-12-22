// The daily game, on the landing page: today's packet, sealed, with its own five stickers,
// in the light, and the question on either side of it. They come off here and now. Naming
// whoever it is happens in the game, which carries on from wherever this got to.
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../constants/colors';
import type { BackAgain } from '../../hooks/useBackAgain';
import { useFirstPeels } from '../../hooks/useFirstPeels';
import { useInViewOnce } from '../../hooks/useInViewOnce';
import { useNextPacket } from '../../hooks/useNextPacket';
import { useTodaysPacket } from '../../hooks/useTodaysPacket';
import { FLAME_LINE, fitLine } from '../../lib/game/fit';
import { CLUE_KINDS, clueStickerUrl, type ClueKind } from '../../lib/game/packets';
import { Text } from '../ui/Text';
import { Reveal } from '../web/Reveal';
import { CallButton } from './CallButton';
import { PeelPacket } from './PeelPacket';
import { EMBER } from '../../lib/debate/light';
import { GRAIN, INK, lamp } from './light';

const SPRING = cubicBezier(0.3, 1.6, 0.5, 1);
/** A clue, once its sticker is off. */
const TOLD = {
  animationName: {
    from: { opacity: 0, transform: [{ translateY: -16 }, { scale: 0.9 }] },
    to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
  },
  animationDuration: 460,
  animationDelay: 180,
  animationTimingFunction: SPRING,
  animationFillMode: 'backwards',
} as object;
/** A packet's width for its height, as near as the words beside it need to know. */
const PACKET = 0.7;

export function LandingPacket({
  width,
  back,
  onPlay,
}: {
  width: number;
  back: BackAgain;
  onPlay: () => void;
}) {
  const { hero } = useTodaysPacket();
  const { off, ready, peel } = useFirstPeels(hero);
  /** The clue they want to see again. */
  const [asked, setAsked] = useState<ClueKind | null>(null);
  const scene = useRef<View>(null);
  // The stickers go on in front of whoever scrolled down to it.
  const near = useInViewOnce(scene, { rootMargin: '0px 0px -35% 0px', threshold: 0 });
  const next = useNextPacket();
  const still = useReducedMotion();
  const [over, setOver] = useState(false);
  const wide = width >= 900;
  const tall = wide ? 480 : 360;
  // Both halves the size of the longer one, so that the packet is in the middle.
  const half = (width - tall * PACKET) / 2 - 72;
  // Once today's is open it is tomorrow's on the stage, and nobody has seen its stickers.
  const { opened, streak } = back;
  const ends = opened ? 'next?' : 'inside?';
  const asks = `Who’s ${ends}`;
  const size = wide ? fitLine('inside?', half, 128) : fitLine('Who’s inside?', width - 40, 58);
  const line = opened
    ? streak > 1
      ? `That’s ${streak} days in a row. Come back tomorrow to make it ${streak + 1}.`
      : 'You’ve opened today’s. Come back tomorrow for somebody new.'
    : streak > 0
      ? `Open today’s to make it ${streak + 1} days in a row.`
      : 'One hidden character a day. Peel a sticker for a clue. The fewer you need, the better.';
  const call = opened
    ? 'See how today’s went'
    : off.length
      ? 'I know who it is'
      : 'Open today’s packet';
  const word = { fontSize: size, lineHeight: Math.ceil(size * FLAME_LINE) };

  const packet = (
    <Reveal>
      <Animated.View
        style={
          {
            transform: [{ rotate: over ? '-1deg' : '-4deg' }],
            transitionProperty: 'transform',
            transitionDuration: still ? 0 : 520,
            transitionTimingFunction: SPRING,
          } as object
        }
        onPointerEnter={() => setOver(true)}
        onPointerLeave={() => setOver(false)}
      >
        {/* Not until it is known what is already off: they would go back on and come off again. */}
        <PeelPacket
          key={near ? 'here' : 'waiting'}
          hero={near && ready && !opened ? hero : null}
          off={off}
          live={ready && !opened}
          height={tall}
          still={still}
          label={call}
          onPeel={(kind) => {
            setAsked(kind);
            peel(kind);
          }}
          onOpen={onPlay}
        />
      </Animated.View>
    </Reveal>
  );
  // Whichever they want to read again, or the last one off.
  const told = !opened && hero && off.length ? (asked && off.includes(asked) ? asked : off[off.length - 1]) : null; // prettier-ignore
  const words =
    told && hero ? (
      <View style={styles.told}>
        <Animated.View key={told} style={still ? null : TOLD}>
          <Text aria-live="polite" style={[styles.clue, wide && styles.clueWide]}>
            {hero.clues[CLUE_KINDS.indexOf(told)][1]}
          </Text>
        </Animated.View>
        <View style={styles.offs}>
          {off.map((kind) => (
            <Pressable
              key={kind}
              role="button"
              accessibilityLabel={hero.clues[CLUE_KINDS.indexOf(kind)][1]}
              onPress={() => setAsked(kind)}
              style={[styles.off, kind !== told && styles.dim]}
            >
              <Image
                source={{ uri: clueStickerUrl(hero.clues[CLUE_KINDS.indexOf(kind)][0], 48) }}
                style={StyleSheet.absoluteFill}
                contentFit="contain"
                accessible={false}
              />
            </Pressable>
          ))}
        </View>
      </View>
    ) : (
      <Text style={[styles.line, wide && styles.lineWide]}>{line}</Text>
    );

  return (
    <View
      ref={scene}
      style={[
        styles.scene,
        wide && styles.sceneWide,
        {
          backgroundImage: lamp(
            `50% ${wide ? 88 + tall / 2 : 130 + tall / 2}px`,
            `${wide ? 640 : width * 0.95}px ${tall * (wide ? 0.68 : 0.8)}px`,
            EMBER,
          ),
        } as object,
      ]}
    >
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.grain]} />
      {wide ? (
        <View role="heading" aria-level={2} accessibilityLabel={asks} style={styles.question}>
          <Text aria-hidden style={[styles.title, styles.before, word, { width: half }]}>
            Who’s
          </Text>
          {packet}
          <Text aria-hidden style={[styles.title, styles.after, word, { width: half }]}>
            {ends}
          </Text>
        </View>
      ) : (
        <>
          <Text role="heading" aria-level={2} style={[styles.title, word]}>
            {asks}
          </Text>
          {packet}
        </>
      )}
      <View style={styles.words}>{words}</View>
      <View style={styles.call}>
        <CallButton label={call} quiet={opened} onPress={onPlay} />
        <Text style={styles.next}>
          {opened ? `The next one is here in ${next}` : `A new one in ${next}`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    alignItems: 'center',
    gap: 20,
    paddingTop: 40,
    paddingBottom: 64,
    paddingHorizontal: 20,
    overflow: 'hidden',
    backgroundColor: INK,
  },
  sceneWide: { paddingTop: 88, paddingBottom: 104, gap: 28 },
  question: { flexDirection: 'row', alignItems: 'center', gap: 56 },
  /** Nearly as tall for what to do as it is for a clue, so that hardly anything moves for one. */
  words: { minHeight: 84, justifyContent: 'center', alignItems: 'center' },
  told: { alignItems: 'center', gap: 10 },
  clue: {
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 30,
    color: COLORS.beige,
    textAlign: 'center',
  },
  clueWide: { fontSize: 38, lineHeight: 47 },
  offs: { flexDirection: 'row', gap: 6 },
  off: { width: 48, height: 48 },
  dim: { opacity: 0.45 },
  title: { fontFamily: 'Flame-Regular', color: COLORS.beige, textAlign: 'center' },
  before: { textAlign: 'right' },
  after: { textAlign: 'left' },
  line: {
    maxWidth: 330,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 21,
    color: INK_TEXT.muted,
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
  call: { alignItems: 'center', gap: 14 },
  next: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, color: INK_TEXT.muted },
  lineWide: { fontSize: 18, lineHeight: 26, maxWidth: 720 },
  grain: { opacity: 0.16, backgroundImage: GRAIN, mixBlendMode: 'overlay' } as object,
});
