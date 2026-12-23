// What they can do, as a sheet of stickers. Press one and it comes off the sheet, on to the
// window they are standing in, and they do it.
import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { COLORS, ORANGE_INK, PAPER_TEXT } from '../../../constants/colors';
import { useInViewOnce } from '../../../hooks/useInViewOnce';
import { abilitiesOf, type Ability } from '../../../lib/character/powers';
import { stands } from '../../../lib/debate/stands';
import { POWERS_FIELD } from '../../../lib/db/contributions';
import { pickSignaturePowers } from '../../character/SignaturePowers';
import { Text } from '../../ui/Text';
import { Rail, Section, type Column } from './parts';
import { PowerStage, Sticker, type Actor } from './PowerStage';
import type { CharacterPageModel } from './types';

/** On a desk, before they start another row, and how big one ever gets. */
const ACROSS = 12;
const BIGGEST = 148;
/** On a phone they are in two rows that go on past the edge, unless there are only a few. */
const ONE_ROW = 4;

export function Abilities({
  c,
  first,
  who,
  details,
  narrative,
  setEditTarget,
}: { c: Column; first?: boolean; who: Actor } & Pick<
  CharacterPageModel,
  'details' | 'narrative' | 'setEditTarget'
>) {
  const powers = details.powers;
  const explained = narrative?.powerExplainers;
  const all = useMemo(
    () => abilitiesOf(powers ?? [], pickSignaturePowers(powers ?? [], explained ?? [])),
    [powers, explained],
  );
  const [picked, setPicked] = useState({ i: 0, times: 0 });
  const stage = useRef<View>(null);
  const seen = useInViewOnce(stage, { threshold: 0.55, rootMargin: '0px' });
  if (all.length === 0) return null;

  const i = Math.min(picked.i, all.length - 1);
  const now = all[i];
  const width = c.wide ? Math.round(c.column * 0.54) : c.column;
  const height = c.wide ? 392 : Math.round(Math.min(330, Math.max(236, width * 0.72)));
  const show = (at: number) => setPicked(({ times }) => ({ i: at, times: times + 1 }));
  // Rows as long as each other: fifteen of them are eight and seven, and not twelve and three.
  const across = Math.ceil(all.length / Math.ceil(all.length / ACROSS));
  const each = c.wide
    ? Math.min(BIGGEST, Math.floor(c.column / across))
    : all.length <= ONE_ROW
      ? Math.floor(c.column / ONE_ROW)
      : 86;
  // Nothing under it moves from one of them to the next.
  const rows = Math.max(...all.map((a) => Math.ceil((a.line?.length ?? 0) / (width / 9.2))));
  const tile = (a: Ability, at: number) => (
    <Tile
      key={a.name}
      ability={a}
      at={at}
      on={at === i}
      width={each}
      art={c.wide ? Math.round(Math.min(94, each * 0.72)) : 62}
      onPress={() => show(at)}
    />
  );
  const tiles = all.map(tile);

  return (
    <Section
      title="What they can do"
      c={c}
      first={first}
      onEdit={() =>
        setEditTarget({ field: POWERS_FIELD, current: (details.powers ?? []).join('\n') })
      }
      editLabel="Edit abilities"
    >
      <View
        style={[
          styles.top,
          c.wide && styles.topWide,
          stands(who.id) && (c.wide ? styles.upWide : styles.up),
          { paddingHorizontal: c.edge },
        ]}
      >
        <View ref={stage}>
          <PowerStage
            who={who}
            ability={now}
            go={seen ? picked.times + 1 : 0}
            width={width}
            height={height}
            onAgain={() => show(i)}
          />
        </View>
        <View aria-live="polite" style={c.wide ? styles.saidWide : { minHeight: 43 + rows * 26 }}>
          <Text style={[styles.name, c.wide && styles.nameWide]}>{now.name}</Text>
          {now.line ? (
            <Text style={[styles.line, c.wide && styles.lineWide]}>{now.line}</Text>
          ) : null}
        </View>
      </View>
      {all.length === 1 ? null : c.wide || all.length <= ONE_ROW ? (
        <View
          role="group"
          aria-label="Everything they can do"
          style={[
            styles.sheet,
            c.wide ? styles.sheetWide : styles.few,
            { paddingHorizontal: c.edge },
          ]}
        >
          {tiles}
        </View>
      ) : (
        <View role="group" aria-label="Everything they can do" style={styles.sheet}>
          <Rail c={c} gap={2}>
            {Array.from({ length: Math.ceil(tiles.length / 2) }, (_, k) => (
              <View key={k} style={styles.two}>
                {tiles.slice(k * 2, k * 2 + 2)}
              </View>
            ))}
          </Rail>
        </View>
      )}
    </Section>
  );
}

function Tile({
  ability: { name, sticker },
  at,
  on,
  width,
  art,
  onPress,
}: {
  ability: Ability;
  at: number;
  on: boolean;
  width: number;
  art: number;
  onPress: () => void;
}) {
  /** Nobody ever stuck a sheet of stickers down straight. */
  const lean = ((at * 37) % 11) - 5;
  // "Swordsmanship" is all one word, and goes on one line.
  const longest = Math.max(...name.split(/[\s-]/).map((word) => word.length));
  const fontSize = Math.min(12, Math.max(10, Math.floor(((width + 8) / (longest * 0.64)) * 2) / 2));
  return (
    <Pressable role="button" aria-pressed={on} onPress={onPress} style={[styles.tile, { width }]}>
      {({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => (
        <>
          <View
            style={[
              styles.art,
              {
                width: art,
                height: art,
                transform: [
                  { rotate: `${on ? lean : hovered ? -lean : lean}deg` },
                  { scale: on ? 1 : pressed ? 0.92 : hovered ? 1.12 : 1 },
                ],
              },
            ]}
          >
            <Sticker name={sticker} gone={on} />
          </View>
          <Text style={[styles.label, { fontSize }, on && styles.labelOn]} numberOfLines={2}>
            {name}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Their head comes up out of the window, so there is room for it under the heading.
  top: { marginTop: 16, gap: 26 },
  up: { marginTop: 52 },
  upWide: { marginTop: 62 },
  topWide: { marginTop: 22, flexDirection: 'row', alignItems: 'center', gap: 64 },
  saidWide: { flex: 1, minHeight: 150, justifyContent: 'center' },
  name: { fontFamily: 'Flame-Regular', fontSize: 30, lineHeight: 37, color: COLORS.deepNavy },
  nameWide: { fontSize: 46, lineHeight: 56 },
  line: {
    marginTop: 6,
    maxWidth: 440,
    fontFamily: 'FlameSans-Regular',
    fontSize: 18,
    lineHeight: 26,
    color: PAPER_TEXT.primary,
  },
  lineWide: { marginTop: 10, fontSize: 23, lineHeight: 33 },
  sheet: { marginTop: 4 },
  sheetWide: { marginTop: 40, flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  few: { flexDirection: 'row' },
  // A corner that sticks up is not cut off by the row.
  two: { gap: 8, paddingTop: 10 },
  tile: { alignItems: 'center', cursor: 'pointer' } as object,
  art: {
    transitionProperty: 'transform',
    transitionDuration: '220ms',
    transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  } as object,
  label: {
    marginTop: 6,
    fontFamily: 'Nunito_700Bold',
    marginHorizontal: -4,
    fontSize: 12,
    lineHeight: 15,
    // Two lines, or the row under it is not level.
    minHeight: 30,
    textAlign: 'center',
    color: PAPER_TEXT.muted,
  },
  labelOn: { fontFamily: 'Nunito_800ExtraBold', color: ORANGE_INK },
});
