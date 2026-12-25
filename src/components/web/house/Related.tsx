// "How are they related?", about any two of them. There is always an answer up already, either
// of them can be changed for anybody else, and everybody in between is shown on the way.
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import type { HouseFamily, HousePerson } from '../../../hooks/useHouseTree';
import { lightOf } from '../../../lib/debate/light';
import type { Kin } from '../../../lib/family/kin';
import { inRow, sits } from '../../../lib/family/portrait';
import { fitLine } from '../../../lib/game/fit';
import { groundOf } from '../../../lib/profile/star';
import { CallButton } from '../../landing/CallButton';
import { ink, lamp } from '../../landing/light';
import { Text } from '../../ui/Text';
import { Face, walkerOf } from '../character/FamilyTree';
import { More, Section, type Column } from '../character/parts';
import { Portrait } from './Portrait';
import { Lit } from './Window';

/** One of the two: press them for somebody else. */
function One({
  who,
  looks,
  w,
  h,
  onChange,
}: {
  who: HousePerson;
  looks: 'left' | 'right';
  w: number;
  h: number;
  onChange: () => void;
}) {
  // prettier-ignore
  const over = Math.round(h * 0.16);
  const placed = useMemo(() => (sits(who.id) ? inRow([{ id: who.id, name: '' }], { w, h, over, looks }) : []), [who.id, w, h, over, looks]); // prettier-ignore
  const face = Math.min(w, h) * 0.62;
  return (
    <Pressable
      role="button"
      aria-label={`${who.full}. Choose somebody else`}
      onPress={onChange}
      style={({ pressed }) => [{ width: w }, pressed && styles.pressed]}
    >
      <View style={{ height: h + over }}>
        <View
          style={[
            styles.window,
            {
              height: h,
              backgroundImage: lamp(
                '50% 40%',
                `${w * 0.8}px ${h * 0.95}px`,
                lightOf(groundOf(who.id)),
              ),
            } as object,
          ]}
        />
        <View style={styles.clip}>
          {placed.length > 0 ? (
            <Portrait who={placed} floor={h + over} />
          ) : (
            <View
              style={{ position: 'absolute', left: (w - face) / 2, top: over + (h - face) / 2 }}
            >
              <Face who={walkerOf(who)!} w={face} looks={looks} />
            </View>
          )}
        </View>
      </View>
      <Text style={styles.name} numberOfLines={2}>
        {who.full}
      </Text>
      <Text style={styles.change}>Change</Text>
    </Pressable>
  );
}

/** What the second of them is to the first. */
export function sayingOf(kin: Kin | null, { people }: HouseFamily, a: string, b: string): string {
  const [one, other] = [people.get(a)!.name, people.get(b)!.name];
  if (!kin) return `Nobody has written down how ${other} and ${one} are related`;
  return kin.relation
    ? `${other} is ${one}’s ${kin.relation}`
    : `${other} and ${one} are distant family`;
}

export function Related({
  family,
  c,
  a,
  b,
  kin,
  onChange,
  onSurprise,
  onSwap,
  onStop,
  onShow,
}: {
  family: HouseFamily;
  c: Column;
  a: string;
  b: string;
  kin: Kin | null;
  onChange: (which: 'a' | 'b') => void;
  onSurprise: () => void;
  /** The same two, said the other way round. */
  onSwap: () => void;
  /** Whoever is in between them, asked about instead. */
  onStop: (id: string) => void;
  /** All of the way from one to the other, on the tree. */
  onShow: () => void;
}) {
  const [one, other] = [family.people.get(a)!, family.people.get(b)!];
  const { wide } = c;
  const w = wide ? 300 : (c.column - 14) / 2;
  const h = Math.round(w * (wide ? 0.96 : 1.02));
  const between = kin && kin.steps > 1 ? kin.route.slice(1, -1) : [];
  const answer = sayingOf(kin, family, a, b);
  const room = wide ? c.column - w * 2 - 80 : c.column;
  const size = Math.max(wide ? 28 : 24, Math.min(wide ? 40 : 30, fitLine(answer, room * (wide ? 2.6 : 1.9), 44))); // prettier-ignore
  const words = (
    <View style={[styles.middle, wide && { width: room }]}>
      <Text
        aria-live="polite"
        style={[styles.answer, { fontSize: size, lineHeight: Math.ceil(size * 1.24) }]}
      >
        {answer}
      </Text>
      {between.length > 0 ? (
        <View style={styles.way}>
          <Text style={styles.by}>By way of</Text>
          <View style={styles.stops}>
            {between.map((stop) => {
              const who = family.people.get(stop.id);
              return who ? (
                <Pressable
                  key={stop.id}
                  role="button"
                  aria-label={`How is ${who.full} related to ${one.full}?`}
                  onPress={() => onStop(stop.id)}
                  style={({ pressed }) => [styles.stop, pressed && styles.pressed]}
                >
                  <Lit who={who} w={60} />
                  <Text style={styles.stopName} numberOfLines={2}>
                    {who.name}
                  </Text>
                </Pressable>
              ) : null;
            })}
          </View>
        </View>
      ) : null}
      <View style={styles.go}>
        <CallButton role="button" icon="shuffle" label="Try another two" onPress={onSurprise} />
        {kin ? (
          <View style={styles.also}>
            <More dark role="button" label="Show me on the tree" onPress={onShow} />
            <More dark role="button" label="Swap them round" onPress={onSwap} />
          </View>
        ) : null}
      </View>
    </View>
  );
  return (
    <Section title="How are they related?" c={c} first dark>
      <View style={[styles.pair, { paddingHorizontal: c.edge }]}>
        <One who={one} looks="right" w={w} h={h} onChange={() => onChange('a')} />
        {wide ? words : null}
        <One who={other} looks="left" w={w} h={h} onChange={() => onChange('b')} />
      </View>
      {wide ? null : <View style={{ paddingHorizontal: c.edge, marginTop: 26 }}>{words}</View>}
    </Section>
  );
}

const ROUND = 24;
const styles = StyleSheet.create({
  pair: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  window: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: ROUND,
    backgroundColor: ink(1),
  },
  clip: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    borderBottomLeftRadius: ROUND,
    borderBottomRightRadius: ROUND,
  } as object,
  pressed: { transform: [{ scale: 0.98 }] },
  name: {
    marginTop: 12,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 23,
    color: COLORS.beige,
    textAlign: 'center',
  },
  change: {
    marginTop: 2,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 19,
    color: INK_TEXT.muted,
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
  middle: { alignItems: 'center' },
  answer: { fontFamily: 'Flame-Regular', color: COLORS.beige, textAlign: 'center', textWrap: 'balance' } as object, // prettier-ignore
  way: { marginTop: 20, alignItems: 'center', gap: 12 },
  by: { fontFamily: 'FlameSans-Regular', fontSize: 15, lineHeight: 21, color: INK_TEXT.muted },
  stops: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14 },
  stop: { width: 84, alignItems: 'center' },
  stopName: {
    marginTop: 6,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 17,
    color: COLORS.beige,
    textAlign: 'center',
  },
  go: { marginTop: 26, alignItems: 'center', gap: 14 },
  also: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 24,
    rowGap: 8,
  },
});
