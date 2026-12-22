// ComicVine review queue (issue #93) — resolves heroes the collision gate
// flagged `needs_review` (an exact-name match whose publisher disagreed, or
// ambiguous same-name candidates). Each hero shows LIVE cv-search candidates
// (name · publisher · appearances) to accept inline, a manual-id escape hatch,
// and "Not on ComicVine". Accepting re-queues the hero so the drain re-enriches
// by the right id, overwriting the collision's bad data. Renders nothing when
// the queue is clear.
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { View, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { Text, TextInput } from '../../../ui/Text';
import { Ionicons } from '@expo/vector-icons';
import { ACCENT_INK, COLORS } from '../../../../constants/colors';
import { CC } from '../format';
import { Panel } from '../Panel';
import { InfoTip } from '../InfoTip';
import { HeroThumb, LoadFailed, LoadMore } from '../ui';
import { SkRows } from '../skeletons';
import {
  listComicvineNeedsReview,
  countComicvineNeedsReview,
  acceptComicvineMatch,
  markComicvineUnmatched,
  type ComicvineReviewHero,
} from '../../../../lib/db/comicvineReview';
import { searchComicvineCharacters, existingComicvineIds } from '../../../../lib/db/cvIngest';

type Flash = (msg: string, tone?: 'info' | 'success' | 'error' | 'pending') => void;

const PAGE = 25;

// Same publisher-normalisation intent as the server gate — just enough to
// highlight the candidate that agrees with the hero's publisher (the likely fix).
function samePublisher(a: string | null, b: string | null): boolean {
  if (!a || !b) return false;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
  const x = norm(a);
  const y = norm(b);
  return x === y || x.includes(y) || y.includes(x);
}

/** ComicVine characters by this name, and which are already on another hero. */
async function fetchCandidates(name: string) {
  const list = await searchComicvineCharacters(name);
  const linked = await existingComicvineIds(list.map((c) => c.id));
  return { list, linked: [...linked] };
}

export function ComicvineReview({ flash, onChanged }: { flash: Flash; onChanged: () => void }) {
  const qc = useQueryClient();
  const [limit, setLimit] = useState(PAGE);
  const [busy, setBusy] = useState<string | null>(null);
  const listKey = ['comicvineReview', limit];
  const listQ = useQuery({
    queryKey: listKey,
    queryFn: () => listComicvineNeedsReview(limit),
    staleTime: 30_000,
    placeholderData: (prev) => prev, // keep the list up while "load more" fetches
  });
  const countQ = useQuery({
    queryKey: ['comicvineReviewCount'],
    queryFn: countComicvineNeedsReview,
    staleTime: 30_000,
  });
  const heroes = listQ.data ?? [];
  const total = Math.max(countQ.data ?? 0, heroes.length);

  const removeHero = (id: string) =>
    qc.setQueryData<ComicvineReviewHero[]>(listKey, (hs) => hs?.filter((h) => h.id !== id));

  const accept = async (hero: ComicvineReviewHero, cvId: string) => {
    setBusy(`accept-${hero.id}`);
    try {
      await acceptComicvineMatch(hero.id, cvId);
      flash(`${hero.name} → CV ${cvId}; re-queued for enrichment.`, 'success');
      removeHero(hero.id);
      onChanged();
    } catch (e) {
      flash(`Accept failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const markUnmatched = async (hero: ComicvineReviewHero) => {
    setBusy(`unmatched-${hero.id}`);
    try {
      await markComicvineUnmatched(hero.id);
      flash(`${hero.name} marked "not on ComicVine".`, 'success');
      removeHero(hero.id);
      onChanged();
    } catch (e) {
      flash(`Failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  if (!listQ.data) {
    return (
      <Panel title="ComicVine review" hint="Characters matched to the wrong ComicVine page">
        {listQ.isLoading ? (
          <SkRows n={5} />
        ) : (
          <LoadFailed inPanel what="the collisions" onRetry={() => void listQ.refetch()} />
        )}
      </Panel>
    );
  }

  return (
    <Panel
      title="ComicVine review"
      hint={total > 0 ? `${total.toLocaleString()} to review` : 'Collision suspects land here'}
      action={
        <InfoTip text="Heroes whose ComicVine name-match was rejected because its publisher disagreed (or several same-name characters were ambiguous) — the cross-franchise collision guard. Pick the right ComicVine character to re-enrich from, paste an id manually, or mark it as not on ComicVine. Accepting re-queues the hero so the enrichment drain overwrites the bad data with the correct character." />
      }
    >
      {heroes.length === 0 ? (
        // A bare one-liner left the page looking unfinished — say what this
        // queue is for so the emptiness reads as a good sign, not a dead end.
        <View style={styles.allClear}>
          <Ionicons name="shield-checkmark-outline" size={22} color={COLORS.green} />
          <Text style={styles.allClearTitle}>All clear — no collisions waiting on you.</Text>
          <Text style={styles.allClearSub}>
            When an enrichment’s name-match hits a publisher conflict or several same-name
            characters, the hero lands here for a human call. Empty means every match resolved
            cleanly.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {heroes.map((hero) => (
            <CollisionRow
              key={hero.id}
              hero={hero}
              busy={busy}
              onAccept={(cvId) => void accept(hero, cvId)}
              onUnmatched={() => void markUnmatched(hero)}
              onInvalid={() => flash('Enter a numeric ComicVine id', 'error')}
            />
          ))}
          {heroes.length < total ? (
            <LoadMore
              onPress={() => setLimit((l) => l + PAGE)}
              loading={listQ.isPlaceholderData}
              label={`Load more · ${(total - heroes.length).toLocaleString()} left`}
            />
          ) : null}
        </View>
      )}
    </Panel>
  );
}

// One hero and its live candidates. Each row looks its own candidates up, so
// deciding on one hero can't disturb the search still running for another.
function CollisionRow({
  hero,
  busy,
  onAccept,
  onUnmatched,
  onInvalid,
}: {
  hero: ComicvineReviewHero;
  busy: string | null;
  onAccept: (cvId: string) => void;
  onUnmatched: () => void;
  onInvalid: () => void;
}) {
  const [manual, setManual] = useState('');
  // ComicVine allows about 200 calls an hour: one look-up per name, kept, and
  // never repeated just because the window regained focus.
  const candsQ = useQuery({
    queryKey: ['cvCandidates', hero.name],
    queryFn: () => fetchCandidates(hero.name),
    staleTime: 60 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const candidates = candsQ.data?.list;
  const linked = candsQ.data?.linked ?? [];
  const busyThis = busy === `accept-${hero.id}` || busy === `unmatched-${hero.id}`;

  return (
    <View style={styles.heroRow}>
      <View style={styles.who}>
        <HeroThumb uri={hero.imageUrl} width={30} height={40} radius={6} />
        <View style={styles.meta}>
          <Text style={styles.name} numberOfLines={1}>
            {hero.name}
          </Text>
          <Text style={styles.pub} numberOfLines={1}>
            currently: {hero.publisher ?? 'no publisher'}
          </Text>
        </View>
      </View>

      {candsQ.isLoading ? (
        <SkRows n={2} />
      ) : !candidates ? (
        <Pressable onPress={() => void candsQ.refetch()} hitSlop={8} accessibilityRole="button">
          <Text style={styles.noneFound}>
            ComicVine didn’t answer. <Text style={styles.retry}>Try again</Text>
          </Text>
        </Pressable>
      ) : candidates.length === 0 ? (
        <Text style={styles.noneFound}>No ComicVine characters by this name.</Text>
      ) : (
        <View style={styles.candidates}>
          {candidates.map((c) => {
            const isLinked = linked.includes(c.id);
            const agrees = samePublisher(hero.publisher, c.publisher);
            return (
              <Pressable
                key={c.id}
                onPress={() => onAccept(c.id)}
                disabled={!!busy || isLinked}
                style={[
                  styles.cand,
                  agrees && styles.candAgrees,
                  (!!busy || isLinked) && styles.dim,
                ]}
                accessibilityLabel={`Accept ${c.name} (CV ${c.id}) for ${hero.name}`}
              >
                <HeroThumb uri={c.image} width={28} height={38} radius={5} />
                <View style={styles.candText}>
                  <Text style={styles.candName} numberOfLines={1}>
                    {c.name}
                    {agrees ? <Text style={styles.matchTag}>{'  · match'}</Text> : null}
                  </Text>
                  <Text style={styles.candSub} numberOfLines={1}>
                    {c.publisher ?? '—'}
                    {c.appearances != null ? ` · ${c.appearances.toLocaleString()} apps` : ''}
                    {isLinked ? ' · already linked' : ` · CV ${c.id}`}
                  </Text>
                  {c.deck ? (
                    <Text style={styles.candDeck} numberOfLines={2}>
                      {c.deck}
                    </Text>
                  ) : null}
                </View>
                <Ionicons
                  name={isLinked ? 'lock-closed-outline' : 'checkmark-circle-outline'}
                  size={18}
                  color={isLinked ? COLORS.grey : COLORS.orange}
                />
              </Pressable>
            );
          })}
        </View>
      )}

      <View style={styles.actions}>
        <Pressable
          onPress={onUnmatched}
          disabled={!!busy}
          style={[styles.noneBtn, !!busy && styles.dim]}
        >
          {busy === `unmatched-${hero.id}` ? (
            <ActivityIndicator size="small" color={CC.muted} />
          ) : (
            <Ionicons name="close-circle-outline" size={14} color={CC.muted} />
          )}
          <Text style={styles.noneText}>Not on ComicVine</Text>
        </Pressable>
        <View style={styles.manualBox}>
          <TextInput
            value={manual}
            onChangeText={setManual}
            accessibilityLabel={`ComicVine id for ${hero.name}`}
            placeholder="CV id…"
            placeholderTextColor={CC.muted}
            keyboardType="number-pad"
            style={[styles.manualInput, { outlineStyle: 'none' }] as object}
          />
          <Pressable
            onPress={() => {
              const id = manual.trim();
              if (/^\d+$/.test(id)) onAccept(id);
              else onInvalid();
            }}
            disabled={busyThis || !manual.trim()}
            style={[styles.manualSet, (busyThis || !manual.trim()) && styles.dim]}
          >
            <Text style={styles.manualSetText}>Set</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  allClear: { alignItems: 'flex-start', gap: 6, paddingVertical: 6 },
  allClearTitle: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, color: COLORS.black },
  allClearSub: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    color: CC.muted,
    lineHeight: 17,
    maxWidth: 520,
  },
  retry: { fontFamily: 'Nunito_700Bold', color: ACCENT_INK.orange },
  list: { gap: 4 },
  dim: { opacity: 0.4 },
  heroRow: {
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(41,60,67,0.06)',
  },
  who: { flexDirection: 'row', alignItems: 'center', gap: 9, minWidth: 0 },
  meta: { flex: 1, minWidth: 0 },
  name: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, color: COLORS.black },
  pub: { fontFamily: 'Nunito_400Regular', fontSize: 11.5, color: CC.muted },
  noneFound: { fontFamily: 'Nunito_400Regular', fontSize: 12, color: CC.muted },
  candidates: { gap: 5 },
  cand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(41,60,67,0.05)',
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  candAgrees: { borderColor: COLORS.green, backgroundColor: 'rgba(74,153,110,0.08)' },
  candText: { flex: 1, minWidth: 0, gap: 1 },
  candName: { fontFamily: 'Nunito_700Bold', fontSize: 12.5, color: COLORS.navy },
  matchTag: { fontFamily: 'Nunito_700Bold', fontSize: 11, color: ACCENT_INK.green },
  candSub: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 11,
    color: CC.muted,
    fontVariant: ['tabular-nums'],
  },
  candDeck: { fontFamily: 'Nunito_400Regular', fontSize: 11, color: CC.muted, lineHeight: 14 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3, flexWrap: 'wrap' },
  noneBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5 },
  noneText: { fontFamily: 'Nunito_700Bold', fontSize: 11.5, color: CC.muted },
  manualBox: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 1,
    flex: 1,
    justifyContent: 'flex-end',
  },
  manualInput: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 12,
    color: COLORS.navy,
    width: 90,
    backgroundColor: '#f6f0e6',
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  manualSet: {
    backgroundColor: COLORS.navy,
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manualSetText: { fontFamily: 'Nunito_700Bold', fontSize: 11.5, color: '#fff' },
});
