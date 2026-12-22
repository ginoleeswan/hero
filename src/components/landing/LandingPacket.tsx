// The daily game, on the landing page: today's packet, sealed, with its own five stickers,
// in the light, and the question on either side of it.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../constants/colors';
import type { BackAgain } from '../../hooks/useBackAgain';
import { useNextPacket } from '../../hooks/useNextPacket';
import { useTodaysPacket } from '../../hooks/useTodaysPacket';
import { FLAME_LINE, fitLine } from '../../lib/game/fit';
import { MiniPacket } from '../game/packet/MiniPacket';
import { Text } from '../ui/Text';
import { Reveal } from '../web/Reveal';
import { CallButton } from './CallButton';
import { EMBER } from '../../lib/debate/light';
import { GRAIN, INK, lamp } from './light';

const SPRING = cubicBezier(0.3, 1.6, 0.5, 1);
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
      : 'One hidden character a day. Every sticker is a clue, so peel as few as you can.';
  const word = { fontSize: size, lineHeight: Math.ceil(size * FLAME_LINE) };

  const packet = (
    <Reveal>
      <Pressable
        role="link"
        accessibilityLabel={opened ? 'See how today’s went' : 'Open today’s packet'}
        onPress={onPlay}
        onHoverIn={() => setOver(true)}
        onHoverOut={() => setOver(false)}
      >
        <Animated.View
          style={
            {
              transform: [{ rotate: over ? '3deg' : '-5deg' }, { scale: over ? 1.04 : 1 }],
              transitionProperty: 'transform',
              transitionDuration: still ? 0 : 420,
              transitionTimingFunction: SPRING,
            } as object
          }
        >
          <MiniPacket hero={opened ? null : hero} height={tall} style={styles.packet} />
        </Animated.View>
      </Pressable>
    </Reveal>
  );

  return (
    <View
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
      <Text style={[styles.line, wide && styles.lineWide]}>{line}</Text>
      <View style={styles.call}>
        <CallButton
          label={opened ? 'See how today’s went' : 'Open today’s packet'}
          quiet={opened}
          onPress={onPlay}
        />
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
    gap: 24,
    paddingTop: 40,
    paddingBottom: 64,
    paddingHorizontal: 20,
    overflow: 'hidden',
    backgroundColor: INK,
  },
  sceneWide: { paddingTop: 88, paddingBottom: 104, gap: 28 },
  question: { flexDirection: 'row', alignItems: 'center', gap: 56 },
  packet: { filter: 'drop-shadow(0 18px 30px rgba(11,24,32,0.7))' } as object,
  title: { fontFamily: 'Flame-Regular', color: COLORS.beige, textAlign: 'center' },
  before: { textAlign: 'right' },
  after: { textAlign: 'left' },
  line: {
    marginTop: 8,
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
