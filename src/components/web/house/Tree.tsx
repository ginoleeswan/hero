// All of a house on the one tree. Nobody has to be pressed for any of it to be read: pressing
// somebody lights up whoever they come from and whoever comes from them, and says who they are.
import { useCallback, useEffect, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import type { HouseFamily, HousePerson } from '../../../hooks/useHouseTree';
import { houseTreeOf } from '../../../lib/family/houseTree';
import type { Seat, Strand } from '../../../lib/family/tree';
import { PAPER_TEXT } from '../../../constants/colors';
import { Text } from '../../ui/Text';
import { Key, LEAVES, Person, Vine } from '../character/FamilyTree';
import type { Column } from '../character/parts';

/** Whose tree it is, where it is somebody's. This one is not. */
const NOBODY = {
  id: '',
  name: '',
  avatar_url: null,
  portrait_url: null,
  shape: 'neutral' as const,
};

/** The most lines there are of what somebody is to somebody. It ends in the word that says. */
const SAID = 4;
/** How many lines these words are, at so much a letter, broken only between them. */
const linesOf = (words: string, letter: number, room: number, most: number) => {
  if (!words) return 0;
  const fits = Math.max(1, Math.floor(room / letter));
  let lines = 1;
  let on = 0;
  for (const { length } of words.split(' ')) {
    if (on && on + 1 + length > fits) [lines, on] = [lines + 1, length];
    else on += (on ? 1 : 0) + length;
  }
  return Math.min(most, lines);
};

export function Tree({
  family: { people, ties, families, alone, many },
  c,
  picked,
  onPick,
  lit,
  asking = null,
}: {
  family: HouseFamily;
  c: Column;
  picked: string | null;
  onPick: (id: string | null) => void;
  /** Everybody between two of them, if that is what is being shown. */
  lit?: ReadonlySet<string> | null;
  /** Whoever is waiting for somebody else to be pressed. */
  asking?: string | null;
}) {
  const { wide, column } = c;
  const across = wide ? (many ? 9 : 7) : many && column >= 330 ? 4 : 3;
  const [big, small] = wide ? (many ? [92, 68] : [116, 92]) : across === 4 ? [62, 44] : [86, 66];
  /** Four to a row there is no room to say which calendar it is, and it is the same for all. */
  const brief = useCallback((p: HousePerson) => across === 4 && p.crowned ? { ...p, role: p.role.replace(/ [A-Z]+$/, '') } : p, [across]); // prettier-ignore
  const trees = useMemo(() => {
    const sizeOf = (id: string) => (people.get(id)!.drawn ? big : small);
    const under = (id: string, room: number) => {
      const { name, role, crowned, status } = brief(people.get(id)!);
      return linesOf(status ? `${name} †` : name, 7.6, room, 2) * 18 + linesOf(crowned ? `${role}cr` : role, 6.5, room, SAID) * 16; // prettier-ignore
    };
    return families.map((family) => {
      const tree = houseTreeOf(family, ties, { width: column, across, sizeOf, under, lane: wide ? 13 : 9, heading: 0 }); // prettier-ignore
      const seats: Seat[] = tree.seats.map((s) => ({ ...s, member: brief(people.get(s.id)!) }));
      const strands: Strand[] = tree.strands.map(({ key, kind, path }) => ({ key, kind, path }));
      return { height: tree.height, seats, strands, joins: tree.strands };
    });
  }, [people, ties, families, column, across, big, small, wide, brief]);

  useEffect(() => {
    if (!picked && !lit && !asking) return;
    const away = (e: KeyboardEvent) => e.key === 'Escape' && onPick(null);
    window.addEventListener('keydown', away);
    return () => window.removeEventListener('keydown', away);
  }, [picked, lit, asking, onPick]);

  const person = (s: Pick<Seat, 'member' | 'w' | 'room'>, looks: 'left' | 'right') => (
    <Person
      seat={s}
      who={NOBODY}
      looks={looks}
      crowned={people.get(s.member!.id)!.crowned}
      lines={SAID}
      onPress={(to) => onPick(to.id === picked ? null : to.id)}
    />
  );
  const joins = trees.flatMap((t) => t.joins);
  const near = new Set(
    lit ?? (picked ? [picked, ...joins.filter((s) => s.of.includes(picked)).flatMap((s) => s.of)] : []), // prettier-ignore
  );
  const strong = new Set(
    joins
      .filter((s) =>
        lit
          ? s.of.filter((id) => lit.has(id)).length > 1 && (!s.to || lit.has(s.to))
          : picked && s.of.includes(picked),
      ) // prettier-ignore
      .map((s) => s.key),
  );
  const faint = (id: string) => (near.size > 0 && !near.has(id) ? 0.3 : 1);
  return (
    <div onClick={(e) => (e.target as Element).closest('button') || onPick(null)}>
      <style>{LEAVES}</style>
      {trees.map(({ height, seats, strands }, i) => (
        <div
          key={i}
          style={{ position: 'relative', width: column, height, margin: `${i ? 44 : 0}px auto 0` }}
        >
          <div style={{ position: 'absolute', inset: 0 }}>
            <Vine
              tree={{ seats, strands, height }}
              width={column}
              wide={wide}
              lit={strong}
              thick={0}
              calm
            />
          </div>
          {seats.map((s) => (
            <div
              key={s.member!.id}
              id={`kin-${s.member!.id}`}
              style={{
                position: 'absolute',
                left: s.x - s.w / 2,
                top: s.y - s.w / 2,
                transition: 'opacity 220ms ease, transform 220ms ease',
                opacity: faint(s.member!.id),
                transform: s.member!.id === asking ? 'scale(1.12)' : undefined,
                // Up, and not down onto whatever is under their name.
                transformOrigin: `${s.w / 2}px ${s.w + 56}px`,
              }}
            >
              {person(s, s.x > column / 2 ? 'left' : 'right')}
            </div>
          ))}
        </div>
      ))}
      {alone.length > 0 ? (
        <div style={{ marginTop: 44 }}>
          <Text role="heading" aria-level={3} style={styles.also}>
            Also of the house
          </Text>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              rowGap: 16,
              marginTop: 20,
            }}
          >
            {alone.map((id) => {
              const w = people.get(id)!.drawn ? big : small;
              const room = column / across;
              return (
                <div
                  key={id}
                  id={`kin-${id}`}
                  style={{
                    width: room,
                    height: w + 48,
                    display: 'flex',
                    justifyContent: 'center',
                    opacity: faint(id),
                    transition: 'opacity 220ms ease',
                  }}
                >
                  {person({ member: people.get(id)!, w, room: room - 10 }, 'right')}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
      <div style={{ marginTop: 32 }}>
        <Key
          members={[...people.values()]}
          strands={trees.flatMap((t) => t.strands)}
          crowned={[...people.values()].some((p) => p.crowned)}
        />
      </div>
    </div>
  );
}

const styles = StyleSheet.create({
  also: {
    display: 'block',
    fontFamily: 'Nunito_700Bold',
    fontSize: 13.5,
    lineHeight: 20,
    color: PAPER_TEXT.muted,
    textAlign: 'center',
  } as object,
});
