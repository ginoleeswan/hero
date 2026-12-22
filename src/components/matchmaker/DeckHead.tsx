// The row on top of the deck. A round search button, which opens into a field
// across the whole row, and then a few words for who to show.
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { cubicBezier } from 'react-native-reanimated';
import { COLORS, INK_TEXT, SURFACE } from '../../constants/colors';
import type { DeckFilter } from '../../lib/matchmaker/types';
import { Text, TextInput } from '../ui/Text';
import { isRinged } from './DeckTile';

const isWeb = Platform.OS === 'web';
export const HEAD_H = 52;
const ROUND = 44;
const EXPO = cubicBezier(0.16, 1, 0.3, 1);

/** The words go under the button, and off the edge of the page, without a hard line. */
const MELT =
  'linear-gradient(to right, transparent 0, #000 14px, #000 calc(100% - 22px), transparent)';

const CHIPS: [DeckFilter, string][] = [
  ['all', 'Everybody'],
  ['teams', 'Teams'],
  ['heroes', 'Heroes'],
  ['villains', 'Villains'],
  ['marvel', 'Marvel'],
  ['dc', 'DC'],
  ['more', 'More'],
];

export function DeckHead({
  query,
  onQuery,
  filter,
  onFilter,
  teams,
  open,
  onOpen,
  onSubmit,
  width,
  inset,
  still,
}: {
  query: string;
  onQuery: (q: string) => void;
  filter: DeckFilter;
  onFilter: (f: DeckFilter) => void;
  teams: boolean;
  open: boolean;
  onOpen: (open: boolean) => void;
  onSubmit: () => void;
  width: number;
  inset: number;
  still: boolean;
}) {
  const field = useRef<TextInput>(null);
  const button = useRef<View>(null);
  const close = () => {
    onQuery('');
    onOpen(false);
    field.current?.blur();
  };
  // Back to where the keyboard was, once there is a button there to go to.
  const escaped = useRef(false);
  useEffect(() => {
    if (open || !escaped.current) return;
    escaped.current = false;
    button.current?.focus();
  }, [open]);
  const moving = (what: string, ms: number) =>
    ({
      transitionProperty: what,
      transitionDuration: still ? 0 : ms,
      transitionTimingFunction: EXPO,
    }) as object;

  return (
    <View style={styles.head}>
      <Animated.View
        style={[
          styles.pill,
          { left: inset, width: open ? Math.max(ROUND, width - inset * 2) : ROUND },
          moving('width', 420),
        ]}
      >
        {/* Always here, so that the tap that opens it can put the cursor in it:
            a phone only brings the keyboard up from inside the tap itself. */}
        <TextInput
          ref={field}
          value={query}
          onChangeText={onQuery}
          onSubmitEditing={onSubmit}
          onKeyPress={(e) => {
            if (e.nativeEvent.key !== 'Escape') return;
            escaped.current = true;
            close();
          }}
          placeholder="Search 34,000 characters"
          placeholderTextColor={INK_TEXT.placeholder}
          accessibilityLabel="Search every character"
          returnKeyType="go"
          autoCapitalize="none"
          autoCorrect={false}
          tabIndex={open ? 0 : -1}
          aria-hidden={!open}
          pointerEvents={open ? 'auto' : 'none'}
          style={[styles.input, !open && styles.hidden]}
        />
        <Pressable
          ref={button}
          onPress={() => {
            onOpen(true);
            field.current?.focus();
          }}
          disabled={open}
          role="button"
          accessibilityLabel="Search"
          aria-hidden={open}
          tabIndex={open ? -1 : 0}
          style={[styles.round, styles.left]}
        >
          <Ionicons name="search" size={19} color={INK_TEXT.primary} />
        </Pressable>
        {open ? (
          <Pressable
            onPress={close}
            role="button"
            accessibilityLabel="Close search"
            style={[styles.round, styles.right]}
          >
            <Ionicons name="close" size={20} color={INK_TEXT.muted} />
          </Pressable>
        ) : null}
      </Animated.View>

      <Animated.View
        pointerEvents={open ? 'none' : 'auto'}
        aria-hidden={open}
        style={[
          styles.rail,
          { left: inset + ROUND, opacity: open ? 0 : 1 },
          moving('opacity', open ? 120 : 260),
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          role="radiogroup"
          accessibilityLabel="Who to show"
          contentContainerStyle={[styles.chips, { paddingRight: inset }]}
          style={styles.scroll}
        >
          {CHIPS.map(([key, label]) =>
            key === 'teams' && !teams ? null : (
              <Chip
                key={key}
                label={label}
                on={key === filter}
                off={open}
                onPress={() => onFilter(key)}
              />
            ),
          )}
        </ScrollView>
        {isWeb ? null : (
          <LinearGradient
            pointerEvents="none"
            colors={[SURFACE.ink, `${SURFACE.ink}00`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.melt}
          />
        )}
      </Animated.View>
    </View>
  );
}

function Chip({
  label,
  on,
  off,
  onPress,
}: {
  label: string;
  on: boolean;
  off: boolean;
  onPress: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [ringed, setRinged] = useState(false);
  const me = useRef<View>(null);
  // The one in use is never the one that is half off the end of the row.
  useEffect(() => {
    if (!isWeb || !on) return;
    (me.current as unknown as HTMLElement | null)?.scrollIntoView?.({
      inline: 'nearest',
      block: 'nearest',
      behavior: 'smooth',
    });
  }, [on]);
  return (
    <Pressable
      ref={me}
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      onFocus={(e) => setRinged(isRinged(e.target))}
      onBlur={() => setRinged(false)}
      role="radio"
      aria-checked={on}
      tabIndex={off ? -1 : 0}
      style={styles.chip}
    >
      <View style={[styles.word, on && styles.wordOn, ringed && styles.ring]}>
        <Text style={[styles.label, (on || hovered) && styles.labelOn]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const pointer = Platform.select({
  web: { cursor: 'pointer', outlineStyle: 'none' } as object,
  default: {},
});

const styles = StyleSheet.create({
  head: { height: HEAD_H, justifyContent: 'center', zIndex: 2 },
  rail: { position: 'absolute', right: 0, top: 0, bottom: 0 },
  scroll: Platform.select({
    web: {
      maskImage: MELT,
      WebkitMaskImage: MELT,
    } as object,
    default: {},
  }),
  chips: { alignItems: 'center', paddingLeft: 10, height: HEAD_H },
  melt: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 14 },
  chip: { height: 44, minWidth: 44, justifyContent: 'center', ...pointer },
  word: { height: 34, paddingHorizontal: 11, borderRadius: 999, justifyContent: 'center' },
  wordOn: { backgroundColor: 'rgba(245,235,220,0.13)' },
  ring: Platform.select({
    web: { boxShadow: `inset 0 0 0 2px ${COLORS.beige}` } as object,
    default: {},
  }),
  label: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 13.5,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
  labelOn: { color: INK_TEXT.primary },
  pill: {
    position: 'absolute',
    top: (HEAD_H - ROUND) / 2,
    height: ROUND,
    borderRadius: 999,
    overflow: 'hidden',
    zIndex: 1,
    backgroundColor: 'rgba(245,235,220,0.09)',
  },
  input: {
    position: 'absolute',
    left: ROUND - 2,
    right: ROUND,
    top: 0,
    height: ROUND,
    color: COLORS.beige,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    padding: 0,
    ...Platform.select({ web: { outlineStyle: 'none' } as object, default: {} }),
  },
  hidden: { opacity: 0 },
  round: {
    position: 'absolute',
    top: 0,
    width: ROUND,
    height: ROUND,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({ web: { cursor: 'pointer' } as object, default: {} }),
  },
  left: { left: 0 },
  right: { right: 0 },
});
