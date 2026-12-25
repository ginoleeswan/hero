// The end of the story: his painting is all there is, and then it pulls back, and he is one of
// everybody. Then one universe after another lights up, and then how many there are. They are
// all on one sheet (scripts/landing/build-everyone.mjs), so it is one picture to download.
import { Pressable, StyleSheet, View } from 'react-native';
import { COLORS, INK_TEXT } from '../../constants/colors';
import { fitLine } from '../../lib/game/fit';
import { type Key } from '../../lib/landing/scroll';
import { CHARACTERS } from '../../lib/landing/show';
import {
  ARRIVED,
  EVERYONE,
  PART,
  PLACES,
  pullBack,
  SHEET,
  turnOf,
  WHEN,
  type StoryLayout,
} from '../../lib/landing/story';
import { boxStyle } from '../game/packet/GuessField';
import { Text } from '../ui/Text';
import { CallButton } from './CallButton';
import { Framed } from './Framed';
import { INK, ink } from './light';
import { Move, While } from './Scrub';

const DIM = 0.2;
/** While he is all there is. */
const ONE = 'And that’s just one of them.';
const SHEET_URL = '/landing/everyone.avif';

export function Everyone({
  at,
  onMeet,
  onFind,
}: {
  at: StoryLayout;
  onMeet: (id: string) => void;
  onFind: () => void;
}) {
  const { crowd, width, height, wide, go, lead } = at;
  const { tile, origin, spots, close, cover } = crowd;
  const [start, end] = WHEN.back;
  const round = wide ? 16 : 13;
  const about = { transformOrigin: `${origin.x}px ${origin.y}px` } as object;
  const panel = wide ? Math.min(420, height * 0.46) : height * 0.44;
  const big = Math.floor(fitLine(`${CHARACTERS}+`, width - 40, wide ? 132 : 84));
  const one = Math.floor(fitLine(ONE, width - 40, wide ? 64 : 34));
  const word = Math.floor(fitLine('Star Wars', width - 40, wide ? 124 : 76));
  const shut: Key[] = [
    [start - 0.001, { o: 0 }],
    [start, { o: 1 }],
  ];
  return (
    <>
      <Move keys={shut} style={[StyleSheet.absoluteFill, styles.ground]} pointerEvents="none" />
      <Move
        keys={[
          [start, { s: close, o: 0 }, 'linear'],
          ...pullBack(start, end, close, 1).map(([when, pose, ease], i): Key => [when + (i ? 0 : 0.001), { ...pose, o: 1 }, ease]), // prettier-ignore
        ]}
        style={[StyleSheet.absoluteFill, about]}
      >
        {PLACES.map((place, g) => (
          <Move key={place} keys={turnOf(g, DIM)} style={StyleSheet.absoluteFill}>
            {spots.map((spot, i) => {
              const [id, name, group] = EVERYONE[spot.who];
              // His is the big one, on top.
              if (group !== g || i === 0) return null;
              const [col, row] = [spot.who % SHEET.across, Math.floor(spot.who / SHEET.across)];
              return (
                <Pressable
                  key={i}
                  role="link"
                  // The same person again, on a screen with more room than there are people.
                  aria-hidden={i >= EVERYONE.length}
                  tabIndex={-1}
                  accessibilityLabel={name}
                  onPress={() => onMeet(id)}
                  style={({ hovered }: { pressed: boolean; hovered?: boolean }) => [
                    styles.tile,
                    { left: spot.x - tile.w / 2, top: spot.y - tile.h / 2, width: tile.w, height: tile.h, borderRadius: round }, // prettier-ignore
                    {
                      backgroundImage: `url(${SHEET_URL})`,
                      backgroundSize: `${SHEET.across * 100}% ${SHEET.down * 100}%`,
                      backgroundPosition: `${(col / (SHEET.across - 1)) * 100}% ${(row / (SHEET.down - 1)) * 100}%`,
                    } as object,
                    hovered && styles.over,
                  ]}
                />
              );
            })}
          </Move>
        ))}
      </Move>
      {/* Made as big as it is ever seen, so that it is never enlarged. */}
      <Move
        pointerEvents="none"
        keys={[
          // Not before he is where the painting has him, or there are two of him.
          [ARRIVED, { o: 0 }],
          [WHEN.dive[1] - 0.01, { o: 1 }, 'linear'],
          ...pullBack(start, end, close, close),
        ]}
        style={[
          styles.at,
          boxStyle(cover),
          { transformOrigin: `${origin.x - cover.x}px ${origin.y - cover.y}px` } as object,
        ]}
      >
        <Move
          keys={turnOf(EVERYONE[spots[0].who][2], DIM)}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Framed
            who={{ id: lead.id, name: lead.name, art: null }}
            w={cover.w}
            h={cover.h}
            round={round * close}
            eager
            style={styles.flip}
          />
        </Move>
      </Move>

      <While
        part={PART.one}
        until={PART.all}
        from={{}}
        pointerEvents="none"
        style={[
          styles.at,
          styles.panel,
          {
            height: panel + 160,
            top: height - panel,
            backgroundImage: `linear-gradient(to bottom, ${ink(0)}, ${ink(0.82)} ${Math.round(panel * 0.4)}px, ${INK} ${Math.round(panel * 0.72)}px)`,
          } as object,
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.at,
          styles.said,
          { bottom: undefined, top: go.y - (wide ? 210 : 172), height: wide ? 190 : 156 },
        ]}
      >
        <While part={PART.one} style={styles.word}>
          <Text style={[styles.big, { fontSize: one, lineHeight: one * 1.22 }]}>{ONE}</Text>
        </While>
        {PLACES.map((place, g) => (
          <While key={place} part={PART.places + g} over={320} style={styles.word}>
            <Text style={[styles.big, { fontSize: word, lineHeight: word * 1.22 }]}>{place}</Text>
          </While>
        ))}
        <While part={PART.all} style={styles.word}>
          <Text
            role="heading"
            aria-level={2}
            style={[styles.big, { fontSize: big, lineHeight: big * 1.22 }]}
          >
            {CHARACTERS}
            <Text style={[styles.plus, { fontSize: big }]}>+</Text>
          </Text>
          <Text style={[styles.of, wide && styles.ofWide, width < 360 && styles.ofTight]}>
            characters, from more than 250 universes
          </Text>
        </While>
      </View>
      <While part={PART.all} after={90} style={[styles.at, styles.go, boxStyle(go)]}>
        <CallButton label="Find yours" role="button" onPress={onFind} />
      </While>
    </>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  ground: { backgroundColor: INK },
  tile: {
    position: 'absolute',
    borderCurve: 'continuous',
    backgroundColor: '#1b3440',
    transitionProperty: 'filter',
    transitionDuration: '180ms',
  } as object,
  over: { filter: 'brightness(1.18)' } as object,
  flip: { transform: [{ scaleX: -1 }] },
  panel: { left: 0, right: 0 },
  said: { left: 20, right: 20 },
  word: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  big: { fontFamily: 'Flame-Regular', color: COLORS.beige, whiteSpace: 'nowrap' } as object,
  plus: { color: COLORS.orange },
  of: {
    marginTop: -4,
    fontFamily: 'Nunito_700Bold',
    fontSize: 15,
    lineHeight: 22,
    color: INK_TEXT.muted,
    textAlign: 'center',
  },
  ofWide: { fontSize: 18, lineHeight: 27 },
  ofTight: { fontSize: 13, lineHeight: 20 },
  go: { alignItems: 'center' },
});
