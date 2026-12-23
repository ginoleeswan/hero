// The question everybody asks about them, with the two of them on a stage to ask it. Whoever
// it is against can be changed, and it is only here if there is a real enemy to stand there.
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { COLORS } from '../../../constants/colors';
import { likeliest } from '../../../lib/character/page';
import { stashFighters } from '../../../lib/compareHandoff';
import type { RelatedHeroCard } from '../../../lib/db/heroes';
import { litPair } from '../../../lib/debate/litPair';
import { LAST, stands } from '../../../lib/debate/stands';
import { CallButton } from '../../landing/CallButton';
import { INK } from '../../landing/light';
import { FACE_TAB, FaceTab } from '../../ui/FaceTab';
import { PAPER_SHEET_RADIUS } from '../../ui/PaperSheet';
import { Text } from '../../ui/Text';
import { LitPair } from '../../versus/LitPair';
import { More, type Column } from './parts';
import type { CharacterPageModel } from './types';

const MOST = 8;

/** Whoever of their enemies can be stood opposite them, best known first. */
export function rivalsOf(
  id: string,
  about: { publisher?: string | null; alignment?: string | null },
  names: string[],
  known: Map<string, RelatedHeroCard>,
): RelatedHeroCard[] {
  if (!stands(id)) return [];
  const enemies = names.flatMap((n) => known.get(n) ?? []);
  const all = likeliest('enemy', about, enemies).filter((h) => h.id !== id && stands(h.id));
  return [...all].sort((a, b) => +LAST.has(a.id) - +LAST.has(b.id)).slice(0, MOST);
}

export function Rivals({
  c,
  rivals,
  id,
  stats,
  router,
}: { c: Column; rivals: RelatedHeroCard[] } & Pick<CharacterPageModel, 'id' | 'stats' | 'router'>) {
  const still = useReducedMotion();
  const [chosen, setChosen] = useState(rivals[0].id);
  const [keen, setKeen] = useState(false);
  const rival = rivals.find((r) => r.id === chosen) ?? rivals[0];
  const width = Math.min(c.width, 1100);
  const height = Math.round(c.wide ? 460 : Math.min(350, c.width * 0.88));
  const pair = useMemo(
    () => litPair(id, rival.id, { width, height, between: 0.24, share: c.wide ? 0.2 : 0.27 }),
    [id, rival.id, width, height, c.wide],
  );
  if (!pair) return null;
  const { name } = stats;
  const tab = FACE_TAB[c.wide ? 'wide' : 'narrow'];
  const go = (path: string) => router.push(path as Parameters<typeof router.push>[0]);
  const fight = () => {
    stashFighters({ id, name, image_url: stats.image.url, portrait_url: stats.image.portraitUrl }, rival); // prettier-ignore
    go(`/compare/${id}/${rival.id}`);
  };

  return (
    <View role="region" aria-label={`Who beats ${name}?`} style={styles.band}>
      <View style={[styles.stage, { width, height }]}>
        <LitPair
          key={rival.id}
          a={id}
          b={rival.id}
          pair={pair}
          width={width}
          height={height}
          lean={keen}
          enter={!still}
        />
      </View>
      <View style={[styles.words, { marginTop: c.wide ? -44 : -30, paddingHorizontal: c.edge }]}>
        <Text
          role="heading"
          aria-level={2}
          aria-live="polite"
          style={[styles.ask, c.wide && styles.askWide]}
        >
          {`${name.replace(/ /g, '\u00a0')} or ${rival.name.replace(/ /g, '\u00a0')}?`}
        </Text>
        <View onPointerEnter={() => setKeen(true)} onPointerLeave={() => setKeen(false)}>
          <CallButton label="Pick a side" onPress={fight} />
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        role="tablist"
        style={styles.tabs}
        contentContainerStyle={[styles.tabsIn, { paddingHorizontal: c.edge }]}
      >
        {rivals.length > 1
          ? rivals.map((r) => (
              <FaceTab
                key={r.id}
                hero={r}
                w={tab}
                on={r.id === rival.id}
                dark
                label={`${name} or ${r.name}?`}
                onPick={() => setChosen(r.id)}
              />
            ))
          : null}
      </ScrollView>
      <View style={styles.other}>
        <More
          dark
          label="Pick somebody else"
          onPress={() => go(`/compare/${id}/pick?name=${encodeURIComponent(name)}`)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: INK,
    paddingTop: 36,
    paddingBottom: 40 + PAPER_SHEET_RADIUS,
    overflow: 'hidden',
  },
  /** They go on below it, and it is only their ears that are allowed out of the top. */
  stage: { alignSelf: 'center', clipPath: 'inset(-60px -200px 2px -200px)' } as object,
  words: { alignItems: 'center', gap: 18 },
  ask: {
    fontFamily: 'Flame-Regular',
    fontSize: 30,
    lineHeight: 38,
    color: COLORS.beige,
    textAlign: 'center',
    textWrap: 'balance',
  } as object,
  askWide: { fontSize: 46, lineHeight: 57 },
  tabs: { flexGrow: 0, marginTop: 30 },
  tabsIn: { gap: 10, marginHorizontal: 'auto' } as object,
  other: { flexDirection: 'row', justifyContent: 'center', marginTop: 12 },
});
