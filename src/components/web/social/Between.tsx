// What there is between the two of them: whose side they are on, what somebody wrote about
// them, what they are both in, and where to go from here.
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import type { Known } from '../../../lib/character/web';
import type { NeighborNode } from '../../../lib/db/heroes/neighborhood';
import { sharedTitlesCaption, type SharedTitles } from '../../../lib/db/heroes/sharedTitles';
import { FLAME_LINE, fitLine } from '../../../lib/game/fit';
import { describeRelationship } from '../../../lib/graph/relationshipReason';
import { CallButton } from '../../landing/CallButton';
import { Text } from '../../ui/Text';
import { More } from '../character/parts';

export function Between({
  me,
  who: { node, side, word, note },
  kind,
  mutual,
  shared,
  facing,
  top,
  width,
  short,
  onTravel,
  onFight,
  onMeet,
  onTitle,
}: {
  me: NeighborNode;
  who: Known;
  kind: 'family' | 'enemy' | 'ally' | 'teammate' | null;
  /** How many of the same people they both know. */
  mutual: number;
  shared: SharedTitles | null;
  facing: boolean;
  top: number;
  width: number;
  /** Not much of a screen, so only what matters. */
  short: boolean;
  onTravel: () => void;
  onFight: () => void;
  onMeet: () => void;
  onTitle: (id: string) => void;
}) {
  const wide = width >= 700;
  const edge = wide ? 48 : 20;
  const most = wide ? 46 : 38;
  const both = facing ? `${me.name} or ${node.name}?` : `${me.name} and ${node.name}`;
  const size = Math.floor(fitLine(both, Math.min(900, width - edge * 2), most));
  // Nobody has written about most pairs, and then it is only what the records are sure of.
  const said =
    note ?? describeRelationship(kind, me.name, me.teams, node.teams, mutual, word).summary;
  const seen = shared ? sharedTitlesCaption(shared) : null;
  return (
    <View
      role="region"
      aria-label={both}
      pointerEvents="box-none"
      style={[styles.all, { top, paddingHorizontal: edge }]}
    >
      <Text style={styles.word}>
        {word ?? (side === 'foe' ? 'Enemies' : kind === 'teammate' ? 'Teammates' : 'Friends')}
      </Text>
      <Text
        role="heading"
        aria-level={2}
        aria-live="polite"
        numberOfLines={1}
        style={[styles.both, { fontSize: size, lineHeight: Math.ceil(size * FLAME_LINE) }]}
      >
        {both}
      </Text>
      {said ? <Text style={[styles.note, wide && styles.noteWide]}>{said}</Text> : null}
      {shared && seen && wide && !short && shared.titles.length > 1 ? (
        <View style={styles.films}>
          {shared.titles.map((t) => (
            <Pressable
              key={t.id}
              role="link"
              accessibilityLabel={t.year ? `${t.title}, ${t.year}` : t.title}
              onPress={() => onTitle(t.id)}
              style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
                styles.film,
                hovered && styles.filmOver,
              ]}
            >
              <Image
                source={{ uri: t.poster_url ?? undefined }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />
            </Pressable>
          ))}
        </View>
      ) : null}
      {seen && !(short && !wide) ? <Text style={styles.seen}>{seen}</Text> : null}
      <View style={styles.buttons}>
        <CallButton
          role="button"
          label={`Into ${node.name}’s web`}
          tight={!wide}
          onPress={onTravel}
        />
        <CallButton
          label={facing ? 'Pick a side' : 'Who’d win?'}
          quiet
          tight={!wide}
          onPress={onFight}
        />
        {wide ? <CallButton label={`Meet ${node.name}`} quiet onPress={onMeet} /> : null}
      </View>
      {wide ? null : (
        <View>
          <More dark label={`Meet ${node.name}`} onPress={onMeet} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  all: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 6 },
  word: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, lineHeight: 18, color: COLORS.orange },
  both: { fontFamily: 'Flame-Regular', color: COLORS.beige, textAlign: 'center' },
  note: {
    marginTop: 8,
    maxWidth: 600,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 23,
    color: INK_TEXT.primary,
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
  noteWide: { fontSize: 18, lineHeight: 28 },
  seen: {
    marginTop: 8,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
  films: { flexDirection: 'row', gap: 8, marginTop: 14 },
  film: {
    width: 48,
    height: 72,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: COLORS.navy,
    transition: 'transform 200ms ease',
  } as object,
  filmOver: { transform: [{ scale: 1.08 }] },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 18 }, // prettier-ignore
});
