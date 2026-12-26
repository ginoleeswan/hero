// What was announced, and the trailers there were that week. The picture plays it, there and then,
// and the name goes to the page about it.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { COLORS, PAPER_TEXT, SURFACE } from '../../../constants/colors';
import { announcementSubtitle, type AnnouncementGroup, type EventTrailer } from '../../../lib/db/events.dossier'; // prettier-ignore
import { Text } from '../../ui/Text';
import { Rail, Section, type Column } from '../character/parts';

type Hover = { pressed: boolean; hovered?: boolean };

/** Which clip an address is of. */
export const clipOf = (url: string | null): string | null =>
  url?.match(/\/vi(?:_webp)?\/([\w-]{6,})\//)?.[1] ?? null;

/** YouTube answers with a small grey picture for one it does not have, and calls it a picture. */
const NOTHING = 130;

/**
 * A picture out of the film itself, where there is one. Otherwise the still of the clip, the
 * sharpest there is of it at this size, with no black bars.
 */
function Still({
  id,
  big,
  clean,
  spare,
}: {
  id: string;
  big: boolean;
  clean?: string | null;
  spare: string | null;
}) {
  const tries = [
    ...(clean ? [clean.replace(/\/w\d+\//, big ? '/w1280/' : '/w780/')] : []),
    ...(big ? [`https://i.ytimg.com/vi_webp/${id}/maxresdefault.webp`] : []),
    `https://i.ytimg.com/vi_webp/${id}/sddefault.webp`,
    `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    ...(spare ? [spare] : []),
  ];
  const [at, setAt] = useState(0);
  const next = () => setAt((i) => i + 1);
  return at < tries.length ? (
    <Image
      source={{ uri: tries[at] }}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      loading="lazy"
      accessible={false}
      onError={next}
      onLoad={(e) => {
        if (e.source.width > 0 && e.source.width < NOTHING) next();
      }}
    />
  ) : null;
}

/** In the middle of a clip. On a poster it is up out of the way of what the film is called. */
function Play({ big = false, poster = false }: { big?: boolean; poster?: boolean }) {
  return (
    <View style={poster ? styles.corner : styles.middle}>
      <View style={[styles.play, big && styles.playBig]}>
        <Ionicons name="play" size={big ? 28 : 18} color={COLORS.deepNavy} style={styles.nudge} />
      </View>
    </View>
  );
}

function Clip({
  g,
  w,
  big = false,
  clean,
  gone,
  onPlay,
  onOpen,
}: {
  g: AnnouncementGroup;
  w: number;
  /** It has been taken down, and there is only the page about it. */
  gone: boolean;
  clean?: string | null;
  big?: boolean;
  onPlay: (id: string) => void;
  onOpen: (titleId: string) => void;
}) {
  const id = clipOf(g.thumbnailUrl);
  const line = announcementSubtitle(g);
  const more = line === g.channel ? '' : line;
  const plays = id !== null && !gone;
  return (
    <View style={{ width: w }}>
      <Pressable
        role={plays ? 'button' : 'link'}
        aria-label={plays ? `Watch: ${g.titleName}` : g.titleName}
        onPress={() => (plays ? onPlay(id) : onOpen(g.titleId))}
        style={({ hovered, pressed }: Hover) => [
          styles.still,
          { height: Math.round((w * 9) / 16) },
          hovered && styles.over,
          pressed && styles.pressed,
        ]}
      >
        {id ? <Still id={id} big={big} clean={clean} spare={g.posterUrl} /> : null}
        {plays ? <Play big={big} /> : null}
      </Pressable>
      <Pressable
        role="link"
        onPress={() => onOpen(g.titleId)}
        style={({ hovered }: Hover) => [styles.about, hovered && styles.dim]}
      >
        <Text style={[styles.name, big && styles.nameBig]}>{g.titleName}</Text>
        {more ? (
          <Text style={[styles.more, big && styles.moreBig]} numberOfLines={big ? 3 : 2}>
            {more}
          </Text>
        ) : null}
        <Text style={styles.from}>
          {g.clips > 1 ? `${g.channel}, ${g.clips} clips` : g.channel}
        </Text>
      </Pressable>
    </View>
  );
}

export function Announced({
  groups,
  pictures,
  gone,
  c,
  first,
  onPlay,
  onOpen,
}: {
  groups: AnnouncementGroup[];
  /** A picture out of each film there is one for. */
  pictures: ReadonlyMap<string, string>;
  /** The clips that are not there any more. */
  gone: ReadonlySet<string>;
  c: Column;
  first: boolean;
  onPlay: (id: string) => void;
  onOpen: (titleId: string) => void;
}) {
  const { wide, column } = c;
  const [lead, ...rest] = groups;
  if (!lead) return null;
  const gap = wide ? 28 : 14;
  const lost = (g: AnnouncementGroup) => gone.has(clipOf(g.thumbnailUrl) ?? '');
  // Two of them, or four, are all of one size. Otherwise there is one that is bigger, with two
  // beside it that come to the same height.
  const even = wide && (groups.length === 2 || groups.length === 4);
  const beside = wide && !even ? rest.slice(0, 2) : [];
  const after = wide ? (even ? groups : rest.slice(2)) : rest;
  // Four to a row, or three where that leaves less of a gap at the end of the last one.
  const left = (n: number) => (n - (after.length % n)) % n;
  const per = even ? 2 : left(3) < left(4) ? 3 : 4;
  const small = wide ? Math.floor((column - gap * (per - 1)) / per) : 0;
  const lw = wide && beside.length > 0 ? column - gap - Math.round(column * 0.3) : wide ? Math.min(column, 860) : column; // prettier-ignore
  return (
    <Section title="What was announced" c={c} first={first}>
      {even ? null : (
        <View style={[styles.lead, { paddingHorizontal: c.edge, gap }]}>
          <Clip
            g={lead}
            clean={pictures.get(lead.titleId)}
            gone={lost(lead)}
            w={lw}
            big
            onPlay={onPlay}
            onOpen={onOpen}
          />
          {beside.length > 0 ? (
            <View style={styles.beside}>
              {beside.map((g) => (
                <Clip
                  key={g.titleId}
                  g={g}
                  clean={pictures.get(g.titleId)}
                  gone={lost(g)}
                  w={Math.round(column * 0.3)}
                  onPlay={onPlay}
                  onOpen={onOpen}
                />
              ))}
            </View>
          ) : null}
        </View>
      )}
      {after.length > 0 && wide ? (
        <View
          style={[styles.grid, even && styles.top, { paddingHorizontal: c.edge, gap, rowGap: 36 }]}
        >
          {after.map((g) => (
            <Clip
              key={g.titleId}
              g={g}
              clean={pictures.get(g.titleId)}
              gone={lost(g)}
              w={small}
              onPlay={onPlay}
              onOpen={onOpen}
            />
          ))}
        </View>
      ) : null}
      {after.length > 0 && !wide ? (
        <View style={styles.after}>
          <Rail c={c}>
            {after.map((g) => (
              <Clip
                key={g.titleId}
                g={g}
                clean={pictures.get(g.titleId)}
                gone={lost(g)}
                w={248}
                onPlay={onPlay}
                onOpen={onOpen}
              />
            ))}
          </Rail>
        </View>
      ) : null}
    </Section>
  );
}

const POSTER = { wide: 184, narrow: 138 };

export function Trailers({
  trailers,
  c,
  first,
  onPlay,
  onOpen,
}: {
  trailers: EventTrailer[];
  c: Column;
  first: boolean;
  onPlay: (id: string) => void;
  onOpen: (titleId: string) => void;
}) {
  if (trailers.length === 0) return null;
  const few = trailers.length < 3 && trailers.every((t) => t.backdropUrl);
  const w = few ? (c.wide ? 460 : trailers.length > 1 ? 270 : c.column) : c.wide ? POSTER.wide : POSTER.narrow; // prettier-ignore
  return (
    <Section title="Trailers that week" c={c} first={first}>
      <Rail c={c} gap={c.wide ? 22 : 14}>
        {trailers.map((t) => (
          <View key={t.titleId} style={{ width: w }}>
            <Pressable
              role="button"
              aria-label={`Watch: ${t.title}`}
              onPress={() => (t.videoKey ? onPlay(t.videoKey) : onOpen(t.titleId))}
              style={({ hovered, pressed }: Hover) => [
                styles.still,
                { height: Math.round(few ? (w * 9) / 16 : w * 1.5) },
                hovered && styles.over,
                pressed && styles.pressed,
              ]}
            >
              <Image
                source={{
                  uri: few
                    ? t.backdropUrl?.replace(/\/w\d+\//, '/w780/')
                    : t.posterUrl?.replace('/w500/', '/w342/'),
                }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                loading="lazy"
                accessible={false}
              />
              {t.videoKey ? <Play poster={!few} /> : null}
            </Pressable>
            <Pressable
              role="link"
              onPress={() => onOpen(t.titleId)}
              style={({ hovered }: Hover) => [styles.about, hovered && styles.dim]}
            >
              <Text style={styles.name}>{t.title}</Text>
              {t.castCount > 0 ? (
                <Text style={styles.from}>
                  {t.castCount === 1 ? '1 character in it' : `${t.castCount} characters in it`}
                </Text>
              ) : null}
            </Pressable>
          </View>
        ))}
      </Rail>
    </Section>
  );
}

const styles = StyleSheet.create({
  lead: { flexDirection: 'row' },
  beside: { gap: 26 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 36 },
  top: { marginTop: 0 },
  after: { marginTop: 26 },
  still: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: SURFACE.ink,
    transitionProperty: 'transform',
    transitionDuration: '240ms',
  } as object,
  over: { transform: [{ translateY: -4 }] },
  pressed: { transform: [{ scale: 0.985 }] },
  middle: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', right: 10, top: 10 },
  play: {
    width: 44,
    height: 44,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.beige,
  },
  playBig: { width: 68, height: 68 },
  /** The middle of a triangle is not in the middle of it. */
  nudge: { marginLeft: 2 },
  about: { paddingTop: 12, transitionProperty: 'opacity', transitionDuration: '160ms' } as object,
  dim: { opacity: 0.7 },
  name: { fontFamily: 'Flame-Regular', fontSize: 18, lineHeight: 23, color: PAPER_TEXT.primary },
  nameBig: { fontSize: 30, lineHeight: 37 },
  more: {
    marginTop: 3,
    fontFamily: 'FlameSans-Regular',
    fontSize: 15,
    lineHeight: 21,
    color: PAPER_TEXT.primary,
  },
  moreBig: { marginTop: 4, fontSize: 18, lineHeight: 26 },
  from: {
    marginTop: 4,
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: PAPER_TEXT.muted,
  },
});
