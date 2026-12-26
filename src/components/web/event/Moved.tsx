// Whoever everybody was looking up while it was on, and the fights there could be between them.
// It is never said that the event is why: only that it was that week, and by how much.
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { PAPER_TEXT } from '../../../constants/colors';
import { groundOf } from '../../../lib/profile/star';
import type { EventRevealed, EventSurge } from '../../../lib/db/events.dossier';
import { fightsOf } from '../../../lib/events/leads';
import { litPair } from '../../../lib/debate/litPair';
import { timesOf } from '../../../lib/events/words';
import { Framed } from '../../landing/Framed';
import { Text } from '../../ui/Text';
import { FightCard } from '../../versus/FightCard';
import { Rail, Section, type Column } from '../character/parts';
import { Window } from '../house/Window';
import { stood } from './standing';

/** For the tops of their heads. */
const OVER = 30;
const CARD = { wide: { w: 210, h: 250 }, narrow: { w: 156, h: 190 } };

export function LookedUp({
  surges,
  c,
  first,
  onMeet,
}: {
  surges: EventSurge[];
  c: Column;
  first: boolean;
  onMeet: (id: string) => void;
}) {
  if (surges.length === 0) return null;
  const { w, h } = c.wide ? CARD.wide : CARD.narrow;
  return (
    <Section title="Who everybody looked up" c={c} first={first}>
      <Rail c={c} gap={c.wide ? 24 : 14}>
        {surges.map((p) => (
          <Pressable
            key={p.heroId}
            role="link"
            aria-label={p.spike ? `${p.name}, ${timesOf(p.spike)} more than usual` : p.name}
            onPress={() => onMeet(p.heroId)}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
              { width: w },
              styles.card,
              hovered && styles.over,
              pressed && styles.pressed,
            ]}
          >
            {stood(p.heroId) ? (
              <Window
                people={[{ id: p.heroId, name: p.name }]}
                tint={groundOf(p.heroId)}
                w={w}
                h={h}
                over={OVER}
              />
            ) : (
              <View style={{ paddingTop: OVER }}>
                <Framed who={{ id: p.heroId, name: p.name, art: p.portraitUrl }} w={w} h={h} />
              </View>
            )}
            <Text style={styles.name} numberOfLines={2}>
              {p.name}
            </Text>
            {p.spike ? (
              <Text style={styles.times}>
                {timesOf(p.spike)}
                <Text style={styles.small}> more than usual</Text>
              </Text>
            ) : null}
            {p.causeLabel ? <Text style={styles.small}>{`after ${p.causeLabel}`}</Text> : null}
          </Pressable>
        ))}
      </Rail>
    </Section>
  );
}

export function Fights({
  revealed,
  surges,
  c,
  first,
  onFight,
}: {
  revealed: EventRevealed[];
  surges: EventSurge[];
  c: Column;
  first: boolean;
  onFight: (a: string, b: string) => void;
}) {
  const fights = useMemo(() => {
    const who =
      revealed.length > 1
        ? revealed.map((p) => ({ id: p.heroId, name: p.name, portrait_url: p.portraitUrl, fame: p.fameScore ?? 0 })) // prettier-ignore
        : surges.map((p) => ({ id: p.heroId, name: p.name, portrait_url: p.portraitUrl, fame: p.pageviewsWeek ?? 0 })); // prettier-ignore
    return fightsOf(
      who.filter((p) => stood(p.id)),
      (a, b) => litPair(a.id, b.id, { width: 340, height: 258, sill: 58 }) !== null,
    );
  }, [revealed, surges]);
  // One on its own is as likely as not Doctor Doom and a little girl from Hawaii.
  if (fights.length < 3) return null;
  const gap = c.wide ? 28 : 14;
  const w = c.wide ? (c.column - gap * 2) / 3 : Math.min(320, c.column * 0.86);
  return (
    <Section title="Who would win?" c={c} first={first}>
      <Rail c={c} gap={gap}>
        {fights.map(([a, b]) => (
          <FightCard
            key={`${a.id} ${b.id}`}
            a={a}
            b={b}
            width={w}
            onOpen={() => onFight(a.id, b.id)}
          />
        ))}
      </Rail>
    </Section>
  );
}

const styles = StyleSheet.create({
  card: { transitionProperty: 'transform', transitionDuration: '260ms' } as object,
  over: { transform: [{ translateY: -4 }] },
  pressed: { transform: [{ scale: 0.98 }] },
  name: {
    marginTop: 12,
    fontFamily: 'Flame-Regular',
    fontSize: 18,
    lineHeight: 23,
    color: PAPER_TEXT.primary,
  },
  times: {
    marginTop: 3,
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 15,
    lineHeight: 21,
    color: PAPER_TEXT.primary,
  },
  small: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 18, color: PAPER_TEXT.muted },
});
