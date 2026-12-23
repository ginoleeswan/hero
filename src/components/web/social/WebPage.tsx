// Somebody's web: everybody they know, stood round them. Pick one to see the two of them
// together, and go on from there into theirs, for as long as anybody likes.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { COLORS, INK_TEXT, SURFACE } from '../../../constants/colors';
import { useSocialWeb } from '../../../hooks/useSocialWeb';
import { fitLine } from '../../../lib/game/fit';
import {
  knownOf,
  lineOf,
  orbitOf,
  type Room,
  type Row,
  type Side,
} from '../../../lib/character/web';
import { stashFighters } from '../../../lib/compareHandoff';
import { subjectKind, type NeighborKind } from '../../../lib/db/heroes/neighborhood';
import { getSharedTitles } from '../../../lib/db/heroes/sharedTitles';
import { nodeDegree } from '../../character/socialWebFocus';
import { ShareUniverseButton } from '../../character/ShareUniverseButton';
import { SocialWebSearch } from '../../character/SocialWebSearch';
import { UniverseTrail } from '../../character/UniverseTrail';
import { EmptyState } from '../../ui/EmptyState';
import { Text } from '../../ui/Text';
import { SeoHead } from '../SeoHead';
import { TOPBAR_HEIGHT } from '../TopBar';
import { Between } from './Between';
import { LIGHTS, WebStage } from './WebStage';

const HEADER = 58;
const FOOT = 96;
const NONE: never[] = [];
const SIDES: { side: Side; label: string }[] = [
  { side: 'friend', label: 'Friends' },
  { side: 'kin', label: 'Family' },
  { side: 'foe', label: 'Enemies' },
];

export function WebPage({ id }: { id: string }) {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const wide = width >= 700;
  const { subject, drawn, data, isError, refetch, focus, look, trail, travel } = useSocialWeb(id);
  /** Only the ones who are one thing to them, until it is somebody else's. */
  const [chosen, setChosen] = useState<{ of: string; only: Side | null }>({ of: drawn, only: null }); // prettier-ignore
  const only = chosen.of === drawn ? chosen.only : null;

  const from = trail.at(-1)?.id;
  const known = useMemo(() => (data ? knownOf(data, drawn, from) : []), [data, drawn, from]);
  const me = data?.nodes.find((n) => n.id === drawn);
  const room: Room = useMemo(
    () => ({ width, top: TOPBAR_HEIGHT + HEADER + (wide ? 8 : 14), bottom: height - FOOT }),
    [width, height, wide],
  );
  const orbit = useMemo(() => orbitOf(known, room, only), [known, room, only]);
  const sides = SIDES.filter(({ side }) => known.some((k) => k.side === side));
  const other = focus ? known.find((k) => k.node.id === focus) : undefined;
  const facing = other?.side === 'foe';

  const { data: shared } = useQuery({
    queryKey: ['sharedTitles', drawn, focus],
    queryFn: () => getSharedTitles(drawn, focus as string, 3),
    enabled: !!focus,
    staleTime: 30 * 60 * 1000,
  });

  const step = useCallback(
    (by: number) => {
      if (!focus) return;
      const line = lineOf(orbit, focus);
      look(line[(((line.indexOf(focus) + by) % line.length) + line.length) % line.length]);
    },
    [orbit, focus, look],
  );
  useEffect(() => {
    if (!focus) return;
    const onKey = ({ key }: KeyboardEvent) => {
      if (key === 'Escape') look(null);
      if (key === 'ArrowRight') step(1);
      if (key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focus, look, step]);

  const go = (path: string) => router.push(path as Parameters<typeof router.push>[0]);
  const kindOf = (who: string): NeighborKind | null => {
    const side = known.find((k) => k.node.id === who)?.side;
    if (!data || !side) return null;
    if (side !== 'friend') return side === 'foe' ? 'enemy' : 'family';
    return subjectKind(data.edges, drawn, who) === 'teammate' ? 'teammate' : 'ally';
  };

  // The two of them, what there is to say about them, and everybody else in a row under that. A
  // short screen has less to say, and it is their faces that give way last.
  const row: Row = wide
    ? { x: width / 2, y: height - 60, size: 56, gap: 78 }
    : height < 720
      ? { x: width / 2, y: height - 36, size: 40, gap: 56 }
      : { x: width / 2, y: height - 46, size: 44, gap: 58 };
  const left = row.y - row.size * 0.72 - room.top;
  // As much as there ever is to say, or the buttons end up on somebody's face. Their films are
  // only for a tall window.
  const short = left < (wide ? 740 : 540);
  const words = wide ? (short ? 292 : 380) : short ? 272 : 300;
  const size = Math.round(Math.max(60, Math.min(wide ? 200 : width * 0.27, (left - words) / 2.68)));
  const spare = Math.max(0, left - size * 2.68 - words) / 2;
  const pair = { x: width / 2, y: room.top + size * 1.32 + Math.min(44, spare), size };
  // A long name is said without the rest of it before it is cut short.
  const across = width - (wide ? 420 : 236);
  const whose = me ? `${me.name}’s web` : ' ';
  const says = me && fitLine(whose, across, 23) < 17 ? me.name : whose;
  const titled = Math.max(15, Math.floor(fitLine(says, across, 23)));
  const nobody = !!data && known.length === 0;
  const lost = !!data && !me;

  return (
    <View style={styles.screen}>
      <SeoHead
        title={me ? `Who ${me.name} knows | Mythique` : 'Friends and enemies | Mythique'}
        description="Everybody they know, fight and love, on one map."
        path={`/social-web/${id}`}
        noindex
      />
      {(!isError || data) && !lost ? (
        <WebStage
          // Who it is says enough to stand them there before anything has arrived.
          me={me ?? { id: subject, name: '', avatar_url: null, portrait_url: null, image_url: null, image_md_url: null }} // prettier-ignore
          known={known}
          edges={data?.edges ?? NONE}
          orbit={orbit}
          focus={other ? focus : null}
          facing={facing}
          pair={pair}
          row={row}
          width={width}
          height={height}
          onLook={look}
          onStep={step}
          onInto={() => other && travel(other.node.id)}
        />
      ) : null}

      <View style={[styles.header, wide && styles.headerWide]}>
        <Pressable
          role="button"
          accessibilityLabel={other ? 'Back to everybody' : 'Back'}
          onPress={() => {
            if (other) look(null);
            else if (router.canGoBack()) router.back();
            else router.replace(`/character/${drawn}` as Parameters<typeof router.replace>[0]);
          }}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
            styles.back,
            hovered && styles.backOver,
          ]}
        >
          <Ionicons name={other ? 'close' : 'arrow-back'} size={20} color={INK_TEXT.primary} />
        </Pressable>
        <View style={styles.titles}>
          <Text
            role="heading"
            aria-level={1}
            aria-label={whose}
            numberOfLines={1}
            style={[styles.title, { fontSize: titled }]}
          >
            {says}
          </Text>
          <UniverseTrail
            trail={trail}
            current={me?.name ?? ''}
            max={wide ? 3 : 1}
            onJump={(i) => travel(trail[i].id)}
          />
        </View>
        {data && !nobody ? (
          <SocialWebSearch nodes={data.nodes} kindOf={kindOf} onPick={look} />
        ) : null}
        <ShareUniverseButton heroId={subject} name={me?.name ?? ''} compact={!wide} />
      </View>

      {me && data && other ? (
        <Between
          key={other.node.id}
          me={me}
          who={other}
          kind={kindOf(other.node.id)}
          mutual={Math.max(0, nodeDegree(data.edges, other.node.id) - 1)}
          shared={shared ?? null}
          facing={facing}
          top={pair.y + size * 1.36}
          width={width}
          short={short}
          onTravel={() => travel(other.node.id)}
          onFight={() => {
            stashFighters(me, other.node);
            go(`/compare/${me.id}/${other.node.id}`);
          }}
          onMeet={() =>
            go(`/character/${other.node.id}?name=${encodeURIComponent(other.node.name)}`)
          }
          onTitle={(title) => go(`/title/${title}`)}
        />
      ) : null}

      {me && !other && !nobody ? (
        <View pointerEvents="box-none" style={styles.foot}>
          <View role="tablist" style={styles.sides}>
            {sides.length > 1
              ? [{ side: null, label: 'Everyone' }, ...sides].map(({ side, label }) => (
                  <Pressable
                    key={label}
                    role="tab"
                    aria-selected={only === side}
                    onPress={() => setChosen({ of: drawn, only: side })}
                    style={[styles.side, only === side && styles.sideOn]}
                  >
                    {side ? <View style={[styles.dot, { backgroundColor: LIGHTS[side] }]} /> : null}
                    <Text style={[styles.sideText, only === side && styles.sideTextOn]}>
                      {label}
                    </Text>
                  </Pressable>
                ))
              : null}
          </View>
          <Text style={styles.hint}>Drag to spin. Tap a face.</Text>
        </View>
      ) : null}
      {nobody || (isError && !data) ? (
        <View style={styles.middle}>
          {lost ? (
            <EmptyState
              icon="search-outline"
              title="We can’t find them"
              body="Whoever this was, there is no page for them now."
              action={{ label: 'Find somebody', onPress: () => go('/search') }}
            />
          ) : nobody ? (
            <EmptyState
              icon="people-outline"
              title="Nobody we know of yet"
              body={`Nobody has told us who ${me?.name ?? 'they'} knows.`}
              action={{ label: 'Go to their page', onPress: () => go(`/character/${drawn}`) }}
            />
          ) : (
            <EmptyState
              icon="cloud-offline-outline"
              title="Couldn’t load who they know"
              body="Check your connection and try again."
              action={{ label: 'Try again', onPress: () => void refetch() }}
            />
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // As high as there is to see on a phone, which is not as high as the page thinks it is.
  screen: {
    height: '100dvh',
    maxHeight: '100dvh',
    overflow: 'hidden',
    backgroundColor: SURFACE.ink,
  } as object,
  header: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: `calc(${TOPBAR_HEIGHT + 6}px + env(safe-area-inset-top))`,
    zIndex: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  } as object,
  headerWide: { paddingHorizontal: 40, gap: 12 },
  back: {
    width: 44,
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backOver: { backgroundColor: 'rgba(245,235,220,0.12)' },
  titles: { flex: 1, minWidth: 0 },
  title: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 29, color: COLORS.beige },
  foot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 'calc(14px + env(safe-area-inset-bottom))',
    zIndex: 6,
    alignItems: 'center',
    gap: 8,
  } as object,
  sides: { flexDirection: 'row', gap: 5 },
  side: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(245,235,220,0.1)',
  },
  sideOn: { backgroundColor: COLORS.beige },
  sideText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: COLORS.beige },
  sideTextOn: { color: COLORS.deepNavy },
  dot: { width: 9, height: 9, borderRadius: 999 },
  hint: { fontFamily: 'Nunito_700Bold', fontSize: 12, lineHeight: 16, color: INK_TEXT.faint },
  middle: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 60,
    alignItems: 'center',
    paddingHorizontal: 28,
    zIndex: 6,
  },
});
