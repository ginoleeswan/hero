// "Who were they?": everyone who opened the site, sorted into people, can't
// tell, you, and bots. One bar for the proportions, one row per group with what
// put them there; a row opens Visitors showing just that group.
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '../../../../ui/Text';
import { COLORS } from '../../../../../constants/colors';
import { LABEL } from '../../../../../design/type';
import { CC, paperInk } from '../../format';
import { Panel } from '../../Panel';
import type { VisitorGroup } from '../../../../../lib/db/audience';
import type { Who } from '../../../../../lib/db/traffic';
import { GROUPS, evidenceText } from './who';

type Hover = { pressed: boolean; hovered?: boolean };

const day = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });

export function WhoPanel({
  who,
  days,
  compact = false,
  onOpen,
}: {
  who: Who;
  days: number;
  /** Just the counts, without what put them there. */
  compact?: boolean;
  onOpen: (group: VisitorGroup) => void;
}) {
  const count: Record<VisitorGroup, number> = {
    people: who.people,
    unsure: who.unsure,
    you: who.you,
    bots: who.bots + who.tests,
  };
  const total = GROUPS.reduce((n, g) => n + count[g.key], 0);

  return (
    <Panel title="Who were they?" hint={`Everyone who opened the site in the last ${days} days`}>
      {total > 0 ? (
        <View style={s.bar} accessibilityElementsHidden>
          {GROUPS.filter((g) => count[g.key] > 0).map((g) => (
            <View
              key={g.key}
              style={[s.segment, { flexGrow: count[g.key], backgroundColor: g.tint }]}
            />
          ))}
        </View>
      ) : null}
      <View style={compact && s.pairs}>
        {GROUPS.map((g, i) => (
          <Pressable
            key={g.key}
            onPress={() => onOpen(g.key)}
            accessibilityRole="button"
            accessibilityLabel={`${count[g.key]} ${g.label}. Show them`}
            style={({ hovered }: Hover) => [
              s.row,
              compact && s.rowCompact,
              i > 0 && !compact && s.divide,
              hovered && s.hover,
            ]}
          >
            <View style={[s.icon, { backgroundColor: g.tint + '26' }]}>
              <Ionicons name={g.icon} size={14} color={paperInk(g.tint)} />
            </View>
            <Text style={[s.count, compact && s.countCompact]}>
              {count[g.key].toLocaleString()}
            </Text>
            <View style={s.words}>
              <Text style={s.label}>{g.label}</Text>
              {compact ? null : (
                <Text style={s.means}>
                  {g.key === 'people' && who.people > 0
                    ? evidenceText(who)
                    : g.key === 'bots' && who.tests > 0
                      ? `${who.tests.toLocaleString()} of them our own tests`
                      : g.means}
                </Text>
              )}
            </View>
            <Ionicons name="chevron-forward" size={14} color={CC.faint} />
          </Pressable>
        ))}
      </View>
      {compact ? null : (
        <Text style={s.foot}>
          Somebody with an account counts once. A guest counts once per browser, so a phone and a
          laptop are two.{' '}
          {who.touchSince
            ? `Since ${day(who.touchSince)} the site also notes the first tap or scroll, so fewer visits stay “can’t tell”.`
            : 'Once the first tap or scroll is noted, fewer visits will stay “can’t tell”.'}
        </Text>
      )}
    </Panel>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    height: 10,
    borderRadius: 999,
    overflow: 'hidden',
    gap: 2,
    marginBottom: 6,
  },
  // Wide enough to be seen, however few.
  segment: { flexBasis: 0, minWidth: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    paddingHorizontal: 6,
    marginHorizontal: -6,
    borderRadius: 8,
  },
  // Two by two, so all four fit under "Needs attention" on a laptop screen.
  pairs: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 },
  rowCompact: {
    flexGrow: 1,
    flexBasis: '44%',
    minWidth: 190,
    paddingVertical: 5,
    marginHorizontal: 0,
  },
  countCompact: { minWidth: 0 },
  divide: { borderTopWidth: 1, borderTopColor: CC.hairline },
  hover: { backgroundColor: 'rgba(231,115,51,0.06)' },
  icon: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  count: {
    fontFamily: 'Flame-Regular',
    fontSize: 20,
    lineHeight: 25,
    minWidth: 46,
    textAlign: 'right',
    color: COLORS.black,
    fontVariant: ['tabular-nums'],
  },
  words: { flex: 1, minWidth: 0 },
  label: { ...LABEL.md, color: COLORS.navy },
  means: { ...LABEL.regular, fontSize: 12, lineHeight: 16, color: CC.muted },
  foot: { ...LABEL.regular, fontSize: 12, lineHeight: 17, color: CC.muted, marginTop: 10 },
});
