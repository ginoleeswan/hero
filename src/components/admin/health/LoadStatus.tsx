// The header's one-line answer to "is this page finished?", and the thin line
// that runs under the header while it is not.
import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { notifyManager, useQueryClient } from '@tanstack/react-query';
import { Text } from '../../ui/Text';
import { COLORS } from '../../../constants/colors';
import { LABEL } from '../../../design/type';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { describeLoad, type LoadStatus as Status } from './describeLoad';

const READY = JSON.stringify({ state: 'ready', text: '' } satisfies Status);

/** Long enough that a request answered at once never flashes a status. */
const SETTLE_MS = 200;

export function useLoadStatus(): Status {
  const cache = useQueryClient().getQueryCache();
  // Compared as text: the cache changes far more often than what we say about it.
  const snapshot = useSyncExternalStore(
    useCallback((onChange) => cache.subscribe(notifyManager.batchCalls(onChange)), [cache]),
    () =>
      JSON.stringify(
        describeLoad(
          cache
            .getAll()
            .filter((q) => q.isActive())
            .map((q) => ({
              key: String(q.queryKey[0]),
              hasData: q.state.data !== undefined,
              fetching: q.state.fetchStatus === 'fetching',
              failed: q.state.status === 'error',
              updatedAt: q.state.dataUpdatedAt,
            })),
        ),
      ),
    () => READY,
  );
  const settled = useDebouncedValue(snapshot, SETTLE_MS);
  return useMemo(() => JSON.parse(settled) as Status, [settled]);
}

export function LoadStatusText({ status, onRetry }: { status: Status; onRetry: () => void }) {
  const busy = status.state === 'loading' || status.state === 'updating';
  const failed = status.state === 'failed';
  return (
    <View style={s.row} accessibilityLiveRegion="polite">
      {busy ? (
        <ActivityIndicator size="small" color={COLORS.orange} style={s.spinner} />
      ) : failed ? (
        <Ionicons name="alert-circle" size={14} color={COLORS.yellow} />
      ) : null}
      <Text style={[s.text, status.state === 'loading' && s.textLoading]} numberOfLines={1}>
        {status.text}
      </Text>
      {failed ? (
        <Pressable onPress={onRetry} hitSlop={12} accessibilityRole="button">
          <Text style={s.retry}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const LINE_ID = 'cc-load-line-kf';
function ensureLineStyles() {
  if (typeof document === 'undefined' || document.getElementById(LINE_ID)) return;
  const el = document.createElement('style');
  el.id = LINE_ID;
  // Reduce Motion: a still, full-width line. Travelling is what it exists to stop.
  el.textContent = `
    @keyframes ccLoadLine { 0% { transform: translateX(-100%); } 100% { transform: translateX(350%); } }
    .cc-load-line { width: 30%; animation: ccLoadLine 1.3s ease-in-out infinite; }
    @media (prefers-reduced-motion: reduce) {
      .cc-load-line { width: 100%; animation: none; opacity: 0.6; }
    }`;
  document.head.appendChild(el);
}

/** Sits on the bottom edge of whatever holds it. Only for a first load: a
 *  background refresh is not worth a moving line. */
export function LoadLine({ active }: { active: boolean }) {
  ensureLineStyles();
  const applyClass = useCallback((node: View | null) => {
    (node as unknown as HTMLElement | null)?.classList.add('cc-load-line');
  }, []);
  if (!active) return null;
  return (
    <View style={s.track} pointerEvents="none">
      <View ref={applyClass} style={s.line} />
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 20, flexShrink: 1 },
  spinner: { transform: [{ scale: 0.75 }] },
  text: { ...LABEL.sm, color: 'rgba(255,255,255,0.62)', flexShrink: 1 },
  textLoading: { color: '#fff' },
  retry: { ...LABEL.sm, color: COLORS.orange },
  track: { position: 'absolute', left: 0, right: 0, bottom: -1, height: 3, overflow: 'hidden' },
  line: { height: 3, backgroundColor: COLORS.orange },
});
