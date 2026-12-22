// The sticker album. Every day so far has a place in it: a sealed packet, still
// wearing its own five stickers, until it is opened, then the hero who was
// inside. Shared by app/album.tsx and app/album.web.tsx.
import { memo, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { COLORS, INK_TEXT, SURFACE } from '../../constants/colors';
import { useStickerAlbum, type AlbumDay } from '../../hooks/useStickerAlbum';
import { PACKET_ASPECT } from '../../lib/game/packetLayout';
import { heroStickerUrl } from '../../lib/game/packets';
import type { Finish } from '../../lib/game/packetRules';
import { Text } from '../ui/Text';
import { MiniPacket } from './packet/MiniPacket';
import { Sheen } from './packet/Sheen';
import { BALANCED } from './packet/Rise';

const isWeb = Platform.OS === 'web';
/** Months shown before "Older packets". */
const FIRST_MONTHS = 2;

const percent = (n: number) => `${n * 100}%` as const;
const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayLabel = (date: string) => DAY.format(new Date(`${date}T00:00:00Z`));

const FINISH_NAME: Record<Finish, string | null> = { gold: 'Gold', foil: 'Foil', plain: null };

const Day = memo(function Day({
  day,
  across,
  onOpen,
}: {
  day: AlbumDay;
  /** How wide it is, in points. */
  across: number;
  onOpen: (day: AlbumDay) => void;
}) {
  const { hero, entry, today, number } = day;
  const [over, setOver] = useState(false);
  const tilt = ((number * 37) % 9) - 4;
  const when = today ? 'Today' : dayLabel(day.date);
  const label = !entry
    ? `${when}, sealed packet. Open it`
    : entry.finish
      ? `${hero.name}, ${when}`
      : `${hero.name}, ${when}, got away`;
  const extra = entry ? (entry.finish ? FINISH_NAME[entry.finish] : 'Got away') : null;
  return (
    <Pressable
      onPress={() => onOpen(day)}
      onHoverIn={() => setOver(true)}
      onHoverOut={() => setOver(false)}
      role="link"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.day, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.item,
          isWeb && styles.itemWeb,
          {
            transform: [
              { rotate: `${over ? -tilt : entry ? tilt : tilt * 0.4}deg` },
              { scale: over ? 1.06 : 1 },
            ],
          },
        ]}
      >
        {!entry ? (
          <MiniPacket hero={hero} height={across / PACKET_ASPECT} style={styles.fill} />
        ) : entry.finish ? (
          <>
            <Image
              source={{ uri: heroStickerUrl(hero.id, across) }}
              style={styles.fill}
              contentFit="contain"
              transition={200}
            />
            <Sheen id={hero.id} finish={entry.finish} points={across} />
          </>
        ) : (
          <Image
            source={{ uri: heroStickerUrl(hero.id, across) }}
            style={[styles.fill, styles.away]}
            tintColor={COLORS.beige}
            contentFit="contain"
          />
        )}
      </View>
      <Text style={[styles.name, today && !entry && styles.nameToday]} numberOfLines={2}>
        {entry ? hero.name : when}
      </Text>
      <Text style={styles.extra} numberOfLines={1}>
        {entry ? (extra ? `${extra}, ${when}` : when) : ' '}
      </Text>
    </Pressable>
  );
});

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.figure}>
      <Text style={styles.figureValue}>{value}</Text>
      <Text style={styles.figureLabel}>{label}</Text>
    </View>
  );
}

export function StickerAlbum() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { months, failed, retry, stickers, played, solved, streak, best } = useStickerAlbum();
  const [all, setAll] = useState(false);
  const [open] = useState(() => (day: AlbumDay) => {
    router.push(day.today ? '/play' : `/play?date=${day.date}`);
  });

  const shown = months ? (all ? months : months.slice(0, FIRST_MONTHS)) : [];
  const older = months ? months.length - shown.length : 0;
  // The web grid is CSS, so the pre-rendered page needs no window to measure.
  const cell = isWeb ? null : { width: percent(1 / (width >= 700 ? 5 : 3)) };
  // Near enough what the grid makes a day, for asking for a picture that big.
  const across = isWeb ? Math.min(185, (width - 48) / 3) : (width - 20) / (width >= 700 ? 5 : 3);

  return (
    <View style={styles.page}>
      <View style={styles.head}>
        <View style={styles.titles}>
          <Text role="heading" aria-level={1} style={styles.title}>
            Sticker album
          </Text>
          <Text style={styles.sub}>
            {stickers === 0
              ? 'Name the hero in a packet and their sticker goes in here.'
              : `${stickers} ${stickers === 1 ? 'sticker' : 'stickers'} so far. Any sealed packet is still yours to open.`}
          </Text>
        </View>
        {played > 0 ? (
          <View style={styles.figures}>
            <Figure value={String(streak)} label="Day streak" />
            <Figure value={String(best)} label="Best streak" />
            <Figure value={`${solved}%`} label="Solved" />
          </View>
        ) : null}
      </View>

      {failed ? (
        <View style={styles.failed}>
          <Text style={styles.sub}>The album would not load.</Text>
          <Pressable onPress={retry} role="button" style={styles.more}>
            <Text style={styles.moreText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}

      {shown.map((month) => (
        <View key={month.key} style={styles.month}>
          <View style={styles.monthHead}>
            <Text role="heading" aria-level={2} style={styles.monthName}>
              {month.name}
            </Text>
            <Text style={styles.monthCount}>
              {month.stickers} of {month.days.length}
            </Text>
          </View>
          <View style={[styles.grid, isWeb && styles.gridWeb]}>
            {month.days.map((day) => (
              <View key={day.date} style={[styles.cell, cell]}>
                <Day day={day} across={across} onOpen={open} />
              </View>
            ))}
          </View>
        </View>
      ))}
      {older > 0 ? (
        <Pressable onPress={() => setAll(true)} role="button" style={styles.more}>
          <Text style={styles.moreText}>Older packets</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
    paddingHorizontal: isWeb ? 24 : 16,
    paddingBottom: 72,
    backgroundColor: SURFACE.ink,
  },
  at: { position: 'absolute' },
  fill: { width: '100%', height: '100%' },
  head: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    columnGap: 40,
    rowGap: 22,
    paddingBottom: 20,
  },
  titles: { flexShrink: 1, gap: 6 },
  title: {
    fontFamily: 'Flame-Regular',
    fontSize: 48,
    lineHeight: 58,
    color: INK_TEXT.primary,
  },
  sub: { fontFamily: 'Nunito_700Bold', fontSize: 17, lineHeight: 25, color: INK_TEXT.muted },
  figures: { flexDirection: 'row', gap: 32 },
  figure: { gap: 0 },
  figureValue: {
    fontFamily: 'Flame-Regular',
    fontSize: 34,
    lineHeight: 42,
    color: INK_TEXT.primary,
  },
  figureLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 14,
    lineHeight: 20,
    color: INK_TEXT.muted,
  },
  failed: { alignItems: 'flex-start', paddingTop: 24 },
  month: { paddingTop: 28 },
  monthHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingBottom: 14,
  },
  monthName: {
    fontFamily: 'Flame-Regular',
    fontSize: 27,
    lineHeight: 34,
    color: INK_TEXT.primary,
  },
  monthCount: { fontFamily: 'Nunito_700Bold', fontSize: 15, color: INK_TEXT.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: isWeb ? 0 : -6 },
  gridWeb: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(min(28%, 158px), 1fr))',
    columnGap: 'clamp(10px, 2vw, 26px)',
    rowGap: 'clamp(18px, 2.4vw, 30px)',
  } as object,
  cell: isWeb ? {} : { paddingHorizontal: 6, paddingBottom: 18 },
  day: { alignItems: 'center' },
  pressed: { opacity: 0.85 },
  item: { width: '100%', aspectRatio: PACKET_ASPECT },
  itemWeb: {
    transitionProperty: 'transform',
    transitionDuration: '420ms',
    transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.38))',
  } as object,
  away: { opacity: 0.16 },
  name: {
    marginTop: 10,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 19,
    color: INK_TEXT.primary,
    textAlign: 'center',
    ...BALANCED,
  },
  nameToday: { color: COLORS.orange },
  extra: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 13,
    lineHeight: 18,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
  more: {
    alignSelf: 'center',
    marginTop: 34,
    height: 52,
    paddingHorizontal: 30,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: 'rgba(245,235,220,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 16, color: INK_TEXT.primary },
});
