// Who has just been pressed on the tree: where they come in the family, in words, and where to
// go from there. It is at the foot of the screen, where nothing it covers is them.
import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { COLORS, GOLD_INK, INK_TEXT, SURFACE } from '../../../constants/colors';
import type { HouseFamily } from '../../../hooks/useHouseTree';
import { CallButton } from '../../landing/CallButton';
import { Text } from '../../ui/Text';
import { Lit } from './Window';

const list = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`; // prettier-ignore

/** Three things at the most: whose child, whose husband, and whose mother. */
function storyOf(id: string, { people, ties }: HouseFamily): string {
  const me = people.get(id)!;
  const names = (all: string[] | undefined, most = 4) => {
    const known = (all ?? []).flatMap((i) => people.get(i)?.name ?? []);
    return known.length > most ? [...known.slice(0, most - 1), `${known.length - most + 1} more`] : known; // prettier-ignore
  };
  const word = (m: string, f: string, x: string) => (me.gender === 'm' ? m : me.gender === 'f' ? f : x); // prettier-ignore
  const taken = (p: string) => ties.chosen.has(`${id}|${p}`);
  const [from, by] = [(ties.parents.get(id) ?? []).filter((p) => !taken(p)), (ties.parents.get(id) ?? []).filter(taken)]; // prettier-ignore
  const kids = ties.children.get(id) ?? [];
  const wed = ties.wed.get(id) ?? [];
  const parts = [
    from.length > 0 && `${word('Son', 'Daughter', 'Child')} of ${list(names(from))}`,
    by.length > 0 && `Adopted ${word('son', 'daughter', 'child')} of ${list(names(by))}`,
    wed.length > 0 && `Married to ${list(names(wed))}`,
    kids.length > 0 && `${word('Father', 'Mother', 'Parent')} of ${list(names(kids))}`,
  ].filter((p): p is string => !!p);
  return parts.length > 0 ? `${parts.slice(0, 3).join('. ')}.` : '';
}

/** At the foot of the screen, over the page. */
function Foot({ label, wide, children }: { label: string; wide: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  // Whoever is going by the keyboard goes on from here, and not from the end of the page.
  useEffect(() => {
    if (document.activeElement?.matches(':focus-visible')) box.current?.focus({ preventScroll: true }); // prettier-ignore
  }, []);
  return (
    <div
      ref={box}
      tabIndex={-1}
      role="dialog"
      aria-label={label}
      className="kin-card"
      style={{
        position: 'fixed',
        zIndex: 30,
        left: 0,
        right: 0,
        bottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)',
        display: 'flex',
        justifyContent: 'center',
        padding: '0 12px',
        pointerEvents: 'none',
        outline: 'none',
      }}
    >
      <style>{CSS}</style>
      <View style={[styles.card, wide && styles.cardWide]}>{children}</View>
    </div>
  );
}

const Close = ({ onPress }: { onPress: () => void }) => (
  <Pressable role="button" aria-label="Close" hitSlop={10} onPress={onPress} style={styles.close}>
    <Ionicons name="close" size={18} color={COLORS.beige} />
  </Pressable>
);

/** What it is that is lit on the tree, for as long as only that is. */
export function WayCard({
  said,
  wide,
  onBack,
  onClose,
}: {
  said: string;
  wide: boolean;
  onBack: () => void;
  onClose: () => void;
}) {
  return (
    <Foot label={said} wide={wide}>
      <View style={styles.top}>
        <Text style={[styles.name, styles.words]}>{said}</Text>
        <Close onPress={onClose} />
      </View>
      <View style={styles.go}>
        <CallButton tight role="button" label="Show everybody" onPress={onClose} />
        <CallButton tight quiet role="button" label="Ask about another two" onPress={onBack} />
      </View>
    </Foot>
  );
}

export function Card({
  id,
  family,
  wide,
  onMeet,
  onAsk,
  onClose,
}: {
  id: string;
  family: HouseFamily;
  wide: boolean;
  onMeet: () => void;
  onAsk: () => void;
  onClose: () => void;
}) {
  const who = family.people.get(id)!;
  const said = storyOf(id, family);
  const first = who.name.split(' ')[0].length > 2 ? who.name : who.full;
  return (
    <Foot label={who.full} wide={wide}>
      <View style={styles.top}>
        <Lit who={who} w={64} />
        <View style={styles.words}>
          <Text style={styles.name} numberOfLines={2}>
            {who.full}
          </Text>
          {who.crowned ? (
            <Text style={styles.when}>
              <MaterialCommunityIcons name="crown" size={13} color={GOLD_INK} />
              {`  On the throne ${who.role}`}
            </Text>
          ) : null}
          {said || who.role ? (
            <Text style={styles.said} numberOfLines={3}>
              {said || who.role}
            </Text>
          ) : null}
        </View>
        <Close onPress={onClose} />
      </View>
      <View style={styles.go}>
        <CallButton tight label={`Meet ${first}`} onPress={onMeet} />
        <CallButton tight quiet role="button" label="Related to who?" onPress={onAsk} />
      </View>
    </Foot>
  );
}

const CSS =
  '@media (prefers-reduced-motion:no-preference){.kin-card{animation:kin-card 320ms cubic-bezier(.2,.8,.2,1)}}' +
  '@keyframes kin-card{from{transform:translateY(24px);opacity:0}}';

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 440,
    padding: 16,
    gap: 14,
    borderRadius: 24,
    backgroundColor: SURFACE.ink,
    boxShadow: '0 18px 50px rgba(11,24,30,0.4)',
    pointerEvents: 'auto',
  } as object,
  cardWide: { maxWidth: 520, padding: 20 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  words: { flex: 1, minWidth: 0 },
  name: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 29, color: COLORS.beige },
  when: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 19, color: INK_TEXT.muted },
  said: {
    marginTop: 2,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 21,
    color: INK_TEXT.muted,
  },
  close: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(245,235,220,0.12)',
  },
  go: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
