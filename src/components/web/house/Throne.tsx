// Everybody who was on the throne, one after another, and how long each of them kept it.
import { Pressable, StyleSheet, View } from 'react-native';
import { PAPER_TEXT } from '../../../constants/colors';
import type { HouseFamily } from '../../../hooks/useHouseTree';
import { longFor, type Reign } from '../../../lib/family/reigns';
import { Text } from '../../ui/Text';
import { Face, walkerOf } from '../character/FamilyTree';
import { Section, type Column } from '../character/parts';

export function Throne({
  reigns,
  family,
  c,
  tint,
  first,
  onPick,
}: {
  reigns: Reign[];
  family: HouseFamily;
  c: Column;
  tint: string;
  first?: boolean;
  onPick: (id: string) => void;
}) {
  const known = reigns.filter((r) => r.years !== null);
  const most = Math.max(1, ...known.map((r) => r.years!));
  const longest = known.find((r) => r.years === most);
  const two = c.wide;
  const half = Math.ceil(reigns.length / 2);
  /** A column of blank heads says nothing, so it is only there when most of them have a face. */
  const seen = reigns.filter((r) => family.people.get(r.id)!.drawn).length * 2 >= reigns.length;
  const row = ({ id, said, years }: Reign) => {
    const who = family.people.get(id)!;
    return (
      <Pressable
        key={id}
        role="button"
        aria-label={`${who.full}, ${said}${years === null ? '' : `, ${longFor(years)}`}. Find them on the tree`} // prettier-ignore
        onPress={() => onPick(id)}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        {seen ? (
          <View style={styles.face} aria-hidden>
            <Face who={walkerOf(who)!} w={36} looks="right" />
          </View>
        ) : null}
        <Text style={[styles.name, two && styles.nameWide]} numberOfLines={1}>
          {who.name}
        </Text>
        <View style={styles.track}>
          <View
            style={[styles.bar, { width: `${Math.max(1.5, ((years ?? 0) / most) * 100)}%`, backgroundColor: tint }]} // prettier-ignore
          />
        </View>
        <Text style={styles.years}>{years === null ? said : longFor(years)}</Text>
      </Pressable>
    );
  };
  return (
    <Section title="On the throne" c={c} first={first}>
      <View style={{ paddingHorizontal: c.edge }}>
        {longest ? (
          <Text style={styles.lead}>
            {`${reigns.length} of them ruled, one after another. ${family.people.get(longest.id)!.name.replace(' ', '\u00a0')} lasted the longest.`}
          </Text>
        ) : null}
        <View style={two && styles.two}>
          <View style={two && styles.half}>{reigns.slice(0, two ? half : undefined).map(row)}</View>
          {two ? <View style={styles.half}>{reigns.slice(half).map(row)}</View> : null}
        </View>
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  lead: {
    marginBottom: 14,
    maxWidth: 620,
    fontFamily: 'FlameSans-Regular',
    fontSize: 18,
    lineHeight: 26,
    color: PAPER_TEXT.muted,
  },
  two: { flexDirection: 'row', gap: 72 },
  half: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 44 },
  pressed: { opacity: 0.6 },
  face: { width: 36, height: 39 },
  name: {
    width: 104,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 20,
    color: PAPER_TEXT.primary,
  },
  nameWide: { width: 128 },
  track: { flex: 1, height: 10 },
  bar: { height: 10, borderRadius: 999 },
  years: {
    width: 66,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13.5,
    lineHeight: 20,
    color: PAPER_TEXT.muted,
    textAlign: 'right',
  },
});
