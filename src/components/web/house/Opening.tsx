// The top of a family's page: the ones that have been painted, standing together, and who the
// family is. The tree it is all about shows under it before anything has been scrolled.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import type { House, DynastyFacts } from '../../../hooks/useHouse';
import { lightOf } from '../../../lib/debate/light';
import { inRow, inRows, sits } from '../../../lib/family/portrait';
import { fitLine } from '../../../lib/game/fit';
import { CallButton } from '../../landing/CallButton';
import { GRAIN, INK, ink, lamp } from '../../landing/light';
import { Text } from '../../ui/Text';
import type { Column } from '../character/parts';
import { TOPBAR_HEIGHT } from '../TopBar';
import { Portrait } from './Portrait';

/** As wide as a row of them goes before they are too far from what they are called. */
const MOST = 1180;

export function Opening({
  house,
  members,
  count,
  dynasty,
  area: { width, height },
  c,
  asked = null,
  told,
  onFind,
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
}) {
  const { wide } = c;
  const across = Math.min(MOST, width);
  const sitters = useMemo(() => members.filter(sits).map((id) => ({ id, name: '' })), [members]);
  const some = sitters.length > 0;
  const tall = some ? (wide ? Math.min(440, Math.max(320, height * 0.5)) : Math.min(390, height * 0.46)) : TOPBAR_HEIGHT + 24; // prettier-ignore
  const placed = useMemo(() => {
    if (!some) return [];
    if (wide && sitters.length > 2) {
      const row = sitters.slice(0, Math.min(6, Math.floor(across / 170)));
      const top = TOPBAR_HEIGHT;
      return inRow(row, {
        w: across,
        h: tall - top,
        over: top,
        looks: 'right',
        clear: top + 6,
      }).reverse();
    }
    return inRows(sitters.slice(0, 5), { w: Math.min(across, 620), h: tall, top: TOPBAR_HEIGHT + 2, most: wide ? 150 : 94 }); // prettier-ignore
  }, [some, sitters, wide, across, tall]);
  const room = wide && sitters.length > 2 ? across : Math.min(across, 620);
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
    <View style={[styles.stage, { paddingBottom: wide ? 44 : 30 }]}>
      <View style={{ height: tall }}>
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundImage: lamp(
                `50% ${tall * 0.56}px`,
                `${wide ? Math.min(width * 0.52, 820) : width * 0.95}px ${tall * 0.86}px`,
                lightOf(house.sigil_tint ?? COLORS.orange),
              ),
            } as object,
          ]}
        />
        <View style={styles.grain} />
        <View style={[styles.them, { width: room, left: (width - room) / 2 }]}>
          <Portrait who={placed} floor={tall} eager />
        </View>
        <View style={styles.melt} />
      </View>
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
  grain: {
    ...StyleSheet.absoluteFill,
    backgroundImage: GRAIN,
    mixBlendMode: 'overlay',
    opacity: 0.16,
  } as object,
  them: { position: 'absolute', top: 0, bottom: 0, overflow: 'hidden' },
  melt: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '26%',
    backgroundImage: `linear-gradient(to bottom, ${ink(0)}, ${ink(0.7)} 62%, ${ink(1)})`,
  } as object,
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
