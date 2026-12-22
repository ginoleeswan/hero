// One picture from the film as wide as the screen, with no edges to it, and what everybody
// asks about it over the top. It draws back a little as you go by.
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS } from '../../constants/colors';
import { CallButton } from '../landing/CallButton';
import { INK, ink } from '../landing/light';
import { Move, Passing } from '../landing/Scrub';
import { Text } from '../ui/Text';
import type { Column } from './Sections';

const WEB = Platform.OS === 'web';

/** Nobody's name goes over the end of a line. */
const questionOf = ([a, b]: [string, string], wide: boolean): string => {
  const [one, other] = [a, b].map((name) => name.replace(/ /g, '\u00a0'));
  const together = wide || a.length + b.length < 13;
  return `Who wins,\n${one}${together ? ' ' : '\n'}or\u00a0${other}?`;
};

function Drawing({ still, children }: { still: boolean; children: ReactNode }) {
  if (!WEB) return <View style={StyleSheet.absoluteFill}>{children}</View>;
  return (
    <Passing still={still} rest={0.55} style={StyleSheet.absoluteFill}>
      <Move
        style={StyleSheet.absoluteFill}
        keys={[
          [0, { s: 1.24, y: -36 }, 'linear'],
          [1, { s: 1.02, y: 36 }],
        ]}
      >
        {children}
      </Move>
    </Passing>
  );
}

export function Scene({
  uri,
  title,
  height,
  c,
  ask,
  onAnswer,
  onOpen,
}: {
  uri: string;
  title: string;
  /** Of the screen. */
  height: number;
  c: Column;
  /** Whoever it could go either way between. */
  ask: [string, string] | null;
  onAnswer: () => void;
  onOpen: () => void;
}) {
  const still = useReducedMotion();
  // No taller than what there is of it: the rest would only be more of the middle.
  const h = Math.round(Math.min(height * 0.86, c.width * (c.wide ? 0.54 : 1.16)));
  return (
    <View
      role="region"
      aria-label={`A picture from ${title}`}
      style={[styles.scene, { height: h }]}
    >
      <Pressable
        role="button"
        accessibilityLabel="Open this picture"
        onPress={onOpen}
        style={[StyleSheet.absoluteFill, WEB && styles.melt]}
      >
        <Drawing still={still}>
          <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
        </Drawing>
        {/* Goes with the picture, so that there is no edge to this either. */}
        {ask ? (
          <LinearGradient
            pointerEvents="none"
            colors={[ink(0), ink(0.7), ink(0.94)]}
            locations={[0, 0.6, 1]}
            style={[styles.under, { height: h * 0.66 }]}
          />
        ) : null}
      </Pressable>
      {WEB ? null : (
        <LinearGradient
          pointerEvents="none"
          colors={[INK, ink(0), ink(0), INK]}
          locations={[0, 0.24, 0.6, 1]}
          style={StyleSheet.absoluteFill}
        />
      )}
      {ask ? (
        <View
          pointerEvents="box-none"
          style={[
            styles.words,
            { paddingHorizontal: c.edge, bottom: c.wide ? h * 0.1 : 12 },
            c.wide && styles.wordsWide,
          ]}
        >
          <Text
            role="heading"
            aria-level={2}
            style={[styles.question, c.wide && styles.questionWide]}
          >
            {questionOf(ask, c.wide)}
          </Text>
          <CallButton label="Pick a side" onPress={onAnswer} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  scene: {
    width: '100%',
    marginTop: 48,
    ...Platform.select({ web: { overflow: 'clip' } as object, default: { overflow: 'hidden' } }),
  } as object,
  melt: {
    cursor: 'pointer',
    maskImage:
      'linear-gradient(to bottom, transparent, rgba(0,0,0,0.28) 9%, rgba(0,0,0,0.78) 20%, #000 30%, #000 60%, rgba(0,0,0,0.6) 80%, transparent)',
  } as object,
  under: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  words: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 20 },
  wordsWide: { alignItems: 'flex-start', gap: 26 },
  question: {
    fontFamily: 'Flame-Regular',
    fontSize: 38,
    lineHeight: 44,
    color: COLORS.beige,
    textAlign: 'center',
    ...Platform.select({ web: { textWrap: 'balance' } as object, default: {} }),
  } as object,
  questionWide: { fontSize: 72, lineHeight: 80, textAlign: 'left' },
});
