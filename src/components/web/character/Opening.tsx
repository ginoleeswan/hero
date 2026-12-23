// The top of a character's page. With the room for it they stand on the right in the light of
// whatever they were painted on, looking at their own name. On a phone it is their painting,
// all of it, and the name comes up over the end. See lib/character/opening for where it goes.
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';
import { COLORS, INK_TEXT } from '../../../constants/colors';
import { introOf, talliesOf } from '../../../lib/character/page';
import { openingOf, type Opening as Place } from '../../../lib/character/opening';
import { figureUrl } from '../../../lib/game/figures';
import { hang } from '../../../lib/landing/frame';
import { companion } from '../../../lib/profile/stage';
import { boxStyle } from '../../game/packet/GuessField';
import { HeroImage } from '../../HeroImage';
import { cutout } from '../../landing/cutout';
import { Framed } from '../../landing/Framed';
import { GRAIN, INK, ink, lamp } from '../../landing/light';
import { UniverseEyebrow } from '../../PublisherBadge';
import { Text } from '../../ui/Text';
import { TOPBAR_HEIGHT } from '../TopBar';
import { Actions, Back } from './Actions';
import { lightFor } from './light';
import type { CharacterPageModel } from './types';

const SETTLE = cubicBezier(0.16, 1, 0.3, 1);
const comes = (from: object, delay: number, ms = 760) =>
  ({
    animationName: { from: { opacity: 0, ...from }, to: { opacity: 1, transform: [{ translateY: 0 }, { translateX: 0 }] } },
    animationDuration: ms,
    animationDelay: delay,
    animationTimingFunction: SETTLE,
    animationFillMode: 'backwards',
  }) as object; // prettier-ignore

type Model = Pick<
  CharacterPageModel,
  | 'id'
  | 'stats'
  | 'details'
  | 'heroRow'
  | 'theme'
  | 'alias'
  | 'alignmentLabel'
  | 'originLabel'
  | 'narrative'
  | 'titles'
  | 'firstYear'
  | 'hydrating'
  | 'arrivedViaMorph'
  | 'portraitVT'
  | 'morphGridUri'
  | 'goBack'
> &
  React.ComponentProps<typeof Actions>;

/** How tall it is with everything in it, for the page to hold its place. */
export const openingFor = (name: string, area: { width: number; height: number }): Place =>
  openingOf(name, { ...area, top: TOPBAR_HEIGHT });

/** Standing there, or in a frame if nobody has cut them out. */
function Beside({ place, page, width }: { place: Place; page: Model; width: number }) {
  const { id, stats, theme, portraitVT, arrivedViaMorph } = page;
  const still = useReducedMotion() || arrivedViaMorph;
  const { spot, art } = place;
  const at = useMemo(() => companion(id, spot, width), [id, spot, width]);
  const light = lightFor(id, theme.accent);
  const middle = at ? width - spot.head * 1.5 : art.x + art.w / 2;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundImage: lamp(
              `${middle}px ${spot.eyes - spot.head * 0.08}px`,
              `${spot.head * 3.9}px ${spot.head * 2.5}px`,
              light,
            ),
          } as object,
          still ? null : comes({}, 0, 900),
        ]}
      />
      <View style={[StyleSheet.absoluteFill, styles.grain]} />
      {at ? (
        <Animated.View
          style={[
            styles.at,
            styles.rim,
            boxStyle(at),
            portraitVT,
            still ? null : comes({ transform: [{ translateY: 0 }, { translateX: 90 }] }, 60),
          ]}
        >
          <Image
            source={{ uri: figureUrl(id, at.w) }}
            placeholder={{ uri: cutout(id) }}
            placeholderContentFit="fill"
            contentFit="fill"
            priority="high"
            style={[StyleSheet.absoluteFill, at.flip && styles.flip]}
            alt={stats.name}
          />
        </Animated.View>
      ) : (
        <View style={[styles.at, boxStyle(art), portraitVT]}>
          <Framed
            who={{ id, name: stats.name, art: stats.image.portraitUrl ?? stats.image.url ?? '' }}
            w={art.w}
            h={art.h}
            round={24}
            eager
            style={styles.framed}
          />
        </View>
      )}
      {/* The floor, which goes off into the dark before the sheet comes up. */}
      <View style={[styles.floor, { height: spot.head * 0.9 }]} />
    </View>
  );
}

/** Their painting across a phone, going over into its own light and then into the dark. */
function Above({ place, page, width }: { place: Place; page: Model; width: number }) {
  const { id, stats, heroRow, morphGridUri, portraitVT, theme } = page;
  const { h } = place.art;
  const at = useMemo(() => (stats.image.portraitUrl ? hang(id, width, h) : null), [id, width, h, stats.image.portraitUrl]); // prettier-ignore
  const light = lightFor(id, theme.accent);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]}>
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundImage: lamp(`50% ${h * 0.7}px`, `${width * 0.95}px ${h * 0.56}px`, light) } as object,
        ]}
      />
      <View style={[styles.painting, { height: h }]}>
        <View style={[StyleSheet.absoluteFill, styles.clip, portraitVT]}>
          <HeroImage
            id={id}
            name={stats.name}
            imageUrl={stats.image.url ?? null}
            portraitUrl={stats.image.portraitUrl ?? null}
            contentFit={at ? 'fill' : 'cover'}
            contentPosition="top"
            style={at ? [styles.at, boxStyle(at)] : StyleSheet.absoluteFill}
            far
            recyclingKey={id}
            // The card it came from, or a very small copy, until the real one is here.
            placeholderUri={morphGridUri ?? (at ? `/backup/painting/${encodeURIComponent(id)}.avif` : undefined)}
            blurhash={heroRow?.portrait_blurhash}
            priority="high"
          />
        </View>
      </View>
      <View style={styles.shadeTop} />
    </View>
  ); // prettier-ignore
}

export function Opening({
  page,
  width,
  height,
}: {
  page: Model;
  width: number;
  /** Of the screen. */
  height: number;
}) {
  const { stats, details, heroRow, alias, alignmentLabel, originLabel, narrative, titles } = page;
  const still = useReducedMotion();
  const place = useMemo(
    () => openingFor(stats.name, { width, height }),
    [stats.name, width, height],
  );
  const { beside, edge, room, name } = place;
  const tallies = talliesOf({
    year: page.firstYear,
    issues: details.issueCount,
    screen: titles ? titles.length : null,
  });
  const intro = introOf(alias, alignmentLabel, originLabel);
  const tags = narrative?.tags.map((t) => t.label).join(' · ');
  // When their picture is on its way here from a card, the words wait for it to land.
  const rise = (i: number) =>
    still ? null : comes({ transform: [{ translateY: 22 }, { translateX: 0 }] }, 90 + i * 70);

  return (
    <View style={[styles.stage, beside && [styles.middle, { minHeight: place.height + SHEET }]]}>
      {beside ? (
        <Beside place={place} page={page} width={width} />
      ) : (
        <Above place={place} page={page} width={width} />
      )}
      {beside ? null : <Back onPress={page.goBack} />}
      <View
        pointerEvents="box-none"
        style={[
          beside
            ? { paddingLeft: edge, width: edge + room, paddingTop: TOPBAR_HEIGHT }
            : { paddingHorizontal: edge, paddingTop: place.art.h - name.lineHeight - 34 },
          styles.words,
          { paddingBottom: SHEET + (beside ? 0 : 22) },
        ]}
      >
        <Animated.View style={rise(0)}>
          <UniverseEyebrow
            publisher={stats.biography.publisher}
            franchise={heroRow?.franchise}
            logoHeight={beside ? 20 : 18}
            textStyle={styles.universe}
          />
        </Animated.View>
        <Animated.View style={rise(1)}>
          <View role="heading" aria-level={1} accessibilityLabel={stats.name}>
            {name.lines.map((line, i) => (
              <Text
                key={`${i} ${line}`}
                style={[
                  styles.name,
                  { fontSize: name.size, lineHeight: name.lineHeight },
                  i > 0 && { marginTop: name.step - name.lineHeight },
                ]}
              >
                {line}
              </Text>
            ))}
          </View>
        </Animated.View>
        <Animated.View style={[styles.who, rise(2)]}>
          {/* Room for it until it is known, so that nothing under it moves. */}
          <Text style={[styles.intro, beside && styles.introWide]}>{intro || '\u00a0'}</Text>
          {tags || page.hydrating ? <Text style={styles.tags}>{tags ?? '\u00a0'}</Text> : null}
        </Animated.View>
        <Animated.View style={[styles.tallies, beside && styles.talliesWide, rise(3)]}>
          {tallies.map((t) => (
            <View key={t.label}>
              <Text style={[styles.number, beside && styles.numberWide]}>{t.value}</Text>
              <Text style={styles.label}>{t.label}</Text>
            </View>
          ))}
        </Animated.View>
        <Animated.View style={rise(4)}>
          <Actions {...page} />
        </Animated.View>
      </View>
    </View>
  );
}

/** What the sheet lies over the end of. */
const SHEET = 24;

const styles = StyleSheet.create({
  /**
   * It goes up with the page. Held still on a phone with the page coming over it, Safari moved
   * it every time its own bar came back, which is on every scroll up, and the name shook.
   */
  stage: { width: '100%', backgroundColor: INK },
  middle: { justifyContent: 'center' },
  clip: { overflow: 'hidden' },
  at: { position: 'absolute' },
  flip: { transform: [{ scaleX: -1 }] },
  rim: { filter: 'drop-shadow(0 0 22px rgba(11,24,32,0.45))' } as object,
  grain: { backgroundImage: GRAIN, mixBlendMode: 'overlay', opacity: 0.16 } as object,
  framed: { boxShadow: '0 24px 60px rgba(11,24,32,0.5)' },
  floor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage: `linear-gradient(to bottom, ${ink(0)}, ${ink(0.55)} 60%, ${ink(0.86)})`,
  } as object,
  painting: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    maskImage: 'linear-gradient(to bottom, #000 62%, rgba(0,0,0,0.55) 82%, transparent)',
  } as object,
  shadeTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 120,
    backgroundImage: `linear-gradient(to bottom, ${ink(0.62)}, ${ink(0)})`,
  } as object,
  words: { gap: 10 },
  universe: { fontFamily: 'Nunito_800ExtraBold', fontSize: 14.5, color: COLORS.beige },
  name: { fontFamily: 'Flame-Regular', color: COLORS.beige },
  who: { gap: 4 },
  intro: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, lineHeight: 24, color: COLORS.beige },
  introWide: { fontSize: 18, lineHeight: 25 },
  tags: { fontFamily: 'Nunito_700Bold', fontSize: 14.5, lineHeight: 22, color: INK_TEXT.muted },
  tallies: { flexDirection: 'row', gap: 26, marginTop: 6, minHeight: 50 },
  talliesWide: { gap: 40, marginTop: 14, minHeight: 60 },
  number: { fontFamily: 'Flame-Regular', fontSize: 23, lineHeight: 30, color: COLORS.beige },
  numberWide: { fontSize: 30, lineHeight: 38 },
  label: { fontFamily: 'Nunito_700Bold', fontSize: 13, lineHeight: 18, color: INK_TEXT.muted },
});
