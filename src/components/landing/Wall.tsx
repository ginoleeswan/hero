// "From every universe": a wall of paintings, one big one and twenty around it, and a way to
// hang it with only the ones from yours. Tap anybody for their page.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, PAPER_TEXT } from '../../constants/colors';
import { FLAME_LINE, fitLine } from '../../lib/game/fit';
import { CHARACTERS, WALL } from '../../lib/landing/show';
import { nameSize } from '../matchmaker/DeckTile';
import { Text } from '../ui/Text';
import { Framed, type Sitter } from './Framed';

const SETTLE = cubicBezier(0.16, 1, 0.3, 1);
const HUNG = {
  from: { opacity: 0, transform: [{ translateY: 18 }, { scale: 0.94 }] },
  to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
};

export function Wall({
  width,
  edge,
  onMeet,
  onAll,
}: {
  /** Of the column it is in, and from there to the edge of the screen. */
  width: number;
  edge: number;
  onMeet: (who: { id: string }) => void;
  onAll: () => void;
}) {
  const still = useReducedMotion();
  const [on, setOn] = useState(0);
  /** Not the first time: they are already there when it is scrolled to. */
  const [turned, setTurned] = useState(false);
  const across = width >= 1000 ? 8 : width >= 640 ? 6 : 3;
  const down = across === 8 ? 3 : 4;
  const gap = width >= 640 ? 12 : 8;
  const w = (width - gap * (across - 1)) / across;
  const h = Math.round(w * 1.34);
  // One is two by two, and the last is the way to the rest of them.
  const shown = WALL[on].all.slice(0, across * down - 4);
  const place = (i: number) => {
    // The big one is in the corner, and everybody else goes round it.
    let cell = 0;
    for (let n = 0; ; cell++) {
      const [col, row] = [cell % across, Math.floor(cell / across)];
      if (col < 2 && row < 2) continue;
      if (++n === i) return { col, row };
    }
  };
  const at = (col: number, row: number) => ({ left: col * (w + gap), top: row * (h + gap) });
  const last = place(shown.length);
  const count = Math.floor(fitLine(`${CHARACTERS}+`, w - 14, 30));

  return (
    <View>
      <Text role="heading" aria-level={2} style={[styles.title, width >= 640 && styles.titleWide]}>
        From every universe
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -edge }}
        contentContainerStyle={[styles.tabs, { paddingHorizontal: edge }]}
        role="tablist"
      >
        {WALL.map(({ label }, i) => (
          <Pressable
            key={label}
            role="tab"
            aria-selected={i === on}
            onPress={() => {
              setOn(i);
              setTurned(true);
            }}
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
              styles.tab,
              hovered && styles.tabOver,
              i === on && styles.tabOn,
            ]}
          >
            <Text style={[styles.tabText, i === on && styles.tabTextOn]}>{label}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={{ height: down * h + (down - 1) * gap }}>
        {shown.map((who, i) => {
          const big = i === 0;
          const { col, row } = big ? { col: 0, row: 0 } : place(i);
          return (
            <Animated.View
              key={`${on} ${who.id}`}
              style={[
                styles.at,
                at(col, row),
                still || !turned
                  ? null
                  : ({
                      animationName: HUNG,
                      animationDuration: 420,
                      animationDelay: (col + row) * 32,
                      animationTimingFunction: SETTLE,
                      animationFillMode: 'backwards',
                    } as object),
              ]}
            >
              <Hung
                who={who}
                w={big ? w * 2 + gap : w}
                h={big ? h * 2 + gap : h}
                big={big}
                still={still}
                onMeet={onMeet}
              />
            </Animated.View>
          );
        })}
        <Pressable
          role="link"
          accessibilityLabel={`Explore all ${CHARACTERS} characters`}
          onPress={onAll}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
            styles.at,
            styles.more,
            at(last.col, last.row),
            { width: w, height: h },
            hovered && styles.moreOver,
          ]}
        >
          <Text
            style={[styles.count, { fontSize: count, lineHeight: Math.ceil(count * FLAME_LINE) }]}
          >
            {CHARACTERS}+
          </Text>
          <Text style={styles.all}>See everyone</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Hung({
  who,
  w,
  h,
  big,
  still,
  onMeet,
}: {
  who: Sitter;
  w: number;
  h: number;
  big: boolean;
  still: boolean;
  onMeet: (who: { id: string }) => void;
}) {
  return (
    <Pressable role="link" accessibilityLabel={who.name} onPress={() => onMeet(who)}>
      {({ hovered, pressed }: { pressed: boolean; hovered?: boolean }) => (
        <Animated.View
          style={
            {
              borderRadius: big ? 20 : 12,
              transform: [{ scale: pressed ? 0.97 : hovered && !still ? 1.035 : 1 }],
              boxShadow: hovered ? '0 18px 32px -12px rgba(11,24,32,0.55)' : 'none',
              transitionProperty: ['transform', 'boxShadow'],
              transitionDuration: still ? 0 : 260,
              transitionTimingFunction: SETTLE,
            } as object
          }
        >
          <Framed who={who} w={w} h={h} round={big ? 20 : 12} />
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(11,24,32,0)', 'rgba(11,24,32,0.78)']}
            style={[styles.shade, { height: big ? 120 : 58, borderRadius: big ? 20 : 12 }]}
          />
          <Text
            numberOfLines={1}
            style={[styles.name, big ? styles.nameBig : { fontSize: nameSize(who.name, w - 14) }]}
          >
            {who.name}
          </Text>
        </Animated.View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  title: { fontFamily: 'Flame-Regular', fontSize: 38, lineHeight: 46, color: COLORS.navy },
  titleWide: { fontSize: 46, lineHeight: 56 },
  tabs: { gap: 8, paddingTop: 14, paddingBottom: 20 },
  tab: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 999,
    justifyContent: 'center',
    backgroundColor: 'rgba(41,60,67,0.08)',
  },
  tabOver: { backgroundColor: 'rgba(41,60,67,0.14)' },
  tabOn: { backgroundColor: COLORS.deepNavy },
  tabText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: PAPER_TEXT.primary },
  tabTextOn: { color: COLORS.beige },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  name: {
    position: 'absolute',
    left: 6,
    right: 6,
    bottom: 8,
    fontFamily: 'Flame-Regular',
    lineHeight: 18,
    textAlign: 'center',
    color: COLORS.beige,
  },
  nameBig: { fontSize: 23, lineHeight: 30, bottom: 12 },
  more: {
    borderRadius: 12,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.orange,
  },
  moreOver: { backgroundColor: '#f08a4b' },
  count: { fontFamily: 'Flame-Regular', color: COLORS.deepNavy },
  all: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12, lineHeight: 18, color: COLORS.deepNavy },
});
