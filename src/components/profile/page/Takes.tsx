// What you have said about the fights, with who you said it about.
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, PAPER_TEXT } from '../../../constants/colors';
import type { ProfilePageModel } from '../../../hooks/useProfilePage';
import type { MyTake } from '../../../lib/db/takes';
import { Face, Ground } from '../../matchmaker/DeckTile';
import { PaperCard } from '../../ui/PaperCard';
import { MAX_TYPE_SCALE_PROSE, Text } from '../../ui/Text';
import { Section } from './Section';

const FACE = 52;

const Take = memo(function Take({
  take,
  onDelete,
}: {
  take: MyTake;
  onDelete: (id: string) => void;
}) {
  const router = useRouter();
  const sides = [
    { id: take.heroAId, name: take.heroAName },
    { id: take.heroBId, name: take.heroBName },
  ];
  const picked = sides.find((s) => s.id === take.pickedId);
  const other = sides.find((s) => s !== picked);
  return (
    <PaperCard style={styles.take}>
      <View style={styles.top}>
        <Pressable
          onPress={() =>
            router.push({
              pathname: '/compare/[hero]/[opponent]',
              params: { hero: take.heroAId, opponent: take.heroBId },
            })
          }
          role="link"
          accessibilityLabel={`${take.heroAName} against ${take.heroBName}`}
          style={({ pressed }) => [styles.fight, pressed && styles.dim]}
        >
          <View style={styles.faces}>
            {sides.map((s, i) => (
              <View
                key={s.id}
                style={[styles.ring, i > 0 && styles.over, s === picked && styles.mine]}
              >
                <View style={styles.face}>
                  <Ground id={s.id} />
                  <Face hero={s} w={FACE} h={FACE} still={false} />
                </View>
              </View>
            ))}
          </View>
          <View style={styles.names}>
            <Text style={styles.name} numberOfLines={1}>
              {picked?.name ?? take.heroAName}
            </Text>
            <Text style={styles.small} numberOfLines={1}>
              {picked ? 'over' : 'against'} {other?.name ?? take.heroBName}
            </Text>
          </View>
        </Pressable>
        <Pressable
          onPress={() => onDelete(take.id)}
          role="button"
          accessibilityLabel="Delete this take"
          hitSlop={8}
          style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
            styles.bin,
            (pressed || hovered) && styles.binOver,
          ]}
        >
          <Ionicons name="trash-outline" size={17} color={PAPER_TEXT.muted} />
        </Pressable>
      </View>
      <Text style={styles.words} maxFontSizeMultiplier={MAX_TYPE_SCALE_PROSE}>
        {take.body}
      </Text>
      {take.agreeCount > 0 ? (
        <Text style={styles.small}>
          {take.agreeCount} {take.agreeCount === 1 ? 'person agrees' : 'people agree'}
        </Text>
      ) : null}
    </PaperCard>
  );
});

export function Takes({ page, wide }: { page: ProfilePageModel; wide: boolean }) {
  const router = useRouter();
  const { battle, takes, removeTake } = page;
  if (takes.length === 0 && !battle?.total) return null;
  const line = battle?.total
    ? `${battle.total} ${battle.total === 1 ? 'fight' : 'fights'} called. The crowd agreed with you ${battle.agreePct}% of the time.`
    : undefined;
  return (
    <Section
      title={takes.length > 0 ? 'Your takes' : 'Your fights'}
      line={line}
      action={{ label: 'Arena', onPress: () => router.push('/versus') }}
    >
      <View style={[styles.list, wide && styles.pairs]}>
        {takes.map((t) => (
          <View key={t.id} style={wide ? styles.half : null}>
            <Take take={t} onDelete={removeTake} />
          </View>
        ))}
      </View>
    </Section>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  pairs: { flexDirection: 'row', flexWrap: 'wrap' },
  half: { flexBasis: '48%', flexGrow: 1 },
  take: { gap: 14 },
  dim: { opacity: 0.75 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  fight: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 },
  faces: { flexDirection: 'row' },
  ring: { padding: 2, borderRadius: 999, backgroundColor: '#fff' },
  over: { marginLeft: -14 },
  mine: { backgroundColor: COLORS.orange, zIndex: 1 },
  face: { width: FACE, height: FACE, borderRadius: 999, overflow: 'hidden' },
  names: { flex: 1, minWidth: 0 },
  name: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 24, color: PAPER_TEXT.primary },
  small: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 18, color: PAPER_TEXT.muted },
  bin: {
    width: 40,
    height: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  binOver: { backgroundColor: 'rgba(41,60,67,0.08)' },
  words: {
    fontFamily: 'FlameSans-Regular',
    fontSize: 18,
    lineHeight: 27,
    color: PAPER_TEXT.primary,
  },
});
