// The ending: who it was, how it went, how everyone did, and where to go next.
// The sticker itself is drawn by the scene behind this, in the space the layout
// leaves for it.
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { BODY } from '../../../design/type';
import type { PacketLayout } from '../../../lib/game/packetLayout';
import { untilNextPacket } from '../../../lib/game/packets';
import { Text } from '../../ui/Text';
import { FitName } from './FitName';
import { boxStyle } from './GuessField';
import { BALANCED, Rise } from './Rise';

const GROW = {
  from: { transform: [{ scaleY: 0 }] },
  to: { transform: [{ scaleY: 1 }] },
};
/** The line over the name. */
const WORLD_H = 24;
const EXPO = cubicBezier(0.16, 1, 0.3, 1);

export interface ChartData {
  /** Games by stickers left, five first. */
  counts: number[];
  caption: string;
}

/** "7 h 12 min", to the minute. */
function useCountdown(): string {
  const [ms, setMs] = useState(() => untilNextPacket());
  useEffect(() => {
    const id = setInterval(() => setMs(untilNextPacket()), 20_000);
    return () => clearInterval(id);
  }, []);
  const minutes = Math.ceil(ms / 60_000);
  const h = Math.floor(minutes / 60);
  return h > 0 ? `${h} h ${minutes % 60} min` : `${minutes} min`;
}

function Chart({ data, mine }: { data: ChartData; mine: number | null }) {
  const reduced = useReducedMotion();
  const most = Math.max(1, ...data.counts);
  return (
    <View
      accessible
      role="img"
      accessibilityLabel={`${data.caption}: ${data.counts
        .map((n, i) => `${n} with ${data.counts.length - 1 - i}`)
        .join(', ')}`}
      style={styles.chart}
    >
      <View style={styles.bars}>
        {data.counts.map((n, i) => {
          const left = data.counts.length - 1 - i;
          return (
            <View key={left} style={styles.column}>
              <Animated.View
                style={[
                  styles.bar,
                  { height: `${Math.max(5, (n / most) * 100)}%` },
                  left === mine && styles.barMine,
                  !reduced &&
                    ({
                      animationName: GROW,
                      animationDuration: 700,
                      animationDelay: 500 + i * 60,
                      animationTimingFunction: EXPO,
                      animationFillMode: 'backwards',
                    } as object),
                ]}
              />
            </View>
          );
        })}
      </View>
      <View style={styles.keys}>
        {data.counts.map((_, i) => {
          const left = data.counts.length - 1 - i;
          return (
            <Text key={left} style={[styles.key, left === mine && styles.keyMine]}>
              {left}
            </Text>
          );
        })}
      </View>
      <Text style={styles.caption}>{data.caption}</Text>
    </View>
  );
}

export function PacketEnding({
  layout,
  name,
  world,
  line,
  chart,
  mine,
  still,
  copied,
  missed,
  onShare,
  onAlbum,
  onWeek,
  onHero,
  onMissed,
}: {
  layout: PacketLayout;
  name: string;
  world: string;
  line: string;
  chart: ChartData | null;
  /** Stickers this player had left, or null if it got away. */
  mine: number | null;
  /** Already finished when the page opened, so nothing needs to arrive. */
  still: boolean;
  copied: boolean;
  /** Whether there is an older packet they have not opened. */
  missed: boolean;
  onShare: () => void;
  onAlbum: () => void;
  /** Present when this packet is on the week's chart. The album is a step on from there. */
  onWeek?: () => void;
  onHero: () => void;
  onMissed: () => void;
}) {
  const { end } = layout;
  const next = useCountdown();
  const centred = end.align === 'center';
  return (
    <>
      {/* Whose world it is goes over the name, so the name and the sticker touch. */}
      <View style={[styles.at, styles.names, centred && styles.centre, boxStyle(end.name)]}>
        <Rise still={still} delay={60}>
          <Text style={[styles.world, centred && styles.middle]} numberOfLines={1}>
            {world}
          </Text>
        </Rise>
        <FitName
          name={name}
          // Native keeps its back arrow beside the name, so leave it room.
          width={end.name.w - (centred && Platform.OS !== 'web' ? 72 : 0)}
          height={end.name.h - WORLD_H}
          max={end.nameSize}
          align={end.align}
          still={still}
        />
      </View>
      <View style={[styles.at, styles.card, boxStyle(end.card)]}>
        <Rise still={still} delay={520}>
          <Text style={[styles.line, layout.wide && styles.lineWide, centred && styles.middle]}>
            {line}
          </Text>
        </Rise>
        {end.chart && chart ? <Chart data={chart} mine={mine} /> : null}
        <Rise still={still} delay={640} style={styles.buttons}>
          <Pressable
            onPress={onShare}
            role="button"
            style={({ pressed }) => [styles.button, styles.solid, pressed && styles.pressed]}
          >
            <Text style={styles.solidText}>{copied ? 'Copied' : 'Share'}</Text>
          </Pressable>
          <Pressable
            onPress={onWeek ?? onAlbum}
            role="button"
            style={({ pressed }) => [styles.button, styles.outline, pressed && styles.pressed]}
          >
            <Text style={styles.outlineText}>{onWeek ? 'My week' : 'My album'}</Text>
          </Pressable>
        </Rise>
        <Rise still={still} delay={740} style={[styles.links, centred && styles.linksCentred]}>
          <Pressable onPress={onHero} role="link" style={styles.link}>
            <Text style={styles.linkText} numberOfLines={1}>
              About {name}
            </Text>
          </Pressable>
          {missed ? (
            <Pressable onPress={onMissed} role="link" style={styles.link}>
              <Text style={styles.linkText}>Open one you missed</Text>
            </Pressable>
          ) : null}
        </Rise>
        <Rise still={still} delay={800}>
          <Text style={[styles.next, centred && styles.middle]}>Next packet in {next}</Text>
        </Rise>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  middle: { textAlign: 'center' },
  centre: { alignItems: 'center' },
  names: { justifyContent: 'flex-end' },
  world: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 17,
    lineHeight: WORLD_H,
    // The name's first line has room over its capitals. As close as the sticker is under it.
    marginBottom: -10,
    color: INK_TEXT.primary,
  },
  card: { justifyContent: 'flex-end' },
  line: {
    fontFamily: 'Flame-Regular',
    fontSize: 25,
    lineHeight: 32,
    color: INK_TEXT.primary,
    ...BALANCED,
  },
  lineWide: { fontSize: 30, lineHeight: 38 },
  chart: { marginTop: 10, marginBottom: 2 },
  bars: { height: 48, flexDirection: 'row', gap: 6 },
  column: { flex: 1, justifyContent: 'flex-end' },
  bar: {
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    backgroundColor: 'rgba(245,235,220,0.26)',
    transformOrigin: 'bottom',
  },
  barMine: { backgroundColor: COLORS.orange },
  keys: { flexDirection: 'row', gap: 6, marginTop: 4 },
  key: {
    flex: 1,
    textAlign: 'center',
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: INK_TEXT.muted,
  },
  keyMine: { color: INK_TEXT.primary },
  caption: { ...BODY.sm, color: INK_TEXT.muted, textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 12 },
  button: {
    flex: 1,
    height: 54,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.96 }] },
  solid: { backgroundColor: COLORS.beige },
  solidText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 17, color: COLORS.deepNavy },
  outline: { borderWidth: 1.5, borderColor: 'rgba(245,235,220,0.5)' },
  outlineText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 17, color: INK_TEXT.primary },
  links: { flexDirection: 'row', gap: 22, justifyContent: 'flex-start', marginTop: 2 },
  linksCentred: { justifyContent: 'center' },
  link: { minHeight: 44, justifyContent: 'center', flexShrink: 1 },
  linkText: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    color: INK_TEXT.primary,
    textDecorationLine: 'underline',
  },
  next: { fontFamily: 'Nunito_700Bold', fontSize: 14, lineHeight: 20, color: INK_TEXT.muted },
});
