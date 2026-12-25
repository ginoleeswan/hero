// The top of an event's page: whoever everybody was looking up while it was on, and then what
// happened.
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { brandForEvent, fitMark } from '../../../constants/eventBrands';
import { INK } from '../../landing/light';
import { Text } from '../../ui/Text';
import type { Column } from '../character/parts';
import { Group, groupHeight } from '../house/Group';
import { standing, type Somebody } from './Lit';

export function Opening({
  slug,
  headline,
  tint,
  year,
  who,
  area,
  c,
  eyebrow,
  onMeet,
  children,
}: {
  slug: string;
  headline: string;
  tint: string;
  /** Which one of them it is, where it is one of them. */
  year?: string;
  who: readonly Somebody[];
  area: { width: number; height: number };
  c: Column;
  eyebrow?: string | null;
  onMeet: (id: string) => void;
  children: ReactNode;
}) {
  const { wide } = c;
  const people = standing(who);
  // On a phone the words are what there is to read, and they start as high up as they can.
  const alone = people.length === 0;
  const tall = alone
    ? wide
      ? 420
      : 330
    : groupHeight(true, wide, area.height) * (wide ? 1 : 0.84);
  const brand = brandForEvent(slug);
  const mark = brand ? fitMark(brand, wide ? (year ? 330 : 460) : year ? 190 : 280, year ? (wide ? 84 : 58) : wide ? 128 : 88) : null; // prettier-ignore
  const name = (id: string) => who.find((p) => p.heroId === id)?.name;
  return (
    <View style={[styles.stage, { paddingBottom: 24 + (wide ? 44 : 30) }]}>
      <Group
        ids={people.map((p) => p.id)}
        tint={tint}
        area={area}
        tall={tall}
        wide={wide}
        nameOf={name}
        onPick={onMeet}
      />
      <View
        style={[
          styles.words,
          {
            paddingHorizontal: c.edge,
            marginTop: alone ? (wide ? -225 : -176) : wide ? -14 : -4,
          },
        ]}
      >
        {eyebrow ? <Text style={styles.now}>{eyebrow}</Text> : null}
        <View
          role="heading"
          aria-level={1}
          aria-label={year ? `${headline} ${year}` : headline}
          style={[styles.lockup, wide && styles.lockupWide]}
        >
          {brand && mark ? (
            <brand.mark width={mark.width} height={mark.height} color={COLORS.beige} />
          ) : (
            <Text style={[styles.year, wide && styles.yearWide]}>{headline}</Text>
          )}
          {year ? <Text style={[styles.year, wide && styles.yearWide]}>{year}</Text> : null}
        </View>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { backgroundColor: INK },
  words: { alignItems: 'center' },
  now: {
    marginBottom: 12,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 21,
    color: COLORS.orange,
  },
  lockup: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  lockupWide: { gap: 28 },
  year: { fontFamily: 'Flame-Regular', fontSize: 46, lineHeight: 57, color: COLORS.beige },
  yearWide: { fontSize: 76, lineHeight: 93 },
});

/** What there is to say about it, under what it is called. */
export const said = StyleSheet.create({
  when: {
    marginTop: 14,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 22,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
  whenWide: { marginTop: 18, fontSize: 18, lineHeight: 26 },
  what: {
    marginTop: 14,
    maxWidth: 440,
    fontFamily: 'FlameSans-Regular',
    fontSize: 18,
    lineHeight: 27,
    color: COLORS.beige,
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
  whatWide: { marginTop: 18, maxWidth: 800, fontSize: 23, lineHeight: 34 },
  go: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 22 },
});
