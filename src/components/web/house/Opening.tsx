// The top of a family's page: the ones that have been painted, standing together, and who the
// family is. The tree it is all about shows under it before anything has been scrolled.
import { StyleSheet, View } from 'react-native';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import type { House, DynastyFacts } from '../../../hooks/useHouse';
import { sits } from '../../../lib/family/portrait';
import { fitLine } from '../../../lib/game/fit';
import { CallButton } from '../../landing/CallButton';
import { INK } from '../../landing/light';
import { Text } from '../../ui/Text';
import type { Column } from '../character/parts';
import { Group, groupHeight } from './Group';

export function Opening({
  house,
  members,
  count,
  dynasty,
  area,
  c,
  asked = null,
  told,
  onFind,
  nameOf,
  onPick,
}: {
  house: Omit<House, 'slug' | 'universe'>;
  /** The best known first. */
  members: string[];
  count?: number;
  /** Not until all of them are here. */
  dynasty?: DynastyFacts;
  area: { width: number; height: number };
  c: Column;
  /** Whoever the link was about. */
  asked?: string | null;
  /** How two of them are related, where the link was about the two. */
  told?: string;
  onFind?: () => void;
  nameOf?: (id: string) => string;
  /** Not until there is a tree to find them on. */
  onPick?: (id: string) => void;
}) {
  const { wide } = c;
  const some = members.some(sits);
  const tall = groupHeight(some, wide, area.height);
  const size = Math.floor(fitLine(house.name, c.column, wide ? 84 : 52));
  const facts = [
    count ? `${count} ${count === 1 ? 'person' : 'people'}` : null,
    dynasty && dynasty.crowned > 1 ? `${dynasty.crowned} on the throne` : null,
    dynasty?.span,
    house.seat,
  ].filter((f): f is string => !!f);
  /** Two and two, where all of them are not going to go on one line. */
  const lines = !wide && facts.length > 3 ? [facts.slice(0, 2), facts.slice(2)] : [facts];
  return (
    <View style={[styles.stage, { paddingBottom: 44 }]}>
      <Group
        ids={members}
        tint={house.sigil_tint ?? COLORS.orange}
        area={area}
        tall={tall}
        wide={wide}
        nameOf={nameOf}
        onPick={onPick}
        pickWords="Find them on the tree"
      />
      <View
        style={[
          styles.words,
          { paddingHorizontal: c.edge, marginTop: some ? (wide ? -18 : -6) : 0 },
        ]}
      >
        <Text
          role="heading"
          aria-level={1}
          style={[styles.name, { fontSize: size, lineHeight: Math.ceil(size * 1.22) }]}
        >
          {house.name}
        </Text>
        {house.words ? (
          <Text style={[styles.motto, wide && styles.mottoWide]}>{`“${house.words}”`}</Text>
        ) : null}
        {house.blurb ? (
          <Text style={[styles.blurb, wide && styles.blurbWide]}>{house.blurb}</Text>
        ) : null}
        {facts.length > 0 ? (
          <View style={styles.facts}>
            {lines.map((some) => (
              <Text key={some[0]} style={styles.fact}>
                {some.join('  ·  ')}
              </Text>
            ))}
          </View>
        ) : null}
        {asked && onFind ? (
          <View style={styles.find}>
            {told ? <Text style={[styles.told, wide && styles.toldWide]}>{told}</Text> : null}
            <CallButton
              role="button"
              icon="arrow-down"
              label={told ? 'Show me on the tree' : `Find ${asked} on the tree`}
              onPress={onFind}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { backgroundColor: INK },
  words: { alignItems: 'center' },
  name: { fontFamily: 'Flame-Regular', color: COLORS.beige, textAlign: 'center' },
  motto: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 18,
    lineHeight: 27,
    color: COLORS.beige,
    textAlign: 'center',
  },
  mottoWide: { fontSize: 23, lineHeight: 32 },
  blurb: {
    marginTop: 12,
    maxWidth: 420,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 24,
    color: INK_TEXT.muted,
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
  blurbWide: { maxWidth: 640, fontSize: 18, lineHeight: 29 },
  facts: { marginTop: 14 },
  fact: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13.5,
    lineHeight: 21,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
  find: { marginTop: 20, alignItems: 'center' },
  told: {
    marginTop: 8,
    marginBottom: 18,
    fontFamily: 'Flame-Regular',
    fontSize: 23,
    lineHeight: 30,
    color: COLORS.beige,
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
  toldWide: { fontSize: 30, lineHeight: 38 },
});
